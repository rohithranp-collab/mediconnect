import {
  Activity,
  BookOpen,
  Bot,
  Bug,
  ClipboardList,
  Droplets,
  HeartPulse,
  Lock,
  Mic,
  PhoneCall,
  Pill,
  ShieldAlert,
  Stethoscope,
  TestTube2,
  UserSearch,
  Wind,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const QUICK_ACTIONS = [
  {
    id: 'describe-concern',
    label: 'Describe a Health Concern',
    desc: 'Share general symptoms anonymously for educational guidance & urgency level',
    icon: ClipboardList,
    mode: 'prefill',
    prompt:
      'I have a general health concern I would like educational information about (no personal details): ',
    accent: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'specialist-guide',
    label: 'Which Specialist to See?',
    desc: 'Learn which type of doctor or clinician fits your concern',
    icon: UserSearch,
    mode: 'prefill',
    prompt: 'Which type of healthcare professional should someone consider seeing for ',
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    id: 'lab-report',
    label: 'Understand a Lab Test',
    desc: 'Plain-English explanation of CBC, HbA1c, lipid panel & routine labs',
    icon: TestTube2,
    mode: 'send',
    prompt: 'Explain a complete blood count (CBC) test.',
    accent: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    id: 'medication-info',
    label: 'Medication Precautions',
    desc: 'General uses, common side effects & safe questions for your doctor',
    icon: Pill,
    mode: 'prefill',
    prompt: 'What are the general uses, common side effects, and precautions for ',
    accent: 'bg-amber-50 text-amber-800 border-amber-200',
  },
];

export const SUGGESTED_QUESTIONS = [
  {
    question: 'Explain diabetes in simple terms.',
    category: 'Endocrinology',
    icon: Droplets,
    accent: 'text-teal-700 bg-teal-50',
  },
  {
    question: 'What is the difference between a virus and bacteria?',
    category: 'Infectious Diseases',
    icon: Bug,
    accent: 'text-cyan-700 bg-cyan-50',
  },
  {
    question: 'Explain the human circulatory system.',
    category: 'Anatomy & Physiology',
    icon: HeartPulse,
    accent: 'text-rose-700 bg-rose-50',
  },
  {
    question: 'What are common treatment approaches for asthma?',
    category: 'Pulmonology',
    icon: Wind,
    accent: 'text-sky-700 bg-sky-50',
  },
  {
    question: 'Explain a complete blood count (CBC) test.',
    category: 'Lab Diagnostics',
    icon: TestTube2,
    accent: 'text-indigo-700 bg-indigo-50',
  },
  {
    question: 'What is first aid?',
    category: 'First Aid',
    icon: Activity,
    accent: 'text-emerald-700 bg-emerald-50',
  },
  {
    question: 'Explain the mechanism of antibiotics.',
    category: 'Pharmacology',
    icon: Pill,
    accent: 'text-amber-700 bg-amber-50',
  },
  {
    question: 'Help me understand medical terminology.',
    category: 'Medical Education',
    icon: BookOpen,
    accent: 'text-navy-800 bg-slate-100',
  },
];

export default function WelcomeScreen({ onSelectQuestion, onPrefillQuestion, apiStatus }) {
  return (
    <div className="max-w-4xl mx-auto py-5 sm:py-8 px-2 sm:px-4 space-y-7">
      {/* Hero Greeting */}
      <div className="text-center space-y-3.5">
        <div className="mx-auto h-16 w-16 rounded-3xl bg-gradient-to-br from-teal-500 to-navy-900 text-white flex items-center justify-center shadow-lg shadow-teal-700/20">
          <Bot className="h-8 w-8" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-bold text-teal-800">
            <Stethoscope className="h-3.5 w-3.5" />
            MediConnect AI Health Assistant
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
            Meet Healthcare
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Your AI-powered medical learning and health information assistant. Describe general health concerns, explore urgency guidance, find the right specialist type, and review trusted medical sources.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-600 shadow-2xs">
            <Mic className="h-3.5 w-3.5 text-teal-600" />
            Voice Chat &amp; Voice Notes (English • हिन्दी • ಕನ್ನಡ)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-600 shadow-2xs">
            <Lock className="h-3.5 w-3.5 text-teal-600" />
            Privacy-First — Do Not Share Personal IDs
          </span>
        </div>
      </div>

      {/* Honest Demo Mode Notice if API key isn't configured */}
      {apiStatus && !apiStatus.configured && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Demo Mode Active — No Server AI API Key Configured Yet</p>
            <p className="leading-relaxed text-amber-800">
              Healthcare will not fake AI responses. Answers are served directly from MediConnect’s approved{' '}
              <code className="bg-amber-100 px-1 py-0.5 rounded font-semibold">education-data/</code> library until a server-side AI key is configured.
            </p>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 text-center">
          Quick Actions
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {QUICK_ACTIONS.map(({ id, label, desc, icon: Icon, mode, prompt, accent }) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                mode === 'send' ? onSelectQuestion(prompt) : onPrefillQuestion?.(prompt)
              }
              className="text-left rounded-2xl bg-white border border-slate-200/90 hover:border-teal-400 hover:shadow-md p-3.5 transition-all space-y-2"
            >
              <div className={`h-9 w-9 rounded-xl border flex items-center justify-center ${accent}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
              <p className="text-xs font-extrabold text-navy-900">{label}</p>
              <p className="text-[11px] text-slate-500 leading-snug">{desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* 8 Suggested Question Cards */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 text-center">
          Suggested Medical Learning Questions
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SUGGESTED_QUESTIONS.map(({ question, category, icon: Icon, accent }) => (
            <button
              key={question}
              type="button"
              onClick={() => onSelectQuestion(question)}
              className="group text-left rounded-2xl bg-white border border-slate-200/90 hover:border-teal-400 hover:shadow-md p-4 transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`h-9 w-9 rounded-xl ${accent} flex items-center justify-center shrink-0`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-teal-700">
                  {category}
                </span>
              </div>
              <p className="text-xs font-semibold text-navy-900 leading-snug group-hover:text-teal-800">
                {question}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Responsible Medical Safety & Urgency Legend */}
      <div className="rounded-2xl bg-navy-900 text-slate-200 p-4 sm:p-5 space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="font-bold text-white">Medical Safety &amp; Privacy Commitment</p>
            <p className="text-slate-300 leading-relaxed">
              Healthcare provides educational information only—it never diagnoses diseases, prescribes medicines or dosages, or replaces a doctor. Avoid entering personal names, phone numbers, or medical record IDs.
            </p>
          </div>
          <Link
            to="/emergency"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold px-4 py-2.5 text-xs transition-colors"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Emergency 112 Hub
          </Link>
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-slate-400 font-semibold">Urgency indicators shown in replies:</span>
          <span className="rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30 px-2.5 py-0.5 font-semibold">
            Routine Care
          </span>
          <span className="rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30 px-2.5 py-0.5 font-semibold">
            Prompt Medical Attention
          </span>
          <span className="rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30 px-2.5 py-0.5 font-semibold">
            Emergency — Immediate Help (112)
          </span>
        </div>
      </div>
    </div>
  );
}
