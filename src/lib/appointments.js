// Pure appointment validation, double-booking prevention & authorization helpers.
// Shared by DataContext and testable directly in Node.

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];

export function isSlotAlreadyBooked(appointments = [], doctorId, slotDate, slotTime) {
  return appointments.some(
    (appt) =>
      appt.doctor_id === doctorId &&
      appt.slot_date === slotDate &&
      appt.slot_time === slotTime &&
      (appt.status === 'pending' || appt.status === 'confirmed')
  );
}

export function canDoctorManageAppointment(actor, appointment) {
  if (!actor || !appointment) return false;
  return actor.role === 'doctor' && actor.id === appointment.doctor_id;
}

export function canUserCancelAppointment(actor, appointment) {
  if (!actor || !appointment) return false;
  const active = appointment.status === 'pending' || appointment.status === 'confirmed';
  if (!active) return false;
  if (actor.id === appointment.requester_id) return true;
  return canDoctorManageAppointment(actor, appointment);
}

export function validateAppointmentRequest({
  actor,
  doctor,
  appointments,
  slotDate,
  slotTime,
  visitReason,
}) {
  if (!actor) {
    return { valid: false, error: 'Please sign in to request an appointment.' };
  }
  if (!doctor || doctor.role !== 'doctor') {
    return { valid: false, error: 'Selected clinician was not found.' };
  }
  if (actor.id === doctor.id) {
    return { valid: false, error: 'You cannot book an appointment with your own doctor profile.' };
  }
  if (!slotDate || !slotTime) {
    return { valid: false, error: 'Please select an available date and time slot.' };
  }

  const slotExists = (doctor.published_slots || []).some(
    (s) => s.date === slotDate && s.time === slotTime
  );
  if (!slotExists) {
    return {
      valid: false,
      error: 'That time slot is not in this doctor’s published availability.',
    };
  }

  if (isSlotAlreadyBooked(appointments, doctor.id, slotDate, slotTime)) {
    return {
      valid: false,
      error: 'This appointment slot has already been booked. Please choose another available time.',
    };
  }

  const trimmedReason = (visitReason || '').trim();
  if (trimmedReason.length < 5) {
    return {
      valid: false,
      error: 'Please enter a brief reason for your visit (at least 5 characters, without sensitive IDs).',
    };
  }

  return { valid: true, error: null };
}

export function validateDoctorStatusTransition({ actor, appointment, nextStatus }) {
  if (!canDoctorManageAppointment(actor, appointment)) {
    return {
      valid: false,
      error: 'Unauthorized: Only the assigned doctor can confirm, complete, or manage this appointment.',
    };
  }
  if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
    return { valid: false, error: 'Invalid appointment status.' };
  }
  if (appointment.status === 'cancelled' || appointment.status === 'completed') {
    return {
      valid: false,
      error: `Cannot update an appointment that is already ${appointment.status}.`,
    };
  }
  if (nextStatus === 'completed' && appointment.status !== 'confirmed') {
    return {
      valid: false,
      error: 'An appointment must be Confirmed before it can be marked Completed.',
    };
  }
  return { valid: true, error: null };
}

export function generateConfirmationCode() {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MC-${year}-${rand}`;
}
