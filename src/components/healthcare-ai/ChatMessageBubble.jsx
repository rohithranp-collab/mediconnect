import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  HelpCircle,
  MapPin,
  Mic,
  Pause,
  PhoneCall,
  Play,
  ShieldCheck,
  Square,
  Stethoscope,
  User,
  Volume2,
} from 'lucide-react';

function formatTimestamp(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

const URGENCY_CONFIG = {
  emergency: {
    label: 'Emergency — Immediate Medical Help',
    badgeClass: 'bg-rose-600 text-white border-rose-600',
    cardClass: 'bg-rose-50 border-rose-300 text-rose-950',
    iconClass: 'text-rose-600',
    Icon: AlertTriangle,
  },
  prompt: {
    label: 'Prompt Medical Attention',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    cardClass: 'bg-amber-50/90 border-amber-200 text-amber-950',
    iconClass: 'text-amber-600',
    Icon: Clock,
  },
  routine: {
    label: 'Routine Care / General Education',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    cardClass: 'bg-teal-50/60 border-teal-200/80 text-teal-950',
    iconClass: 'text-teal-600',
    Icon: CheckCircle2,
  },
};

function renderHighlightedText(text, isSpeakingThis, activeCharRange) {
  const cleanDisplay = text.replace(/\*\*(.*?)\*\*/g, '$1');
  if (!isSpeakingThis || !activeCharRange) {
    return <div className="whitespace-pre-line">{cleanDisplay}</div>;
  }

  const start = Math.max(0, Math.min(activeCharRange.start, cleanDisplay.length));
  const end = Math.max(start, Math.min(activeCharRange.end, cleanDisplay.length));

  return (
    <div className="whitespace-pre-line">
      <span>{cleanDisplay.slice(0, start)}</span>
      <mark className="bg-teal-200/90 text-navy-950 rounded px-0.5">
        {cleanDisplay.slice(start, end)}
      </mark>
      <span>{cleanDisplay.slice(end)}</span>
    </div>
  );
}

export default function ChatMessageBubble({ message, tts, onFollowUpSelect }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isSpeakingThis = tts?.speakingMessageId === message.id;

  const urgencyKey = message.isEmergency
    ? 'emergency'
    : message.urgency && URGENCY_CONFIG[message.urgency]
      ? message.urgency
      : null;
  const urgencyMeta = urgencyKey ? URGENCY_CONFIG[urgencyKey] : null;
  const UrgencyIcon = urgencyMeta?.Icon;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
          isUser
            ? 'bg-navy-900 text-white'
            : urgencyKey === 'emergency'
              ? 'bg-rose-600 text-white'
              : 'bg-gradient-to-br from-teal-500 to-teal-700 text-white'
        }`}
      >
        {isUser ? <User className="h-4.5 w-4.5" /> : <Bot className="h-4.5 w-4.5" />}
      </div>

      {/* Bubble */}
      <div className={`max-w-[90%] sm:max-w-[80%] space-y-2 ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-3.5 text-sm leading-relaxed shadow-xs border ${
            isUser
              ? 'bg-navy-900 text-white border-navy-800 rounded-tr-sm'
              : urgencyKey === 'emergency'
                ? 'bg-white text-slate-900 border-rose-300 ring-1 ring-rose-200 rounded-tl-sm'
                : 'bg-white text-slate-800 border-slate-200/90 rounded-tl-sm'
          }`}
        >
          {/* AI Header */}
          {!isUser && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-navy-900">Healthcare</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    message.mode === 'live'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : message.mode === 'fallback'
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {message.mode === 'live'
                    ? `Live AI${message.provider ? ` (${message.provider})` : ''}`
                    : message.mode === 'fallback'
                      ? 'Fallback • AI Temporarily Unavailable'
                      : 'Demo Mode • Knowledge Base'}
                </span>
                {urgencyMeta && (
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${urgencyMeta.badgeClass}`}
                  >
                    <UrgencyIcon className="h-3 w-3" />
                    {urgencyMeta.label}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">{formatTimestamp(message.timestamp)}</span>
            </div>
          )}

          {/* Privacy Redaction Notice if server stripped accidental PII */}
          {!isUser && message.piiRedacted && (
            <div className="mb-3 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-[11px] text-teal-900 flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span>
                <strong>Privacy Protection:</strong> Potential email, phone, or ID numbers were automatically redacted before contacting the AI provider.
              </span>
            </div>
          )}

          {/* Urgency Guidance Card (Routine / Prompt / Emergency) */}
          {!isUser && urgencyMeta && (
            <div className={`mb-3 rounded-xl border p-3 text-xs space-y-2 ${urgencyMeta.cardClass}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <UrgencyIcon className={`h-4 w-4 shrink-0 mt-0.5 ${urgencyMeta.iconClass}`} />
                  <div>
                    <p className="font-extrabold">Possible Urgency: {urgencyMeta.label}</p>
                    {message.urgencyReason && (
                      <p className="mt-0.5 leading-relaxed opacity-90">{message.urgencyReason}</p>
                    )}
                  </div>
                </div>
              </div>

              {urgencyKey === 'emergency' && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href="tel:112"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold px-3.5 py-2 shadow-xs"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call 112 Now
                  </a>
                  <Link
                    to="/emergency"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-rose-300 text-rose-700 font-bold px-3.5 py-2 hover:bg-rose-100"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Nearest Emergency Hospitals
                  </Link>
                </div>
              )}

              {urgencyKey === 'prompt' && (
                <div className="pt-0.5">
                  <Link
                    to="/emergency"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 underline hover:text-amber-700"
                  >
                    <MapPin className="h-3 w-3" />
                    View 24×7 Hospital Directory &amp; Contacts →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Voice Note Tag + Local Audio Player for User messages */}
          {isUser && (message.inputType === 'voice' || message.inputType === 'voice-note') && (
            <div className="mb-2 flex items-center gap-1.5 text-[11px] text-teal-300 font-semibold">
              <Mic className="h-3 w-3" />
              {message.inputType === 'voice-note'
                ? 'Voice Note (Transcribed & Reviewed)'
                : 'Voice Input (Reviewed)'}
            </div>
          )}

          {isUser && message.localAudioUrl && (
            <div className="mb-2.5 rounded-xl bg-white/10 p-2 space-y-1">
              <audio controls src={message.localAudioUrl} className="w-full h-8" />
              <p className="text-[10px] text-slate-300">
                Local browser playback only — audio is never uploaded or permanently stored.
              </p>
            </div>
          )}

          {/* Main Message Body */}
          {isUser ? (
            <div className="whitespace-pre-line">{message.content}</div>
          ) : (
            renderHighlightedText(message.content, isSpeakingThis, tts?.activeCharRange)
          )}

          {/* Suggested Healthcare Professionals */}
          {!isUser &&
            Array.isArray(message.recommendedProfessionals) &&
            message.recommendedProfessionals.length > 0 && (
              <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                  <Stethoscope className="h-3.5 w-3.5 text-teal-600" />
                  Appropriate Healthcare Professionals to Consider
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {message.recommendedProfessionals.map((prof) => (
                    <span
                      key={prof}
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                        urgencyKey === 'emergency'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-slate-50 text-navy-900 border-slate-200'
                      }`}
                    >
                      {prof}
                    </span>
                  ))}
                </div>
              </div>
            )}

          {/* Trusted Health Information Sources (Approved KB + Verified Public Health References) */}
          {!isUser &&
            ((message.sources && message.sources.length > 0) ||
              (message.trustedLinks && message.trustedLinks.length > 0)) && (
              <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  Trusted Health Information Sources
                </p>

                {message.sources && message.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {message.sources.map((src) => (
                      <span
                        key={src.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1 text-[11px] font-medium text-teal-900"
                      >
                        <ShieldCheck className="h-3 w-3 text-teal-600 shrink-0" />
                        <span>
                          <strong className="text-teal-800">{src.subject}:</strong> {src.title}
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {message.trustedLinks && message.trustedLinks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {message.trustedLinks.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 px-2.5 py-1 text-[11px] font-semibold text-navy-900 hover:text-teal-800 transition-colors"
                      >
                        <span>{link.title}</span>
                        <ExternalLink className="h-3 w-3 text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Helpful Follow-Up Questions (NEVER displayed on emergency messages!) */}
          {!isUser &&
            urgencyKey !== 'emergency' &&
            Array.isArray(message.followUpQuestions) &&
            message.followUpQuestions.length > 0 && (
              <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <HelpCircle className="h-3.5 w-3.5 text-teal-600" />
                  Relevant Follow-Up Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {message.followUpQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onFollowUpSelect?.(q)}
                      className="inline-flex items-center gap-1 text-left rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-400 px-3 py-1.5 text-xs font-medium text-navy-900 hover:text-teal-900 transition-colors"
                    >
                      <span>{q}</span>
                      <ArrowUpRight className="h-3 w-3 text-teal-600 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
        </div>

        {/* Footer Action Bar */}
        <div
          className={`flex flex-wrap items-center gap-2 px-1 text-[11px] text-slate-400 ${
            isUser ? 'justify-end' : 'justify-start'
          }`}
        >
          {isUser ? (
            <span>{formatTimestamp(message.timestamp)}</span>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 px-2.5 py-1 font-semibold text-slate-600 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>

              {tts?.isSupported ? (
                isSpeakingThis ? (
                  <div className="inline-flex items-center gap-1 rounded-lg bg-teal-50 border border-teal-300 px-2 py-1 text-teal-900 font-semibold">
                    {tts.isPaused ? (
                      <button
                        type="button"
                        onClick={tts.resume}
                        className="inline-flex items-center gap-1 px-1.5 hover:text-teal-700"
                        title="Resume reading"
                      >
                        <Play className="h-3.5 w-3.5 fill-teal-600 text-teal-600" />
                        Resume
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={tts.pause}
                        className="inline-flex items-center gap-1 px-1.5 hover:text-teal-700"
                        title="Pause reading"
                      >
                        <Pause className="h-3.5 w-3.5 text-teal-700" />
                        Pause
                      </button>
                    )}
                    <span className="text-teal-300">|</span>
                    <button
                      type="button"
                      onClick={tts.stop}
                      className="inline-flex items-center gap-1 px-1.5 text-rose-700 hover:text-rose-800"
                      title="Stop reading"
                    >
                      <Square className="h-3 w-3 fill-rose-600" />
                      Stop
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => tts.speak(message.id, message.content)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 px-2.5 py-1 font-semibold text-slate-600 transition-colors"
                    title="Listen to Healthcare response"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-teal-600" />
                    Listen
                  </button>
                )
              ) : (
                <span className="text-[11px] text-slate-400">Voice playback unavailable</span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
