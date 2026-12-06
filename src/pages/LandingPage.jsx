import { Link } from 'react-router-dom';
import {
  Ambulance,
  ArrowRight,
  AudioLines,
  BadgeCheck,
  BookOpen,
  Bot,
  Building2,
  Droplets,
  Flame,
  Globe,
  GraduationCap,
  HeartPulse,
  Lock,
  MapPin,
  Mic,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  Volume2,
} from 'lucide-react';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';

const FEATURES = [
  {
    icon: Stethoscope,
    title: 'Verified Clinical Networking',
    desc: 'Connect with doctors, ICU nurses, residents, and medical institutions with transparent credential verification statuses.',
  },
  {
    icon: Flame,
    title: 'Specialty Hype Discussions',
    desc: 'Share anonymized clinical pearls, imaging, and PDFs across specialties—with the most hyped peer-endorsed post spotlighted on top.',
  },
  {
    icon: BookOpen,
    title: 'Curated Medical Resources',
    desc: 'Explore peer-reviewed papers, OSCE guides, and clinical slide decks with fast specialty filters and personal bookmarks.',
  },
  {
    icon: MapPin,
    title: 'Interactive Hospital Map',
    desc: 'Locate 24/7 emergency rooms, trauma centers, and blood banks on an interactive OpenStreetMap view with one-click directions.',
  },
  {
    icon: Droplets,
    title: 'Consent-First Blood Donor Network',
    desc: 'Search compatible blood donors by city and send privacy-preserving contact requests without exposing personal phone numbers.',
  },
  {
    icon: Lock,
    title: 'Security & Privacy by Design',
    desc: 'Built on Supabase Row Level Security with strict anti-self-verification triggers and zero patient PII policy.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Select Your Clinical Role',
    desc: 'Register as a Doctor, Nurse, Medical Student, or Hospital administrator with your specialty and institution.',
  },
  {
    step: '02',
    title: 'Credential Review Queue',
    desc: 'Every account starts as Pending until institutional or medical council details are reviewed—protecting community trust.',
  },
  {
    step: '03',
    title: 'Collaborate & Bookmark',
    desc: 'Publish educational case discussions, attach clinical PDFs, hype top peer insights, and bookmark medical resources.',
  },
  {
    step: '04',
    title: 'Healthcare AI & 24/7 Emergency Hub',
    desc: 'Ask Healthcare AI medical learning questions by text or voice, and access India 112 and live hospital maps anytime.',
  },
];

const AI_CAPABILITIES = [
  {
    icon: BookOpen,
    title: 'Approved Education Base',
    desc: 'Retrieves verified MediConnect educational resources across endocrinology, pharmacology, anatomy, lab tests, and first aid—with clear source citations.',
  },
  {
    icon: Mic,
    title: 'Voice Input & Voice Notes',
    desc: 'Speak your questions or record replayable voice notes with live waveform feedback and mandatory text confirmation before sending.',
  },
  {
    icon: Volume2,
    title: 'Spoken AI Explanations',
    desc: 'Listen to Healthcare read explanations aloud with pause, resume, speed selection, and live word highlighting.',
  },
  {
    icon: Globe,
    title: 'English, Hindi & Kannada',
    desc: 'Switch seamlessly between English, हिन्दी, and ಕನ್ನಡ with responsible medical safety guardrails active in every conversation.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-navy-800 text-white">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #14B8A6 0%, transparent 45%), radial-gradient(circle at 80% 70%, #0D9488 0%, transparent 40%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/15 border border-teal-400/30 px-3.5 py-1.5 text-xs font-semibold text-teal-200">
                <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                Trusted Healthcare Networking, Education &amp; Emergency Hub
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.1]">
                Where Clinical Minds{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-300">
                  Connect, Learn &amp; Save Lives
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                MediConnect unites doctors, nurses, medical students, hospitals, and emergency seekers in one modern clinical platform—combining specialty discussions, peer-reviewed resources, and always-free 24/7 hospital discovery.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold px-6 py-3.5 text-sm shadow-lg shadow-teal-500/25 transition-all"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/healthcare-ai"
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-navy-950 hover:bg-teal-50 font-bold px-5 py-3.5 text-sm shadow-lg transition-all"
                >
                  <Bot className="h-4 w-4 text-teal-600" />
                  Try Healthcare AI
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold px-5 py-3.5 text-sm transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/emergency"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold px-5 py-3.5 text-sm shadow-lg shadow-rose-900/30 transition-all"
                >
                  <PhoneCall className="h-4 w-4" />
                  Emergency 112 Hub
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
                <div>
                  <p className="text-2xl font-extrabold text-white">4 Roles</p>
                  <p className="text-xs text-slate-300 mt-0.5">Doctors, Nurses, Students &amp; Hospitals</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-teal-300">112 Free</p>
                  <p className="text-xs text-slate-300 mt-0.5">Emergency map open to everyone</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white">RLS Safe</p>
                  <p className="text-xs text-slate-300 mt-0.5">Zero patient PII &amp; strict verification</p>
                </div>
              </div>
            </div>

            {/* Hero Right Visual Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white text-slate-900 p-6 shadow-2xl shadow-navy-950/50 border border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-10 w-10 rounded-full bg-teal-600 text-white font-bold text-sm flex items-center justify-center">
                      AD
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-navy-900">Dr. Ananya Deshmukh</span>
                        <BadgeCheck className="h-4 w-4 text-teal-600" />
                      </div>
                      <p className="text-xs text-slate-500">Cardiology • AIIMS New Delhi</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 text-[11px] font-bold">
                    <Flame className="h-3 w-3" />
                    Top Hyped
                  </span>
                </div>

                <div className="space-y-2">
                  <span className="inline-block text-[11px] font-semibold uppercase tracking-wide text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full">
                    Fictional ECG Case Study
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Simulated 12-lead ECG triage pearl: evaluating diffuse ST depressions with aVR elevation before routine P2Y12 loading.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
                    <div className="flex items-center gap-2 text-teal-700 font-semibold text-xs">
                      <BookOpen className="h-4 w-4" />
                      Resource Library
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Peer-reviewed PDFs &amp; clinical decks
                    </p>
                  </div>
                  <div className="rounded-2xl bg-rose-50 border border-rose-200/80 p-3.5">
                    <div className="flex items-center gap-2 text-rose-700 font-semibold text-xs">
                      <Ambulance className="h-4 w-4" />
                      24/7 ER Map
                    </div>
                    <p className="text-xs text-rose-700/80 mt-1">
                      India 112 &amp; trauma routing
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-navy-900 text-white p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-5 w-5 text-teal-400 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold">Credential Verification Guard</p>
                      <p className="text-[11px] text-slate-300">
                        Verified doctor badges are reviewer-approved only
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/register"
                    className="text-xs font-bold text-teal-300 hover:text-teal-200 shrink-0"
                  >
                    Join →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="py-20 bg-slate-50 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
              About MediConnect
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
              Built for Every Stakeholder in Modern Healthcare
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Fragmented messaging groups and unverified medical forums slow down clinical learning. MediConnect creates a structured digital ecosystem tailored to every healthcare role—while keeping emergency hospital discovery open to the public.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Stethoscope,
                title: 'Doctors & Specialists',
                desc: 'Lead specialty discussions, publish educational case studies, and build a verified clinical presence.',
                accent: 'bg-teal-50 text-teal-700',
              },
              {
                icon: HeartPulse,
                title: 'Nurses & Critical Care',
                desc: 'Share ward protocols, sepsis checklists, and interprofessional nursing excellence resources.',
                accent: 'bg-cyan-50 text-cyan-800',
              },
              {
                icon: GraduationCap,
                title: 'Medical Students',
                desc: 'Learn from verified clinicians, bookmark high-yield PDFs, and prepare for OSCEs & rotations.',
                accent: 'bg-indigo-50 text-indigo-700',
              },
              {
                icon: Building2,
                title: 'Hospitals & Emergency',
                desc: 'Publish verified emergency readiness details, CME updates, and 24/7 contact & map coordinates.',
                accent: 'bg-navy-900/5 text-navy-800',
              },
            ].map(({ icon: Icon, title, desc, accent }) => (
              <div
                key={title}
                className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className={`h-11 w-11 rounded-xl ${accent} flex items-center justify-center mb-4`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy-900">{title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
                Core Capabilities
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
                Everything Needed for Clinical Networking &amp; Rapid Emergency Access
              </h2>
            </div>
            <Link
              to="/emergency"
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              Try the Interactive Hospital Map
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl bg-slate-50/70 hover:bg-white p-6 border border-slate-200/80 hover:border-teal-300 shadow-xs hover:shadow-lg hover:shadow-teal-900/5 transition-all"
              >
                <div className="h-11 w-11 rounded-xl bg-white border border-slate-200 group-hover:bg-teal-600 group-hover:border-teal-600 text-teal-700 group-hover:text-white flex items-center justify-center transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy-900 mt-4">{title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-20 bg-navy-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-teal-300">
              How It Works
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              From Registration to Verified Clinical Collaboration
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-navy-800/80 border border-navy-700 p-6 space-y-3"
              >
                <span className="inline-block text-xs font-extrabold tracking-widest text-teal-300 bg-teal-500/15 border border-teal-400/20 px-2.5 py-1 rounded-lg">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HEALTHCARE AI MEDICAL ASSISTANT SHOWCASE */}
      <section id="healthcare-ai" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-lg overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 text-white p-8 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-xs font-bold text-teal-200">
                    <Bot className="h-3.5 w-3.5" />
                    Introducing Healthcare AI
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    Meet Healthcare — Your AI Medical Learning Assistant
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Understand diseases, lab reports like CBC, anatomy, medications, first aid, and medical terminology in plain language—by typing, speaking, or sending voice notes.
                  </p>
                </div>

                <div className="space-y-3">
                  <Link
                    to="/healthcare-ai"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 font-extrabold px-6 py-3.5 text-sm shadow-lg shadow-teal-500/20 transition-colors"
                  >
                    <AudioLines className="h-4 w-4" />
                    Open Healthcare AI Chat
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <p className="text-[11px] text-slate-300 text-center">
                    Open to all MediConnect visitors &amp; clinicians • Strict medical safety guardrails
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 p-8 sm:p-10 grid grid-cols-1 sm:grid-cols-2 gap-5 bg-white">
                {AI_CAPABILITIES.map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2.5"
                  >
                    <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-navy-900">{title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-teal-700 to-navy-900 p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Ready to join India’s modern healthcare network?
              </h2>
              <p className="text-sm text-teal-100 max-w-xl">
                Create your professional profile in under two minutes or explore the public emergency hospital finder right now.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white text-navy-900 hover:bg-teal-50 font-bold px-5 py-3 text-sm transition-colors"
              >
                <Users className="h-4 w-4 text-teal-700" />
                Get Started
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-white/30 hover:bg-white/10 text-white font-semibold px-5 py-3 text-sm transition-colors"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
