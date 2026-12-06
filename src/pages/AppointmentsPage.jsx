import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  XCircle,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import AppointmentStatusBadge from '../components/appointments/AppointmentStatusBadge';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

export default function AppointmentsPage() {
  const { user } = useAuth();
  const {
    appointments,
    cancelAppointment,
    updateAppointmentStatus,
    getDoctorSlotsWithStatus,
    addDoctorSlot,
    removeDoctorSlot,
    canDoctorManageAppointment,
  } = useData();
  const { toast } = useToast();

  const isDoctor = user?.role === 'doctor';
  const [activeTab, setActiveTab] = useState(isDoctor ? 'doctor_queue' : 'my_bookings');
  const [statusFilter, setStatusFilter] = useState('all');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Doctor slot publisher form
  const [newSlotDate, setNewSlotDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [newSlotTime, setNewSlotTime] = useState('11:00 AM');
  const [newSlotMode, setNewSlotMode] = useState('In-Person');

  const myRequestedAppointments = useMemo(() => {
    return appointments.filter((a) => a.requester_id === user?.id);
  }, [appointments, user]);

  // STRICT AUTHORIZATION: Only appointments assigned to THIS logged-in doctor
  const myDoctorQueue = useMemo(() => {
    if (!isDoctor) return [];
    return appointments.filter((a) => a.doctor_id === user?.id);
  }, [appointments, isDoctor, user]);

  const activeList = activeTab === 'doctor_queue' && isDoctor ? myDoctorQueue : myRequestedAppointments;

  const filteredList = useMemo(() => {
    if (statusFilter === 'all') return activeList;
    return activeList.filter((a) => a.status === statusFilter);
  }, [activeList, statusFilter]);

  const doctorOwnSlots = useMemo(
    () => (isDoctor && user ? getDoctorSlotsWithStatus(user.id) : []),
    [isDoctor, user, getDoctorSlotsWithStatus]
  );

  async function handleCancel(id) {
    setFeedback({ type: '', text: '' });
    const { error } = await cancelAppointment(id);
    if (error) {
      setFeedback({ type: 'error', text: error });
      toast.error('Action failed', error);
    } else {
      setFeedback({
        type: 'success',
        text: 'Appointment cancelled. That time slot is now released.',
      });
      toast.info('Appointment cancelled', 'The reserved time slot has been released.');
    }
  }

  async function handleDoctorAction(appt, nextStatus) {
    setFeedback({ type: '', text: '' });
    const { error } = await updateAppointmentStatus(
      appt.id,
      nextStatus,
      noteDrafts[appt.id] || ''
    );
    if (error) {
      setFeedback({ type: 'error', text: error });
      toast.error('Update failed', error);
    } else {
      const msg = `Appointment ${appt.confirmation_code} updated to ${nextStatus.toUpperCase()}.`;
      setFeedback({ type: 'success', text: msg });
      toast.success('Appointment updated', msg);
    }
  }

  async function handleAddSlot(e) {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    const { error } = await addDoctorSlot({
      date: newSlotDate,
      time: newSlotTime,
      mode: newSlotMode,
    });
    if (error) {
      setFeedback({ type: 'error', text: error });
      toast.error('Could not add slot', error);
    } else {
      const msg = `Published slot on ${newSlotDate} at ${newSlotTime} (${newSlotMode}).`;
      setFeedback({ type: 'success', text: msg });
      toast.success('Slot published', msg);
    }
  }

  async function handleRemoveSlot(slotId) {
    setFeedback({ type: '', text: '' });
    const { error } = await removeDoctorSlot(slotId);
    if (error) {
      setFeedback({ type: 'error', text: error });
      toast.error('Could not remove slot', error);
    } else {
      setFeedback({ type: 'success', text: 'Unbooked slot removed from your schedule.' });
      toast.info('Slot removed', 'Unbooked slot removed from your availability.');
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Appointments &amp; Booking History
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Track Pending, Confirmed, Cancelled, and Completed appointments in one place.
            </p>
          </div>

          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2.5 text-xs shadow-xs self-start transition-colors"
          >
            <Search className="h-4 w-4" />
            Find &amp; Book a Doctor
          </Link>
        </div>

        {/* Role-Aware Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('my_bookings')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                activeTab === 'my_bookings'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              My Requested Appointments ({myRequestedAppointments.length})
            </button>

            {isDoctor && (
              <button
                type="button"
                onClick={() => setActiveTab('doctor_queue')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  activeTab === 'doctor_queue'
                    ? 'bg-teal-600 text-white'
                    : 'text-teal-800 hover:bg-teal-50'
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5" />
                Doctor Schedule Manager ({myDoctorQueue.length})
              </button>
            )}
          </div>

          {!isDoctor && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              Doctor schedule controls are restricted to authorized doctor accounts.
            </span>
          )}
        </div>

        {feedback.text && (
          <div
            className={`rounded-2xl p-3.5 text-xs flex items-start gap-2 border ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Status Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Pending', count: activeList.filter((a) => a.status === 'pending').length, color: 'text-amber-700 bg-amber-50 border-amber-200' },
            { label: 'Confirmed', count: activeList.filter((a) => a.status === 'confirmed').length, color: 'text-teal-700 bg-teal-50 border-teal-200' },
            { label: 'Completed', count: activeList.filter((a) => a.status === 'completed').length, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            { label: 'Cancelled', count: activeList.filter((a) => a.status === 'cancelled').length, color: 'text-rose-700 bg-rose-50 border-rose-200' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 flex items-center justify-between shadow-2xs"
            >
              <span className="text-xs font-bold text-slate-600">{stat.label}</span>
              <span className={`rounded-xl border px-2.5 py-1 text-sm font-extrabold ${stat.color}`}>
                {stat.count}
              </span>
            </div>
          ))}
        </div>

        {/* Doctor Availability Slot Publisher (Authorized Doctors Only) */}
        {isDoctor && activeTab === 'doctor_queue' && (
          <section className="rounded-3xl bg-white border border-teal-200 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
                  <CalendarPlus className="h-5 w-5 text-teal-600" />
                  Manage Your Published Availability Slots
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Publish real consultation slots for patients &amp; peers to book. Booked slots cannot be removed until cancelled.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 text-[11px] font-bold">
                <ShieldCheck className="h-3.5 w-3.5" />
                Authorized Doctor Only
              </span>
            </div>

            <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="date"
                required
                value={newSlotDate}
                onChange={(e) => setNewSlotDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
              />
              <select
                value={newSlotTime}
                onChange={(e) => setNewSlotTime(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
              >
                {[
                  '09:00 AM',
                  '09:30 AM',
                  '10:00 AM',
                  '10:30 AM',
                  '11:00 AM',
                  '11:30 AM',
                  '02:00 PM',
                  '03:00 PM',
                  '04:00 PM',
                  '05:00 PM',
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={newSlotMode}
                onChange={(e) => setNewSlotMode(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
              >
                <option value="In-Person">In-Person</option>
                <option value="Teleconsultation">Teleconsultation</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2 text-xs transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Slot
              </button>
            </form>

            {doctorOwnSlots.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                {doctorOwnSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                      slot.isBooked
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-slate-50 border-slate-200 text-navy-900'
                    }`}
                  >
                    <span className="font-bold">
                      {slot.date} • {slot.time}
                    </span>
                    <span className="text-[11px] text-slate-500">({slot.mode})</span>
                    {slot.isBooked ? (
                      <span className="text-[10px] font-bold text-amber-700">Booked</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(slot.id)}
                        title="Remove slot"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize border transition-colors ${
                statusFilter === st
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
              }`}
            >
              {st === 'all' ? 'All Statuses' : st}
            </button>
          ))}
        </div>

        {/* Appointment Cards List */}
        {filteredList.length > 0 ? (
          <div className="space-y-4">
            {filteredList.map((appt) => {
              const isAssignedDoctor = canDoctorManageAppointment(user, appt);
              const canCancel =
                (appt.status === 'pending' || appt.status === 'confirmed') &&
                (appt.requester_id === user?.id || isAssignedDoctor);

              return (
                <article
                  key={appt.id}
                  className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-extrabold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-lg">
                          {appt.confirmation_code}
                        </span>
                        <AppointmentStatusBadge status={appt.status} />
                        <span className="text-[11px] font-semibold text-slate-500">
                          {appt.consultation_mode}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-navy-900">
                        {activeTab === 'doctor_queue'
                          ? `Patient / Requester: ${appt.requester_name}`
                          : `${appt.doctor_name} — ${appt.doctor_specialization}`}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {appt.doctor_hospital} ({appt.doctor_city})
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-right">
                      <p className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5 justify-end">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        {appt.slot_date}
                      </p>
                      <p className="text-xs font-semibold text-teal-700 mt-0.5">{appt.slot_time}</p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 text-xs space-y-1.5">
                    <p>
                      <strong className="text-navy-900">Visit Reason:</strong>{' '}
                      <span className="text-slate-700">{appt.visit_reason}</span>
                    </p>
                    {appt.doctor_notes && (
                      <p>
                        <strong className="text-teal-800">Doctor Notes:</strong>{' '}
                        <span className="text-slate-700">{appt.doctor_notes}</span>
                      </p>
                    )}
                  </div>

                  {/* Authorized Doctor Controls */}
                  {activeTab === 'doctor_queue' &&
                    isAssignedDoctor &&
                    (appt.status === 'pending' || appt.status === 'confirmed') && (
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <input
                          type="text"
                          value={noteDrafts[appt.id] ?? appt.doctor_notes ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [appt.id]: e.target.value }))
                          }
                          placeholder="Optional clinic instructions or post-visit note..."
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-teal-500 focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          {appt.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleDoctorAction(appt, 'confirmed')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold px-3.5 py-2 text-xs"
                            >
                              <CalendarCheck className="h-3.5 w-3.5" />
                              Confirm Appointment
                            </button>
                          )}
                          {appt.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleDoctorAction(appt, 'completed')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Completed
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDoctorAction(appt, 'cancelled')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3.5 py-2 text-xs"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel Slot
                          </button>
                        </div>
                      </div>
                    )}

                  {/* Requester Cancel Action */}
                  {activeTab === 'my_bookings' && canCancel && (
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <Link
                        to={`/doctors/${appt.doctor_id}`}
                        className="text-xs font-bold text-teal-700 hover:underline"
                      >
                        View Doctor Profile →
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCancel(appt.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3.5 py-2 text-xs transition-colors"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Appointment
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={CalendarCheck}
            title={
              activeTab === 'doctor_queue'
                ? 'No incoming requests for this status'
                : 'No appointments found'
            }
            description={
              activeTab === 'doctor_queue'
                ? 'Patient appointment requests assigned to your profile will appear here.'
                : 'Browse verified specialists and pick an open slot to book your first consultation.'
            }
            secondaryNode={
              activeTab === 'my_bookings' ? (
                <Link
                  to="/doctors"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2.5 text-xs transition-colors"
                >
                  Browse Verified Doctors
                </Link>
              ) : null
            }
          />
        )}
      </div>
    </AppLayout>
  );
}
