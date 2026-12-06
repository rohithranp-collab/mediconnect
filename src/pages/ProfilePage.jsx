import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  GraduationCap,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import RoleBadge from '../components/common/RoleBadge';
import VerificationBadge from '../components/common/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { SPECIALTIES } from '../data/demoData';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { posts, followedIds, bookmarkedIds } = useData();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [specialization, setSpecialization] = useState(user?.specialization || 'Cardiology');
  const [qualifications, setQualifications] = useState(user?.qualifications || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [city, setCity] = useState(user?.city || '');
  const [licenseNumber, setLicenseNumber] = useState(user?.license_number || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const myPostsCount = posts.filter((p) => p.author_id === user?.id).length;

  async function handleSave(e, submitForVerification = false) {
    if (e) e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (fullName.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Full name must be at least 2 characters.' });
      return;
    }

    if (submitForVerification && (!licenseNumber.trim() || !institution.trim())) {
      setFeedback({
        type: 'error',
        message:
          'Please enter both your Institution and Medical Council / Student / Hospital Registration ID before submitting for review.',
      });
      return;
    }

    setSaving(true);
    const { error } = await updateProfile({
      full_name: fullName,
      specialization,
      qualifications,
      institution,
      city,
      license_number: licenseNumber,
      bio,
      submitForVerification,
    });
    setSaving(false);

    if (error) {
      setFeedback({ type: 'error', message: error });
      toast.error('Could not save profile', error);
      return;
    }

    const successMsg = submitForVerification
      ? 'Credentials submitted! Your verification status is now Under Review by MediConnect clinical reviewers.'
      : 'Your professional profile has been updated.';
    setFeedback({ type: 'success', message: successMsg });
    toast.success(
      submitForVerification ? 'Credentials submitted' : 'Profile saved',
      successMsg
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Profile Hero Card */}
        <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="h-28 bg-gradient-to-r from-navy-950 via-navy-900 to-teal-800" />
          <div className="px-6 pb-6 -mt-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div
                className={`h-24 w-24 rounded-3xl ${
                  user?.avatar_color || 'bg-teal-600'
                } text-white font-extrabold text-2xl flex items-center justify-center ring-4 ring-white shadow-md`}
              >
                {user?.avatar_initials || 'MC'}
              </div>
              <div className="space-y-1.5 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-navy-900">{user?.full_name}</h1>
                  <RoleBadge role={user?.role} />
                  <VerificationBadge status={user?.verification_status} />
                </div>
                <p className="text-sm text-slate-600">
                  {user?.qualifications || 'Add your qualifications'}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Stethoscope className="h-3.5 w-3.5 text-teal-600" />
                    {user?.specialization || 'Specialty not set'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-teal-600" />
                    {user?.institution || 'Institution not set'}
                  </span>
                  {user?.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" />
                      {user.city}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5 rounded-2xl bg-slate-50 border border-slate-200 px-5 py-3 text-center">
              <div>
                <p className="text-lg font-extrabold text-navy-900">{myPostsCount}</p>
                <p className="text-[11px] text-slate-500 font-medium">Posts</p>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <p className="text-lg font-extrabold text-navy-900">{followedIds.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">Following</p>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <p className="text-lg font-extrabold text-navy-900">{bookmarkedIds.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">Bookmarks</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Edit Profile Form */}
          <form
            onSubmit={(e) => handleSave(e, false)}
            className="lg:col-span-8 rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6 space-y-5"
          >
            <div>
              <h2 className="text-lg font-extrabold text-navy-900">Professional Information</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Keep your qualifications, specialty, and institutional affiliation up to date.
              </p>
            </div>

            {feedback.message && (
              <div
                className={`rounded-xl p-3.5 text-xs flex items-start gap-2 border ${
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
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email (Account Identifier)
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 text-slate-500 px-3.5 py-2.5 text-sm cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Specialization
                </label>
                <select
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                >
                  {SPECIALTIES.filter((s) => s !== 'All Specialties').map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Qualifications
                </label>
                <input
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="e.g., MBBS, MD (Medicine), DM (Cardiology)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Institution / Hospital / College
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g., AIIMS New Delhi"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., New Delhi"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registration / Council / Institutional ID (For Reviewer Verification)
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g., NMC / State Medical Council / INC / College Roll ID"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Clinical Bio &amp; Interests
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Briefly describe your clinical focus, academic interests, or hospital department..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 text-sm shadow-xs transition-colors"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Profile Changes
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right Verification Status Panel */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-navy-900">Verification Status</h2>
                <VerificationBadge status={user?.verification_status} />
              </div>

              {user?.verification_status === 'verified' ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 space-y-1.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Clinical Credentials Verified
                  </p>
                  <p className="leading-relaxed">
                    Your institutional and professional credentials have been approved by MediConnect Clinical Review.
                  </p>
                </div>
              ) : user?.verification_status === 'under_review' ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1.5">
                  <p className="font-bold">Credentials Under Reviewer Audit</p>
                  <p className="leading-relaxed">
                    Your details have been queued for verification. Only MediConnect clinical reviewers (via privileged backend review) can grant Verified status.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Submit your Institution and NMC/INC/Student Registration ID to enter the reviewer queue.{' '}
                    <strong className="text-navy-900">
                      Self-verification is disabled by security policy.
                    </strong>
                  </p>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(null, true)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold py-2.5 text-xs transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4 text-teal-400" />
                    Submit Credentials for Review
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-2">
                <p className="font-semibold text-navy-900 flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-teal-600" />
                  Role-Based Access
                </p>
                <p className="leading-relaxed">
                  Account role: <strong className="capitalize text-navy-900">{user?.role}</strong>. To change account role or verify institutional documents, contact MediConnect Clinical Ops.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
