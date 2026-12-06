import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  HeartPulse,
  Loader2,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import DemoBanner from '../components/common/DemoBanner';
import { useAuth } from '../context/AuthContext';
import { SPECIALTIES } from '../data/demoData';

const ROLE_OPTIONS = [
  {
    id: 'doctor',
    label: 'Doctor',
    desc: 'MBBS / MD / MS / Specialist',
    icon: Stethoscope,
  },
  {
    id: 'nurse',
    label: 'Nurse',
    desc: 'RN / ICU / Clinical Nurse',
    icon: HeartPulse,
  },
  {
    id: 'student',
    label: 'Medical Student',
    desc: 'MBBS / Nursing / PG Candidate',
    icon: GraduationCap,
  },
  {
    id: 'hospital',
    label: 'Hospital',
    desc: 'Institution / Teaching Center',
    icon: Building2,
  },
];

export default function RegisterPage() {
  const { register, authError, setAuthError } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('doctor');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [specialization, setSpecialization] = useState('Cardiology');
  const [qualifications, setQualifications] = useState('');
  const [institution, setInstitution] = useState('');
  const [city, setCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailConfirmSent, setEmailConfirmSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setAuthError('');

    if (fullName.trim().length < 2) {
      setAuthError('Please enter your full name or hospital name.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    const { error, needsEmailVerification } = await register({
      full_name: fullName,
      email,
      password,
      role,
      specialization,
      qualifications,
      institution,
      city,
    });
    setSubmitting(false);

    if (!error) {
      if (needsEmailVerification) {
        setEmailConfirmSent(true);
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <Logo to="/" />
          <Link
            to="/login"
            className="text-sm font-semibold text-navy-900 hover:text-teal-700 transition-colors"
          >
            Already have an account? <span className="text-teal-700 underline">Login</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Registration Form */}
          <div className="lg:col-span-8 rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Create your MediConnect account
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Select your healthcare role to personalize your feed, resources, and verification workflow.
            </p>

            {emailConfirmSent ? (
              <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-6 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="h-5 w-5" />
                  Check your email to confirm registration
                </div>
                <p className="text-sm text-emerald-700 leading-relaxed">
                  We sent a verification link to <strong>{email}</strong>. Once confirmed, sign in to access your dashboard and submit your clinical credentials for review.
                </p>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 text-white font-semibold px-4 py-2.5 text-sm"
                >
                  Proceed to Login
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {authError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-sm text-rose-700">
                    <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {/* Role Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                    1. Choose Account Type
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ROLE_OPTIONS.map(({ id, label, desc, icon: Icon }) => {
                      const active = role === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setRole(id)}
                          className={`rounded-2xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${active ? 'text-teal-700' : 'text-slate-500'}`}
                          />
                          <p
                            className={`text-sm font-bold mt-2 ${
                              active ? 'text-navy-900' : 'text-slate-800'
                            }`}
                          >
                            {label}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Personal / Account Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {role === 'hospital' ? 'Hospital / Institution Name *' : 'Full Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={role === 'doctor' ? 'Dr. Aarav Mehta' : role === 'hospital' ? 'City Care Super-Specialty Hospital' : 'Full name'}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@institution.org"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password (min. 6 chars) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Primary Specialty / Department
                    </label>
                    <select
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    >
                      {SPECIALTIES.filter((s) => s !== 'All Specialties').map((spec) => (
                        <option key={spec} value={spec}>
                          {spec}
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
                      placeholder={
                        role === 'doctor'
                          ? 'MBBS, MD'
                          : role === 'nurse'
                            ? 'B.Sc Nursing, RN'
                            : role === 'student'
                              ? '3rd Year MBBS'
                              : 'NABH Accredited'
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Hospital / College / Institution
                    </label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="e.g., AIIMS New Delhi"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru, Mumbai, New Delhi"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-3 text-sm shadow-sm transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create MediConnect Account
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right Security & Verification Info */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-navy-900 text-white p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                Verification Security Policy
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                To maintain clinical trust, <strong className="text-white">users cannot self-assign a Verified Doctor, Nurse, or Hospital badge</strong>.
              </p>
              <ul className="text-xs text-slate-300 space-y-2 pt-1">
                <li>• New accounts begin with <strong className="text-amber-200">Pending</strong> status.</li>
                <li>• Submit your NMC/INC/Institutional ID from your Profile page for clinical reviewer approval.</li>
                <li>• Database RLS &amp; PostgreSQL triggers enforce this rule at the server layer.</li>
              </ul>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
              <h3 className="text-sm font-bold text-navy-900">Patient Privacy Commitment</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Never upload identifiable patient records, names, phone numbers, or unmasked clinical photos. Use fictionalized or strictly de-identified educational scenarios only.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
