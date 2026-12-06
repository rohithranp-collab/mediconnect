import {
  checkRateLimit,
  getClientIp,
  isValidIsoDate,
  isValidUuid,
  parseJsonBody,
  sanitizeString,
  sendJson,
} from './_lib/http.js';
import { authenticateRequest } from './_lib/supabaseServer.js';

const VALID_MODES = ['In-Person', 'Teleconsultation'];
const VALID_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];

export function validateAppointmentCreateBody(body, actor) {
  const doctorId = sanitizeString(body?.doctor_id, 64);
  const slotDate = sanitizeString(body?.slot_date, 20);
  const slotTime = sanitizeString(body?.slot_time, 30);
  const consultationMode = sanitizeString(body?.consultation_mode || 'In-Person', 30);
  const visitReason = sanitizeString(body?.visit_reason, 500);

  if (!isValidUuid(doctorId)) {
    return { valid: false, status: 400, error: 'A valid doctor_id UUID is required.' };
  }
  if (actor && doctorId === actor.id) {
    return { valid: false, status: 400, error: 'Doctors cannot book appointments with themselves.' };
  }
  if (!isValidIsoDate(slotDate)) {
    return { valid: false, status: 400, error: 'slot_date must be a valid YYYY-MM-DD date.' };
  }
  if (!slotTime || slotTime.length < 3) {
    return { valid: false, status: 400, error: 'slot_time is required.' };
  }
  if (!VALID_MODES.includes(consultationMode)) {
    return { valid: false, status: 400, error: 'consultation_mode must be In-Person or Teleconsultation.' };
  }
  if (visitReason.length < 5) {
    return { valid: false, status: 400, error: 'visit_reason must be at least 5 characters.' };
  }

  return {
    valid: true,
    data: { doctorId, slotDate, slotTime, consultationMode, visitReason },
  };
}

export function validateAppointmentPatchAuthorization({ actor, appointment, nextStatus }) {
  if (!VALID_STATUSES.includes(nextStatus)) {
    return { allowed: false, status: 400, error: 'Invalid appointment status.' };
  }
  if (appointment.status === 'cancelled' || appointment.status === 'completed') {
    return {
      allowed: false,
      status: 409,
      error: `Appointment is already ${appointment.status} and cannot be modified.`,
    };
  }

  const isAssignedDoctor = actor.role === 'doctor' && actor.id === appointment.doctor_id;
  const isRequester = actor.id === appointment.requester_id;

  if (isAssignedDoctor) {
    if (nextStatus === 'completed' && appointment.status !== 'confirmed') {
      return {
        allowed: false,
        status: 400,
        error: 'Appointments must be confirmed before they can be marked completed.',
      };
    }
    return { allowed: true };
  }

  if (isRequester) {
    if (nextStatus !== 'cancelled') {
      return {
        allowed: false,
        status: 403,
        error: 'Forbidden: Only the assigned doctor can confirm or complete appointments.',
      };
    }
    return { allowed: true };
  }

  return {
    allowed: false,
    status: 403,
    error: 'Forbidden: You are not authorized to manage this appointment.',
  };
}

export async function processAppointmentsRequest({ method, headers, body, ip, env = process.env }) {
  const rate = checkRateLimit(`appt:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return { status: 429, payload: { error: 'Rate limit exceeded. Please retry in a minute.' } };
  }

  const auth = await authenticateRequest({ headers }, env);
  if (!auth.authenticated) {
    return { status: auth.status, payload: { error: auth.error } };
  }

  const { user, client } = auth;

  if (method === 'GET') {
    const { data, error } = await client
      .from('appointments')
      .select(
        `
        *,
        doctor:profiles!appointments_doctor_id_fkey(id, full_name, specialization, institution, city, verification_status)
      `
      )
      .or(`requester_id.eq.${user.id},doctor_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) {
      return { status: 500, payload: { error: 'Failed to load appointments.' } };
    }
    return { status: 200, payload: { appointments: data || [] } };
  }

  if (method === 'POST') {
    const parsed = parseJsonBody(body);
    if (!parsed.ok) return { status: 400, payload: { error: parsed.error } };

    const check = validateAppointmentCreateBody(parsed.data, user);
    if (!check.valid) return { status: check.status, payload: { error: check.error } };

    const { doctorId, slotDate, slotTime, consultationMode, visitReason } = check.data;

    // Verify target is an actual doctor and slot is published
    const { data: slotRow } = await client
      .from('doctor_availability_slots')
      .select('id')
      .eq('doctor_id', doctorId)
      .eq('slot_date', slotDate)
      .eq('slot_time', slotTime)
      .eq('is_active', true)
      .maybeSingle();

    if (!slotRow) {
      return {
        status: 404,
        payload: { error: 'Requested slot is not available in this doctor’s published schedule.' },
      };
    }

    const confirmationCode = `MC-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const { data: created, error } = await client
      .from('appointments')
      .insert({
        confirmation_code: confirmationCode,
        doctor_id: doctorId,
        requester_id: user.id,
        requester_name: user.full_name,
        slot_date: slotDate,
        slot_time: slotTime,
        consultation_mode: consultationMode,
        visit_reason: visitReason,
        status: 'pending',
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return {
          status: 409,
          payload: { error: 'This appointment slot is already booked. Please choose another time.' },
        };
      }
      return { status: 400, payload: { error: error.message } };
    }

    return { status: 201, payload: { appointment: created } };
  }

  if (method === 'PATCH') {
    const parsed = parseJsonBody(body);
    if (!parsed.ok) return { status: 400, payload: { error: parsed.error } };

    const appointmentId = sanitizeString(parsed.data?.appointment_id, 64);
    const nextStatus = sanitizeString(parsed.data?.status, 20).toLowerCase();
    const doctorNotes = sanitizeString(parsed.data?.doctor_notes || '', 500);

    if (!isValidUuid(appointmentId)) {
      return { status: 400, payload: { error: 'Valid appointment_id UUID is required.' } };
    }

    const { data: existing, error: fetchErr } = await client
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return { status: 404, payload: { error: 'Appointment not found.' } };
    }

    const authz = validateAppointmentPatchAuthorization({
      actor: user,
      appointment: existing,
      nextStatus,
    });
    if (!authz.allowed) {
      return { status: authz.status, payload: { error: authz.error } };
    }

    const updatePayload = { status: nextStatus };
    if (user.role === 'doctor' && user.id === existing.doctor_id && doctorNotes) {
      updatePayload.doctor_notes = doctorNotes;
    }

    const { data: updated, error: updateErr } = await client
      .from('appointments')
      .update(updatePayload)
      .eq('id', appointmentId)
      .select('*')
      .single();

    if (updateErr) {
      return { status: 400, payload: { error: updateErr.message } };
    }

    return { status: 200, payload: { appointment: updated } };
  }

  return { status: 405, payload: { error: 'Method not allowed. Use GET, POST, or PATCH.' } };
}

export default async function handler(req, res) {
  const result = await processAppointmentsRequest({
    method: req.method,
    headers: req.headers,
    body: req.body,
    ip: getClientIp(req),
    env: process.env,
  });
  return sendJson(res, result.status, result.payload);
}
