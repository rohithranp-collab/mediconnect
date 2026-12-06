import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AudioLines,
  Bot,
  Globe,
  History,
  Keyboard,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Settings2,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PublicNavbar from '../components/layout/PublicNavbar';
import WelcomeScreen from '../components/healthcare-ai/WelcomeScreen';
import ChatMessageBubble from '../components/healthcare-ai/ChatMessageBubble';
import ChatSidebar from '../components/healthcare-ai/ChatSidebar';
import VoiceWaveform from '../components/healthcare-ai/VoiceWaveform';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';

const STORAGE_KEY = 'mediconnect_healthcare_ai_chats_v1';

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', bcp47: 'en-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', bcp47: 'kn-IN' },
];

const SPEEDS = [0.75, 0.9, 1.0, 1.15, 1.25, 1.5];

function createEmptyConversation() {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'New Conversation',
    createdAt: new Date().toISOString(),
    messages: [],
  };
}

function loadConversations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createEmptyConversation()];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [createEmptyConversation()];
    return parsed;
  } catch {
    return [createEmptyConversation()];
  }
}

function formatDuration(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function HealthcareAIPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [conversations, setConversations] = useState(loadConversations);
  const [activeChatId, setActiveChatId] = useState(() => loadConversations()[0].id);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiStatus, setApiStatus] = useState(null);

  // Voice & language states
  const [language, setLanguage] = useState('en');
  const [interactionMode, setInteractionMode] = useState('text'); // 'text' | 'voice'
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

  // Voice review draft state (user ALWAYS reviews & confirms speech before sending)
  const [pendingVoiceDraft, setPendingVoiceDraft] = useState(null); // { type: 'voice' | 'voice-note', text: '', audioUrl: '' }

  const speechRec = useSpeechRecognition();
  const voiceRecorder = useVoiceRecorder();
  const tts = useSpeechSynthesis(language);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) || conversations[0],
    [conversations, activeChatId]
  );

  // Persist conversation text history (explicitly strip any temporary localAudioUrl blobs)
  useEffect(() => {
    try {
      const sanitized = conversations.map((chat) => ({
        ...chat,
        messages: chat.messages.map(({ localAudioUrl, ...rest }) => rest),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  // Check backend AI status cleanly (GET /api/healthcare-chat never leaks keys)
  useEffect(() => {
    let active = true;
    fetch('/api/healthcare-chat')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setApiStatus(data);
      })
      .catch(() => {
        if (active) setApiStatus({ configured: false, mode: 'demo', approvedSubjects: [] });
      });
    return () => {
      active = false;
    };
  }, []);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages?.length, sending]);

  // Keep draft synchronized with live speech recognition transcript
  useEffect(() => {
    if (speechRec.transcript || speechRec.interimTranscript) {
      const combined = [speechRec.transcript, speechRec.interimTranscript]
        .filter(Boolean)
        .join(' ')
        .trim();
      setPendingVoiceDraft((prev) => ({
        type: voiceRecorder.isRecording || prev?.type === 'voice-note' ? 'voice-note' : 'voice',
        text: combined,
        audioUrl: prev?.audioUrl || '',
      }));
    }
  }, [speechRec.transcript, speechRec.interimTranscript, voiceRecorder.isRecording]);

  // Attach finished voice-note audioUrl to the draft player for replay/delete before sending
  useEffect(() => {
    if (voiceRecorder.audioUrl) {
      setPendingVoiceDraft((prev) => ({
        type: 'voice-note',
        text: prev?.text || speechRec.transcript || '',
        audioUrl: voiceRecorder.audioUrl,
      }));
    }
  }, [voiceRecorder.audioUrl, speechRec.transcript]);

  function handleNewChat() {
    tts.stop();
    const fresh = createEmptyConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveChatId(fresh.id);
    setApiError('');
    setPendingVoiceDraft(null);
  }

  function handleDeleteChat(chatId) {
    tts.stop();
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== chatId);
      if (remaining.length === 0) {
        const fresh = createEmptyConversation();
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (chatId === activeChatId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
  }

  function handleClearCurrentChat() {
    tts.stop();
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeChat.id ? { ...c, title: 'New Conversation', messages: [] } : c
      )
    );
    setApiError('');
    toast.info('Chat cleared', 'Started a fresh Healthcare AI conversation.');
  }

  async function sendQuestion(questionText, { inputType = 'text', localAudioUrl = '' } = {}) {
    const trimmed = (questionText || '').trim();
    if (!trimmed) {
      setApiError('Please type or speak a medical question before sending.');
      return;
    }
    if (trimmed.length > 2000) {
      setApiError('Please keep your question under 2,000 characters.');
      return;
    }

    setApiError('');
    tts.stop();

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      inputType,
      localAudioUrl: localAudioUrl || undefined,
      timestamp: new Date().toISOString(),
    };

    const targetChatId = activeChat.id;
    const priorHistory = activeChat.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetChatId
          ? {
              ...c,
              title:
                c.messages.length === 0
                  ? trimmed.slice(0, 42) + (trimmed.length > 42 ? '…' : '')
                  : c.title,
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );

    setInput('');
    setPendingVoiceDraft(null);
    speechRec.resetTranscript();
    setSending(true);

    try {
      const response = await fetch('/api/healthcare-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory.slice(-10),
          language,
          inputType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'Could not get a response from Healthcare AI.');
      }

      const aiMsg = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        mode: data.mode || 'demo',
        provider: data.provider || null,
        piiRedacted: Boolean(data.piiRedacted),
        serviceUnavailable: Boolean(data.serviceUnavailable),
        urgency: data.urgency || 'routine',
        urgencyReason: data.urgencyReason || '',
        isEmergency: Boolean(data.isEmergency),
        recommendedProfessionals: data.recommendedProfessionals || [],
        followUpQuestions: data.followUpQuestions || [],
        sources: data.sources || [],
        trustedLinks: data.trustedLinks || [],
        timestamp: new Date().toISOString(),
      };

      if (data.serviceUnavailable) {
        toast.info(
          'AI service temporarily unavailable',
          'Showing verified MediConnect fallback guidance while the AI provider reconnects.'
        );
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, aiMsg] } : c
        )
      );

      if (interactionMode === 'voice' && autoSpeakReplies && tts.isSupported) {
        tts.speak(aiMsg.id, aiMsg.content);
      }
    } catch (err) {
      setApiError(err?.message || 'Unable to connect to the Healthcare AI backend right now.');
    } finally {
      setSending(false);
    }
  }

  function handlePrefillQuestion(template) {
    setInput(template);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    sendQuestion(input, { inputType: 'text' });
  }

  // A. Voice Input (Speech-to-Text dictation)
  function handleToggleDictation() {
    setApiError('');
    if (voiceRecorder.isRecording) return;

    if (speechRec.isListening) {
      speechRec.stopListening();
    } else {
      tts.stop();
      setPendingVoiceDraft({ type: 'voice', text: '', audioUrl: '' });
      speechRec.startListening(language);
    }
  }

  // C. Voice Note Recording (MediaRecorder + parallel speech recognition when available)
  async function handleToggleVoiceNote() {
    setApiError('');
    if (voiceRecorder.isRecording) {
      voiceRecorder.stopRecording();
      if (speechRec.isListening) speechRec.stopListening();
      return;
    }

    tts.stop();
    if (speechRec.isListening) speechRec.cancelListening();
    setPendingVoiceDraft({ type: 'voice-note', text: '', audioUrl: '' });

    const started = await voiceRecorder.startRecording();
    if (started && speechRec.isSupported) {
      speechRec.startListening(language);
    }
  }

  function handleCancelVoiceDraft() {
    if (speechRec.isListening) speechRec.cancelListening();
    if (voiceRecorder.isRecording) voiceRecorder.cancelRecording();
    voiceRecorder.clearRecording();
    speechRec.resetTranscript();
    setPendingVoiceDraft(null);
  }

  function handleConfirmAndSendVoiceDraft() {
    if (speechRec.isListening) speechRec.stopListening();
    if (voiceRecorder.isRecording) voiceRecorder.stopRecording();

    const finalText = (pendingVoiceDraft?.text || '').trim();
    if (!finalText) {
      setApiError(
        'Please review or enter the transcription text before sending your voice question.'
      );
      return;
    }

    // Keep local playback URL for the current session only (never uploaded)
    const sessionUrl = pendingVoiceDraft?.audioUrl || '';
    const inputType = pendingVoiceDraft?.type || 'voice';
    sendQuestion(finalText, { inputType, localAudioUrl: sessionUrl });
  }

  const activeLanguageObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
  const voiceError = speechRec.error || voiceRecorder.error;

  const chatWorkspace = (
    <div
      className={`rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex ${
        user ? 'h-[calc(100vh-8.5rem)] min-h-[620px]' : 'h-[calc(100vh-7.5rem)] min-h-[620px]'
      }`}
    >
      {/* Desktop Conversation Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 h-full">
        <ChatSidebar
          conversations={conversations}
          activeChatId={activeChat.id}
          onSelectChat={(id) => {
            tts.stop();
            setActiveChatId(id);
          }}
          onNewChat={handleNewChat}
          onDeleteChat={handleDeleteChat}
          onClearCurrentChat={handleClearCurrentChat}
          approvedSubjects={apiStatus?.approvedSubjects || []}
        />
      </aside>

      {/* Mobile Conversation History Drawer */}
      {historyDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/50 backdrop-blur-xs"
            onClick={() => setHistoryDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <ChatSidebar
              conversations={conversations}
              activeChatId={activeChat.id}
              onSelectChat={(id) => {
                tts.stop();
                setActiveChatId(id);
              }}
              onNewChat={handleNewChat}
              onDeleteChat={handleDeleteChat}
              onClearCurrentChat={handleClearCurrentChat}
              approvedSubjects={apiStatus?.approvedSubjects || []}
              onCloseMobile={() => setHistoryDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Chat Column */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50/60">
        {/* Top Chat Header Bar */}
        <div className="bg-white border-b border-slate-200/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setHistoryDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Open chat history"
            >
              <History className="h-4 w-4" />
            </button>

            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-500 to-navy-900 text-white flex items-center justify-center shrink-0">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-navy-900 truncate">
                  Healthcare
                </h1>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                    apiStatus?.configured
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {apiStatus?.configured
                    ? `Connected (${apiStatus.provider})`
                    : 'Demo Mode (KB)'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                AI Medical Learning &amp; Health Information Assistant
              </p>
            </div>
          </div>

          {/* Language, Mode & Voice Settings Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Language Selector */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <select
                value={language}
                onChange={(e) => {
                  tts.stop();
                  setLanguage(e.target.value);
                }}
                aria-label="Select chatbot language"
                className="bg-transparent text-xs font-semibold text-navy-900 focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </div>

            {/* Text vs Voice Mode Switch */}
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => setInteractionMode('text')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  interactionMode === 'text'
                    ? 'bg-white text-navy-900 shadow-2xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                Text
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('voice')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  interactionMode === 'voice'
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <AudioLines className="h-3.5 w-3.5" />
                Voice
              </button>
            </div>

            {/* Voice Output Settings Toggle */}
            <button
              type="button"
              onClick={() => setShowVoiceSettings((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showVoiceSettings
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
              }`}
              title="Voice & speaking speed settings"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voice Settings</span>
            </button>

            <button
              type="button"
              onClick={handleClearCurrentChat}
              title="Clear current chat"
              className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:border-rose-300 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Voice Settings Drawer */}
        {showVoiceSettings && (
          <div className="bg-teal-50/70 border-b border-teal-200/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-teal-700" />
                <label className="font-bold text-navy-900">Voice ({activeLanguageObj.label}):</label>
                {tts.isSupported ? (
                  tts.hasVoiceForLanguage ? (
                    <select
                      value={tts.selectedVoiceURI}
                      onChange={(e) => tts.setSelectedVoiceURI(e.target.value)}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs text-slate-800 max-w-[210px]"
                    >
                      {tts.langVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-amber-800 font-semibold">
                      No native {activeLanguageObj.label} voice found in this browser (using system default)
                    </span>
                  )
                ) : (
                  <span className="text-slate-500">Speech synthesis not supported on this browser</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="font-bold text-navy-900">Speed:</label>
                <div className="inline-flex items-center gap-1">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => tts.setRate(s)}
                      className={`rounded-md px-2 py-0.5 font-semibold border ${
                        tts.rate === s
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-1.5 font-semibold text-navy-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSpeakReplies}
                  onChange={(e) => setAutoSpeakReplies(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600"
                />
                Auto-read replies in Voice Mode
              </label>
            </div>

            <button
              type="button"
              onClick={() => setShowVoiceSettings(false)}
              className="text-slate-500 hover:text-navy-900"
              aria-label="Close voice settings"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Language availability warning if user chooses Hindi/Kannada without native TTS voice */}
        {language !== 'en' && tts.isSupported && !tts.hasVoiceForLanguage && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 text-[11px] text-amber-900 flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>
              Your browser/OS does not have a native <strong>{activeLanguageObj.label}</strong> speech voice installed. Text answers and speech recognition (where supported) still work, while spoken playback may fall back to your system voice.
            </span>
          </div>
        )}

        {/* Scrollable Chat Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {activeChat.messages.length === 0 ? (
            <WelcomeScreen
              onSelectQuestion={(q) => sendQuestion(q, { inputType: 'text' })}
              onPrefillQuestion={handlePrefillQuestion}
              apiStatus={apiStatus}
            />
          ) : (
            <>
              {activeChat.messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  tts={tts}
                  onFollowUpSelect={(q) => sendQuestion(q, { inputType: 'text' })}
                />
              ))}

              {/* Typing Indicator */}
              {sending && (
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-700 text-white flex items-center justify-center shrink-0">
                    <Bot className="h-4.5 w-4.5" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm bg-white border border-slate-200 px-4 py-3 shadow-xs flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-teal-500 animate-bounce [animation-delay:0ms]" />
                    <span className="h-2 w-2 rounded-full bg-teal-500 animate-bounce [animation-delay:150ms]" />
                    <span className="h-2 w-2 rounded-full bg-teal-500 animate-bounce [animation-delay:300ms]" />
                    <span className="text-xs text-slate-500 font-medium ml-1">
                      Healthcare is preparing an educational response...
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Composer + Voice Input / Voice Note Review Area */}
        <div className="bg-white border-t border-slate-200/90 p-3 sm:p-4 space-y-3">
          {/* Error Banner */}
          {(apiError || voiceError) && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{apiError || voiceError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setApiError('');
                  speechRec.setError('');
                  voiceRecorder.setError('');
                }}
                className="text-rose-600 hover:text-rose-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Active Listening / Recording Indicator OR Voice Review Panel (MANDATORY Medical Safety Review Before Sending) */}
          {(speechRec.isListening || voiceRecorder.isRecording || pendingVoiceDraft) && (
            <div className="rounded-2xl bg-slate-50 border border-teal-300 p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {(speechRec.isListening || voiceRecorder.isRecording) ? (
                    <>
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600" />
                      </span>
                      <span className="text-xs font-extrabold text-navy-900">
                        {voiceRecorder.isRecording
                          ? `Recording Voice Note (${formatDuration(voiceRecorder.durationSeconds)})`
                          : `Listening in ${activeLanguageObj.label} (${formatDuration(speechRec.elapsedSeconds)})`}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs font-extrabold text-teal-800">
                      Review Recognized Text Before Sending
                    </span>
                  )}
                </div>

                {(speechRec.isListening || voiceRecorder.isRecording) && (
                  <div className="flex items-center gap-2">
                    <VoiceWaveform
                      bars={voiceRecorder.isRecording ? voiceRecorder.waveformBars : []}
                      active
                      color={voiceRecorder.isRecording ? 'rose' : 'teal'}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (voiceRecorder.isRecording) voiceRecorder.stopRecording();
                        if (speechRec.isListening) speechRec.stopListening();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold"
                    >
                      <Square className="h-3 w-3 fill-white" />
                      Stop
                    </button>
                  </div>
                )}
              </div>

              {/* Recorded Voice Note Audio Replay Player */}
              {pendingVoiceDraft?.audioUrl && !voiceRecorder.isRecording && (
                <div className="rounded-xl bg-white border border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <audio controls src={pendingVoiceDraft.audioUrl} className="w-full h-8" />
                    <p className="text-[11px] text-slate-500">
                      Private local recording — audio is never uploaded or permanently stored. Only your reviewed text below is sent to Healthcare AI.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelVoiceDraft}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Recording
                  </button>
                </div>
              )}

              {/* Editable Transcription Preview */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  Recognized Question (Edit to fix any medical terms or medicine names):
                </label>
                <textarea
                  rows={2}
                  value={pendingVoiceDraft?.text || ''}
                  onChange={(e) =>
                    setPendingVoiceDraft((prev) => ({
                      ...(prev || { type: 'voice', audioUrl: '' }),
                      text: e.target.value,
                    }))
                  }
                  placeholder={
                    speechRec.isSupported
                      ? 'Your spoken words will appear here for review...'
                      : 'Browser speech recognition is unavailable here—type what you asked in your voice note to send it to Healthcare AI.'
                  }
                  className="w-full rounded-xl bg-white border border-slate-300 focus:border-teal-500 px-3 py-2 text-xs text-slate-800 focus:outline-none resize-none"
                />
                <p className="text-[11px] text-amber-800 flex items-start gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                  Speech recognition can misunderstand medical terminology, symptoms, or medicine names. Please confirm the text above before sending.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancelVoiceDraft}
                  className="rounded-xl border border-slate-200 bg-white hover:bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={sending || voiceRecorder.isRecording || speechRec.isListening}
                  onClick={handleConfirmAndSendVoiceDraft}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold px-4 py-1.5 text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  Confirm &amp; Send
                </button>
              </div>
            </div>
          )}

          {/* Voice-First Action Strip when in Voice Mode */}
          {interactionMode === 'voice' && !pendingVoiceDraft && !speechRec.isListening && !voiceRecorder.isRecording && (
            <div className="rounded-2xl bg-gradient-to-r from-teal-50 to-slate-50 border border-teal-200/80 p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <p className="font-bold text-navy-900">Voice Conversation Mode ({activeLanguageObj.native})</p>
                <p className="text-[11px] text-slate-500">
                  Tap Speak Question for live dictation or Record Voice Note to replay before sending.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  disabled={!speechRec.isSupported}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold px-4 py-2 text-xs shadow-xs"
                >
                  <Mic className="h-4 w-4" />
                  Speak Question
                </button>
                <button
                  type="button"
                  onClick={handleToggleVoiceNote}
                  disabled={!voiceRecorder.isSupported}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white font-bold px-4 py-2 text-xs shadow-xs"
                >
                  <AudioLines className="h-4 w-4 text-teal-300" />
                  Record Voice Note
                </button>
              </div>
            </div>
          )}

          {/* Compact Quick-Action Pills when chatting */}
          {activeChat.messages.length > 0 && !pendingVoiceDraft && !speechRec.isListening && !voiceRecorder.isRecording && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  handlePrefillQuestion(
                    'I have a general health concern (no personal details): '
                  )
                }
                className="shrink-0 rounded-full bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 px-3 py-1 font-semibold text-slate-700 hover:text-teal-800 transition-colors"
              >
                + Describe Health Concern
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePrefillQuestion(
                    'Which type of doctor or healthcare professional should someone see for '
                  )
                }
                className="shrink-0 rounded-full bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 px-3 py-1 font-semibold text-slate-700 hover:text-teal-800 transition-colors"
              >
                + Which Specialist?
              </button>
              <button
                type="button"
                onClick={() => sendQuestion('Explain a complete blood count (CBC) test.')}
                className="shrink-0 rounded-full bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 px-3 py-1 font-semibold text-slate-700 hover:text-teal-800 transition-colors"
              >
                + Lab Test Guide
              </button>
              <a
                href="tel:112"
                className="shrink-0 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1 font-bold text-rose-700 transition-colors"
              >
                Emergency: Call 112
              </a>
            </div>
          )}

          {/* Standard Message Input Bar with Mic, Voice Note & Send Buttons */}
          <form onSubmit={handleFormSubmit} className="flex items-end gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Speak Question (Speech-to-Text) */}
              <button
                type="button"
                onClick={handleToggleDictation}
                disabled={sending || voiceRecorder.isRecording}
                title={
                  speechRec.isSupported
                    ? speechRec.isListening
                      ? 'Stop voice input'
                      : `Speak your question (${activeLanguageObj.label})`
                    : 'Speech recognition unavailable in this browser'
                }
                className={`h-11 w-11 rounded-xl border flex items-center justify-center transition-all ${
                  speechRec.isListening
                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                    : speechRec.isSupported
                      ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
                      : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                }`}
              >
                {speechRec.isListening ? (
                  <MicOff className="h-4.5 w-4.5" />
                ) : (
                  <Mic className="h-4.5 w-4.5" />
                )}
              </button>

              {/* Record Voice Note (MediaRecorder) */}
              <button
                type="button"
                onClick={handleToggleVoiceNote}
                disabled={sending}
                title={
                  voiceRecorder.isSupported
                    ? voiceRecorder.isRecording
                      ? 'Stop voice note recording'
                      : 'Record a voice note (replay before sending)'
                    : 'Audio recording unavailable in this browser'
                }
                className={`h-11 w-11 rounded-xl border flex items-center justify-center transition-all ${
                  voiceRecorder.isRecording
                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                    : voiceRecorder.isSupported
                      ? 'bg-slate-50 text-navy-900 border-slate-200 hover:border-teal-400 hover:text-teal-700'
                      : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                }`}
              >
                <AudioLines className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="flex-1">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleFormSubmit(e);
                  }
                }}
                placeholder={`Ask Healthcare a medical education question in ${activeLanguageObj.label}...`}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="h-11 px-4 sm:px-5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-sm inline-flex items-center gap-2 shadow-xs transition-colors shrink-0"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center">
            Healthcare provides educational health information only — not diagnosis or prescriptions. In emergencies, dial{' '}
            <a href="tel:112" className="text-rose-600 font-bold underline">
              112
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );

  // Healthcare AI is accessible to ALL users (authenticated or public)
  if (user) {
    return <AppLayout>{chatWorkspace}</AppLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {chatWorkspace}
      </main>
    </div>
  );
}
