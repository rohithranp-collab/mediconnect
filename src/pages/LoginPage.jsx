import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, PhoneCall, ShieldCheck } from 'lucide-react';
import Logo from '../components/common/Logo';
import DemoBanner from '../components/common/DemoBanner';
import RoleBadge from '../components/common/RoleBadge';
import VerificationBadge from '../components/common/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS } from '../data/demoData';

export default function LoginPage() {
  const {
    login,
    loginAsDemoPersona,
    resendConfirmationEmail,
    isSupabaseConfigured,
    authError,
    setAuthError,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  async function handleSubmit(e) {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const { error } = await login({ email, password });
    setSubmitting(false);

    if (!error) {
      navigate(redirectTo, { replace: true });
    }
  }

  async function handleDemoLogin(personaId) {
    setSubmitting(true);
    const { error } = await loginAsDemoPersona(personaId);
    setSubmitting(false);
    if (!error) {
      navigate(redirectTo, { replace: true });
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Clinical Brand Panel */}
        <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 text-white p-10 flex-col justify-between">
          <Logo to="/" dark size="lg" />

          <div className="space-y-6 max-w-md">
            <h1 className="text-3xl font-extrabold leading-tight">
              Welcome back to your clinical community.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Access specialty-based case discussions, peer-reviewed medical resources, and verified peer connections—secured with role-based permissions.
            </p>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2 text-xs text-slate-200">
              <div className="flex items-center gap-2 font-semibold text-teal-300">
                <ShieldCheck className="h-4 w-4" />
                Clinical Integrity &amp; Free Emergency Access
              </div>
              <p className="text-slate-300 leading-relaxed">
                Emergency hospital discovery and India 112 guidance remain publicly available without signing in.
              </p>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-1.5 text-rose-300 hover:text-rose-200 font-semibold pt-1"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Open Public Emergency Hub →
              </Link>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} MediConnect • Healthcare Professional Networking
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md space-y-6">
            <div className="lg:hidden">
              <Logo to="/" />
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">Sign in to MediConnect</h2>
              <p className="text-sm text-slate-600 mt-1">
                New to the platform?{' '}
                <Link to="/register" className="font-semibold text-teal-700 hover:text-teal-800">
                  Create a healthcare account
                </Link>
              </p>
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 space-y-2 text-sm text-rose-700">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
                {isSupabaseConfigured &&
                  /email not confirmed/i.test(authError) &&
                  email.trim() && (
                    <div className="pl-7 flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          setResendStatus('Sending...');
                          const { error } = await resendConfirmationEmail(email);
                          setResendStatus(
                            error
                              ? `Could not resend: ${error}`
                              : 'Confirmation email resent! Check your inbox & spam folder.'
                          );
                        }}
                        className="font-bold text-teal-800 underline hover:text-teal-900"
                      >
                        Resend confirmation email
                      </button>
                      {resendStatus && <span className="text-slate-600">{resendStatus}</span>}
                    </div>
                  )}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-6 space-y-4"
            >
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Work or Academic Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@hospital.org"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-3 text-sm shadow-sm transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Transparent Demo Mode Quick-Login Section */}
            {!isSupabaseConfigured && (
              <div className="rounded-2xl bg-white border border-teal-200/80 p-5 space-y-3 shadow-xs">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Local Demo Mode — Quick Persona Preview
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Supabase credentials are not configured yet. Sign in instantly with a sample account to test each role:
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DEMO_USERS.filter((u) => u.id !== 'demo-hosp-1').map((persona) => (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => handleDemoLogin(persona.id)}
                      className="text-left rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 p-3 transition-all"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-navy-900 truncate">
                          {persona.full_name}
                        </span>
                        <VerificationBadge status={persona.verification_status} compact />
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <RoleBadge role={persona.role} size="xs" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
