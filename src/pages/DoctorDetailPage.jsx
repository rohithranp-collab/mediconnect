import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BriefcaseMedical,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  MapPin,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import VerificationBadge from '../components/common/VerificationBadge';
import AppointmentStatusBadge from '../components/appointments/AppointmentStatusBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';

export default function DoctorDetailPage() {
  const { doctorId } = useParams();
  const { user } = useAuth();
  const { doctors, getDoctorSlotsWithStatus, requestAppointment } = useData();
  const { toast } = useToast();

  const doctor = doctors.find((d) => d.id === doctorId);
  const slots = useMemo(
    () => (doctor ? getDoctorSlotsWithStatus(doctor.id) : []),
    [doctor, getDoctorSlotsWithStatus]
  );

  const dates = useMemo(() => {
    return Array.from(new Set(slots.map((s) => s.date))).sort();
  }, [slots]);

  const [selectedDate, setSelectedDate] = useState(() => dates[0] || '');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [visitReason, setVisitReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedAppt, setConfirmedAppt] = useState(null);

  const effectiveDate = dates.includes(selectedDate) ? selectedDate : dates[0] || '';
  const slotsForDate = slots.filter((s) => s.date === effectiveDate);

  async function handleBookSubmit(e) {
    e.preventDefault();
    setError('');

    if (!selectedSlot) {
      setError('Please select an available time slot first.');
      return;
    }

    setSubmitting(true);
    const { error: bookErr, appointment } = await requestAppointment({
      doctorId: doctor.id,
      slotDate: selectedSlot.date,
      slotTime: selectedSlot.time,
      consultationMode: selectedSlot.mode,
      visitReason,
    });
    setSubmitting(false);

    if (bookErr) {
      setError(bookErr);
      toast.error('Booking failed', bookErr);
      return;
    }

    setConfirmedAppt(appointment);
    setSelectedSlot(null);
    setVisitReason('');
    toast.success(
      'Appointment requested',
      `Confirmation ${appointment.confirmation_code} reserved for ${appointment.slot_date} at ${appointment.slot_time}.`
    );
  }

  const content = !doctor ? (
    <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-3">
      <h1 className="text-xl font-extrabold text-navy-900">Doctor Profile Not Found</h1>
      <p className="text-sm text-slate-500">
        The clinician profile you requested does not exist or is no longer listed.
      </p>
      <Link
        to="/doctors"
        className="inline-flex items-center gap-2 rounded-xl bg-teal-600 text-white font-semibold px-4 py-2.5 text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Doctor Directory
      </Link>
    </div>
  ) : (
    <div className="space-y-6">
      <Link
        to="/doctors"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Doctors
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Full Doctor Profile & Verified Consultation Details */}
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div
                className={`h-18 w-18 rounded-3xl ${
                  doctor.avatar_color || 'bg-teal-600'
                } text-white font-extrabold text-xl flex items-center justify-center shrink-0`}
              >
                {doctor.avatar_initials || doctor.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-navy-900">{doctor.full_name}</h1>
                  <VerificationBadge status={doctor.verification_status} />
                </div>
                <p className="text-sm font-bold text-teal-700 flex items-center gap-1.5">
                  <Stethoscope className="h-4 w-4" />
                  {doctor.specialization}
                </p>
                <p className="text-xs font-medium text-slate-600">{doctor.qualifications}</p>
              </div>
            </div>

            {doctor.bio && (
              <p className="text-sm text-slate-700 leading-relaxed">{doctor.bio}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                <p className="font-bold text-navy-900 flex items-center gap-1.5">
                  <BriefcaseMedical className="h-3.5 w-3.5 text-teal-600" />
                  Clinical Experience
                </p>
                <p className="text-slate-600">
                  {doctor.experience_verified && typeof doctor.experience_years === 'number'
                    ? `${doctor.experience_years} years (Verified)`
                    : 'Not yet verified by MediConnect'}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                <p className="font-bold text-navy-900 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-teal-600" />
                  Hospital / Clinic
                </p>
                <p className="text-slate-600">{doctor.hospital}</p>
                <p className="text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-teal-600" />
                  {doctor.city}
                </p>
              </div>
            </div>
          </section>

          {/* Verified Consultation Details */}
          <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-navy-900">Consultation Details</h2>
              {doctor.consultation_verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Clinic Info
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Unverified
                </span>
              )}
            </div>

            {doctor.consultation_verified && doctor.consultation_details ? (
              <div className="space-y-3 text-xs text-slate-700">
                <div className="flex flex-wrap gap-2">
                  {doctor.consultation_details.modes?.map((mode) => (
                    <span
                      key={mode}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1.5 font-bold"
                    >
                      {mode === 'Teleconsultation' ? (
                        <Video className="h-3.5 w-3.5" />
                      ) : (
                        <Building2 className="h-3.5 w-3.5" />
                      )}
                      {mode}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <p>
                    <strong className="text-navy-900">Location / Wing:</strong>{' '}
                    {doctor.consultation_details.clinic_wing}
                  </p>
                  <p className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-teal-600" />
                    <strong className="text-navy-900">Typical Slot:</strong>{' '}
                    {doctor.consultation_details.duration_minutes} mins
                  </p>
                  {doctor.consultation_details.languages?.length > 0 && (
                    <p className="sm:col-span-2 flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-teal-600" />
                      <strong className="text-navy-900">Languages:</strong>{' '}
                      {doctor.consultation_details.languages.join(', ')}
                    </p>
                  )}
                </div>

                {doctor.consultation_details.notes && (
                  <p className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600 leading-relaxed">
                    {doctor.consultation_details.notes}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed">
                This clinician’s consultation details have not yet been verified by MediConnect. We do not display fabricated consultation details or clinic timings—please confirm directly with the hospital or clinic.
              </div>
            )}
          </section>
        </div>

        {/* Right: Slot Picker & Appointment Request / Confirmation */}
        <div className="lg:col-span-5 space-y-4">
          {confirmedAppt ? (
            <section className="rounded-3xl bg-white border border-emerald-300 ring-2 ring-emerald-200/70 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Appointment Request Confirmed
                  </span>
                  <h2 className="text-lg font-extrabold text-navy-900">
                    Ref: {confirmedAppt.confirmation_code}
                  </h2>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status</span>
                  <AppointmentStatusBadge status={confirmedAppt.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Doctor</span>
                  <strong className="text-navy-900">{confirmedAppt.doctor_name}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Date &amp; Time</span>
                  <strong className="text-navy-900">
                    {confirmedAppt.slot_date} • {confirmedAppt.slot_time}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Mode</span>
                  <strong className="text-navy-900">{confirmedAppt.consultation_mode}</strong>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-500 block">Reason:</span>
                  <p className="text-navy-900 mt-0.5">{confirmedAppt.visit_reason}</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                This slot is now reserved to prevent double-booking and awaits confirmation by{' '}
                <strong>{confirmedAppt.doctor_name}</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/appointments"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold py-2.5 text-xs transition-colors"
                >
                  <CalendarCheck className="h-4 w-4 text-teal-400" />
                  Manage Appointments
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmedAppt(null)}
                  className="rounded-xl border border-slate-200 hover:bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700"
                >
                  Book Another
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-navy-900 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-teal-600" />
                  Request an Appointment
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a published date and open time slot. Already booked slots are automatically locked to prevent double-booking.
                </p>
              </div>

              {slots.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center space-y-2">
                  <p className="text-sm font-bold text-navy-900">No Published Availability Slots</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {doctor.full_name} has not published open appointment slots yet. MediConnect never fabricates doctor availability.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleBookSubmit} className="space-y-4">
                  {/* Date Tabs */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      1. Choose Available Date
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {dates.map((date) => {
                        const active = date === effectiveDate;
                        const openCount = slots.filter((s) => s.date === date && !s.isBooked).length;
                        return (
                          <button
                            key={date}
                            type="button"
                            onClick={() => {
                              setSelectedDate(date);
                              setSelectedSlot(null);
                            }}
                            className={`rounded-xl px-3 py-2 text-xs font-bold border transition-all ${
                              active
                                ? 'bg-navy-900 text-white border-navy-900'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                            }`}
                          >
                            <span>{date}</span>
                            <span
                              className={`ml-1.5 text-[10px] ${
                                active ? 'text-teal-300' : 'text-teal-700'
                              }`}
                            >
                              ({openCount})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Slots */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      2. Choose Time Slot
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {slotsForDate.map((slot) => {
                        const isPicked = selectedSlot?.id === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={slot.isBooked}
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-xl p-2.5 border text-left transition-all ${
                              slot.isBooked
                                ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed line-through'
                                : isPicked
                                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                                  : 'bg-white border-slate-200 hover:border-teal-400 text-navy-900'
                            }`}
                          >
                            <p className="text-xs font-extrabold">{slot.time}</p>
                            <p
                              className={`text-[10px] mt-0.5 ${
                                slot.isBooked
                                  ? 'text-rose-500 no-underline font-bold'
                                  : isPicked
                                    ? 'text-teal-100'
                                    : 'text-slate-500'
                              }`}
                            >
                              {slot.isBooked ? 'Already Booked' : slot.mode}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Visit Reason */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      3. General Reason for Visit (No Sensitive IDs) *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={visitReason}
                      onChange={(e) => setVisitReason(e.target.value)}
                      placeholder="Briefly describe your non-urgent consultation reason (e.g., routine checkup, follow-up review)..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-500 px-3.5 py-2.5 text-xs focus:outline-none resize-none"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {!user ? (
                    <Link
                      to="/login"
                      state={{ from: `/doctors/${doctor.id}` }}
                      className="w-full inline-flex items-center justify-center rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold py-3 text-xs transition-colors"
                    >
                      Sign In to Request Appointment
                    </Link>
                  ) : user.id === doctor.id ? (
                    <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs text-teal-900">
                      This is your doctor profile. Manage your incoming requests and availability slots in{' '}
                      <Link to="/appointments" className="font-bold underline">
                        Doctor Schedule Manager
                      </Link>
                      .
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting || !selectedSlot}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold py-3 text-sm shadow-xs transition-colors"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting Request...
                        </>
                      ) : (
                        <>
                          <CalendarCheck className="h-4 w-4" />
                          Request Appointment
                        </>
                      )}
                    </button>
                  )}
                </form>
              )}

              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-[11px] text-rose-800 flex items-start gap-2">
                <PhoneCall className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  Scheduled bookings are not for emergencies. For urgent symptoms, dial{' '}
                  <a href="tel:112" className="font-bold underline">
                    112
                  </a>{' '}
                  or visit the{' '}
                  <Link to="/emergency" className="font-bold underline">
                    Emergency Support Hub
                  </Link>
                  .
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );

  if (user) {
    return <AppLayout>{content}</AppLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {content}
      </main>
      <Footer />
    </div>
  );
}
