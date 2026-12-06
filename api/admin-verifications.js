import {
  checkRateLimit,
  getClientIp,
  isValidUuid,
  parseJsonBody,
  sanitizeString,
  sendJson,
} from './_lib/http.js';
import { authenticateRequest } from './_lib/supabaseServer.js';

/**
 * Admin-Only Doctor Verification & Audit Log Endpoint.
 *
 * SECURITY:
 * - Requires authenticated Supabase Bearer JWT AND profiles.role === 'admin'.
 * - Every approve/reject action is recorded immutably in public.admin_activity_logs.
 */
export function validateAdminVerificationDecision(body) {
  const verificationId = sanitizeString(body?.verification_id, 64);
  const decision = sanitizeString(body?.decision, 20).toLowerCase();
  const reviewNotes = sanitizeString(body?.review_notes || '', 500);
  const verifyExperience = Boolean(body?.verify_experience);
  const verifyConsultation = Boolean(body?.verify_consultation);

  if (!isValidUuid(verificationId)) {
    return { valid: false, status: 400, error: 'A valid verification_id UUID is required.' };
  }
  if (decision !== 'approved' && decision !== 'rejected') {
    return { valid: false, status: 400, error: 'decision must be "approved" or "rejected".' };
  }

  return {
    valid: true,
    data: { verificationId, decision, reviewNotes, verifyExperience, verifyConsultation },
  };
}

export async function processAdminVerificationsRequest({
  method,
  headers,
  body,
  ip,
  env = process.env,
}) {
  const rate = checkRateLimit(`admin:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return { status: 429, payload: { error: 'Rate limit exceeded.' } };
  }

  const auth = await authenticateRequest({ headers }, env);
  if (!auth.authenticated) {
    return { status: auth.status, payload: { error: auth.error } };
  }

  if (auth.user.role !== 'admin') {
    return {
      status: 403,
      payload: {
        error: 'Forbidden: Administrator role is required to review doctor verifications or view audit logs.',
      },
    };
  }

  const { user: adminUser, client } = auth;

  if (method === 'GET') {
    const [{ data: verifications, error: vErr }, { data: logs, error: lErr }] = await Promise.all([
      client
        .from('doctor_verifications')
        .select(
          `
          *,
          doctor:profiles!doctor_verifications_doctor_id_fkey(id, full_name, email, specialization, qualifications, institution, city, verification_status)
        `
        )
        .order('submitted_at', { ascending: false })
        .limit(50),
      client
        .from('admin_activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    if (vErr || lErr) {
      return { status: 500, payload: { error: 'Failed to retrieve admin verification queue.' } };
    }

    return {
      status: 200,
      payload: {
        verifications: verifications || [],
        activityLogs: logs || [],
      },
    };
  }

  if (method === 'POST') {
    const parsed = parseJsonBody(body);
    if (!parsed.ok) return { status: 400, payload: { error: parsed.error } };

    const check = validateAdminVerificationDecision(parsed.data);
    if (!check.valid) return { status: check.status, payload: { error: check.error } };

    const { verificationId, decision, reviewNotes, verifyExperience, verifyConsultation } =
      check.data;

    const { data: record, error: fetchErr } = await client
      .from('doctor_verifications')
      .select('*')
      .eq('id', verificationId)
      .maybeSingle();

    if (fetchErr || !record) {
      return { status: 404, payload: { error: 'Doctor verification record not found.' } };
    }

    const nowIso = new Date().toISOString();
    const profileStatus = decision === 'approved' ? 'verified' : 'rejected';

    const { error: verUpdateErr } = await client
      .from('doctor_verifications')
      .update({
        status: decision,
        reviewed_by: adminUser.id,
        review_notes: reviewNotes,
        reviewed_at: nowIso,
      })
      .eq('id', verificationId);

    if (verUpdateErr) {
      return { status: 500, payload: { error: 'Failed to update verification record.' } };
    }

    await client
      .from('profiles')
      .update({
        verification_status: profileStatus,
        verified_at: decision === 'approved' ? nowIso : null,
      })
      .eq('id', record.doctor_id);

    if (decision === 'approved') {
      await client
        .from('doctor_profiles')
        .update({
          experience_verified: verifyExperience,
          consultation_verified: verifyConsultation,
        })
        .eq('profile_id', record.doctor_id);
    }

    // Write immutable audit record into admin_activity_logs
    const { data: logEntry } = await client
      .from('admin_activity_logs')
      .insert({
        admin_id: adminUser.id,
        action_type: `doctor_verification_${decision}`,
        target_table: 'doctor_verifications',
        target_id: verificationId,
        summary: `Admin ${adminUser.full_name} marked doctor ${record.doctor_id} verification as ${decision}.`,
        metadata: {
          doctor_id: record.doctor_id,
          decision,
          license_number: record.license_number,
          review_notes: reviewNotes,
        },
        ip_address: ip,
      })
      .select('*')
      .single();

    return {
      status: 200,
      payload: {
        verificationId,
        decision,
        profileVerificationStatus: profileStatus,
        auditLog: logEntry || null,
      },
    };
  }

  return { status: 405, payload: { error: 'Method not allowed. Use GET or POST.' } };
}

export default async function handler(req, res) {
  const result = await processAdminVerificationsRequest({
    method: req.method,
    headers: req.headers,
    body: req.body,
    ip: getClientIp(req),
    env: process.env,
  });
  return sendJson(res, result.status, result.payload);
}
