import { useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
  XCircle,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import VerificationBadge from '../components/common/VerificationBadge';
import RoleBadge from '../components/common/RoleBadge';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';

const ADMIN_TABS = [
  { id: 'verifications', label: 'Doctor Verifications', icon: ShieldCheck },
  { id: 'hospitals', label: 'Hospitals & Emergency', icon: Building2 },
  { id: 'overview', label: 'Users & Appointments', icon: Users },
  { id: 'logs', label: 'Admin Activity Logs', icon: ClipboardList },
];

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const {
    doctors,
    professionals,
    hospitals,
    appointments,
    verificationRequests,
    adminLogs,
    reviewDoctorVerification,
    toggleHospitalVerification,
  } = useData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('verifications');
  const [reviewNotesMap, setReviewNotesMap] = useState({});
  const [verifyExpMap, setVerifyExpMap] = useState({});
  const [verifyConsultMap, setVerifyConsultMap] = useState({});
  const [busyId, setBusyId] = useState('');

  const pendingCount = verificationRequests.filter(
    (v) => v.status === 'pending' || v.status === 'under_review'
  ).length;
  const verifiedDoctorsCount = doctors.filter((d) => d.verification_status === 'verified').length;
  const verifiedHospitalsCount = hospitals.filter(
    (h) => h.verification_status === 'verified'
  ).length;

  async function handleReview(req, decision) {
    setBusyId(req.id);
    const { error } = await reviewDoctorVerification({
      verificationId: req.id,
      decision,
      reviewNotes: reviewNotesMap[req.id] || '',
      verifyExperience: verifyExpMap[req.id] ?? true,
      verifyConsultation: verifyConsultMap[req.id] ?? false,
    });
    setBusyId('');

    if (error) {
      toast.error('Verification action failed', error);
      return;
    }

    toast.success(
      decision === 'approved' ? 'Doctor verified' : 'Verification rejected',
      `${req.doctor_name} updated and recorded in immutable Admin Activity Logs.`
    );
  }

  async function handleToggleHospital(hosp) {
    setBusyId(hosp.id);
    const { error, nextStatus } = await toggleHospitalVerification(hosp.id);
    setBusyId('');

    if (error) {
      toast.error('Hospital update failed', error);
      return;
    }

    toast.success(
      'Hospital verification updated',
      `"${hosp.name}" is now marked ${nextStatus.toUpperCase()} and logged.`
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Admin Header */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white p-6 sm:p-7 shadow-lg border border-navy-700/80">
          <div className="absolute inset-0 bg-clinical-grid opacity-50 pointer-events-none" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-300/30 px-3 py-1 text-[11px] font-bold text-amber-200">
                <Lock className="h-3.5 w-3.5" />
                Authorized Clinical Admin Console
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                MediConnect Governance &amp; Verification Hub
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                Signed in as <strong className="text-white">{user?.full_name}</strong>. Review clinician verification credentials, audit hospital directory trust flags, and inspect append-only admin activity logs.
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 text-xs text-slate-200 shrink-0">
              <p className="font-bold text-teal-300 flex items-center gap-1.5">
                <Activity className="h-4 w-4" />
                Audit Trail Active
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                {adminLogs.length} immutable governance events logged
              </p>
            </div>
          </div>
        </section>

        {/* KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Pending Verifications',
              value: pendingCount,
              icon: Clock,
              accent: 'bg-amber-50 text-amber-700 border-amber-200',
            },
            {
              label: 'Verified Doctors',
              value: `${verifiedDoctorsCount} / ${doctors.length}`,
              icon: Stethoscope,
              accent: 'bg-teal-50 text-teal-700 border-teal-200',
            },
            {
              label: 'Verified Facilities',
              value: `${verifiedHospitalsCount} / ${hospitals.length}`,
              icon: Building2,
              accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            },
            {
              label: 'Tracked Appointments',
              value: appointments.length,
              icon: CalendarCheck,
              accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
            },
          ].map(({ label, value, icon: Icon, accent }) => (
            <div
              key={label}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{label}</p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1 tabular-nums">{value}</p>
              </div>
              <span
                className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </span>
            </div>
          ))}
        </section>

        {/* Admin Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {ADMIN_TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border transition-all ${
                  active
                    ? 'bg-navy-900 text-white border-navy-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400 hover:text-navy-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {id === 'verifications' && pendingCount > 0 && (
                  <span className="rounded-full bg-amber-400 text-navy-950 px-1.5 py-0.5 text-[10px] font-extrabold">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: DOCTOR VERIFICATIONS */}
        {activeTab === 'verifications' && (
          <section className="space-y-4">
            {verificationRequests.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No verification submissions yet"
                description="When doctors submit their medical council registration and institutional ID, they will appear here for clinical review."
              />
            ) : (
              verificationRequests.map((req) => {
                const isOpen = req.status === 'pending' || req.status === 'under_review';
                return (
                  <article
                    key={req.id}
                    className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-extrabold text-navy-900">
                            {req.doctor_name}
                          </h2>
                          <VerificationBadge
                            status={req.status === 'approved' ? 'verified' : req.status}
                          />
                        </div>
                        <p className="text-xs font-semibold text-teal-700">
                          {req.specialization} • {req.qualifications}
                        </p>
                        <p className="text-xs text-slate-500">
                          Institution: <strong>{req.institution_name}</strong> ({req.city})
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-right">
                        <p className="font-bold text-navy-900">{req.license_number}</p>
                        <p className="text-[11px] text-slate-500">{req.issuing_council}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Submitted {formatDateTime(req.submitted_at)}
                        </p>
                      </div>
                    </div>

                    {isOpen ? (
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                            <input
                              type="checkbox"
                              checked={verifyExpMap[req.id] ?? true}
                              onChange={(e) =>
                                setVerifyExpMap((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.checked,
                                }))
                              }
                              className="rounded border-slate-300 text-teal-600"
                            />
                            Verify clinical experience
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                            <input
                              type="checkbox"
                              checked={verifyConsultMap[req.id] ?? false}
                              onChange={(e) =>
                                setVerifyConsultMap((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.checked,
                                }))
                              }
                              className="rounded border-slate-300 text-teal-600"
                            />
                            Verify consultation clinic details
                          </label>
                        </div>

                        <input
                          type="text"
                          value={reviewNotesMap[req.id] || ''}
                          onChange={(e) =>
                            setReviewNotesMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Reviewer audit note (e.g., Verified against NMC / State Council registry)..."
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-teal-500 focus:outline-none"
                        />

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req, 'approved')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-4 py-2 text-xs transition-colors"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve Verification
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req, 'rejected')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 text-rose-700 font-bold px-4 py-2 text-xs transition-colors"
                          >
                            <XCircle className="h-4 w-4" />
                            Reject Submission
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <strong>Review Notes:</strong> {req.review_notes || 'No notes recorded.'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Reviewed {formatDateTime(req.reviewed_at)}
                        </span>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        )}

        {/* TAB 2: HOSPITALS & EMERGENCY FACILITIES */}
        {activeTab === 'hospitals' && (
          <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-navy-900">
                  Hospital &amp; Emergency Facility Directory Governance
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toggle verified trust status only after confirming official facility contact numbers.
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {hospitals.map((h) => {
                const isVerified = h.verification_status === 'verified';
                return (
                  <div
                    key={h.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-navy-900">{h.name}</h3>
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                            <BadgeCheck className="h-3 w-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
                            <ShieldAlert className="h-3 w-3" /> Unverified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {h.city}, {h.state} • Type: <span className="capitalize">{h.facility_type}</span> • Phone:{' '}
                        <strong>{h.phone || 'Unavailable'}</strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === h.id}
                      onClick={() => handleToggleHospital(h)}
                      className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors ${
                        isVerified
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                          : 'bg-teal-600 hover:bg-teal-700 text-white border-teal-600'
                      }`}
                    >
                      {isVerified ? 'Mark Unverified' : 'Mark Verified'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: USERS & APPOINTMENTS OVERVIEW */}
        {activeTab === 'overview' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-3">
              <h2 className="text-base font-extrabold text-navy-900">Registered Accounts Overview</h2>
              <div className="divide-y divide-slate-100">
                {professionals.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy-900 truncate">{p.full_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {p.specialization} • {p.institution}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <RoleBadge role={p.role} size="xs" />
                      <VerificationBadge status={p.verification_status} compact />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-3">
              <h2 className="text-base font-extrabold text-navy-900">Appointment Status Distribution</h2>
              <div className="grid grid-cols-2 gap-3 pt-1">
                {['pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                  <div
                    key={status}
                    className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {status}
                    </p>
                    <p className="text-2xl font-extrabold text-navy-900 tabular-nums">
                      {appointments.filter((a) => a.status === status).length}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 pt-2">
                Privacy policy: Patient visit reasons remain private between the requesting user and the assigned clinician.
              </p>
            </div>
          </section>
        )}

        {/* TAB 4: IMMUTABLE ADMIN ACTIVITY LOGS */}
        {activeTab === 'logs' && (
          <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-navy-900">
                  Admin Activity Logs (Append-Only Audit Trail)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every clinical verification decision and facility governance change is permanently recorded and cannot be edited or deleted.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1 text-[11px] font-bold">
                <Lock className="h-3 w-3" />
                Immutable Log
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-5">Timestamp</th>
                    <th className="py-3 px-4">Admin</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-5">Summary &amp; Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {adminLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-navy-900 whitespace-nowrap">
                        {log.admin_name || 'Clinical Admin'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="rounded-lg bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 text-[11px] font-bold">
                          {log.action_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-slate-700">
                        <p className="font-semibold text-navy-900">{log.summary}</p>
                        {log.review_notes && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{log.review_notes}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </AppLayout>
  );
}
