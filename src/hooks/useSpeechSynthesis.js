import { useCallback, useEffect, useMemo, useState } from 'react';

const TTS_LANG_PREFIX = {
  en: 'en',
  hi: 'hi',
  kn: 'kn',
};

const TTS_BCP47 = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

function cleanTextForSpeech(raw = '') {
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/[#_`]/g, '')
    .replace(/•/g, ', ')
    .replace(/\n+/g, '. ');
}

export function useSpeechSynthesis(language = 'en') {
  const isSupported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';

  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(1.0);
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [activeCharRange, setActiveCharRange] = useState(null);

  useEffect(() => {
    if (!isSupported) return;

    function loadVoices() {
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
    }

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isSupported]);

  const langVoices = useMemo(() => {
    const prefix = TTS_LANG_PREFIX[language] || 'en';
    return voices.filter((v) => v.lang?.toLowerCase().startsWith(prefix));
  }, [voices, language]);

  const hasVoiceForLanguage = langVoices.length > 0;

  // Automatically pick best available voice when language changes
  useEffect(() => {
    if (langVoices.length > 0) {
      const preferred =
        langVoices.find((v) => v.lang?.toLowerCase() === TTS_BCP47[language]?.toLowerCase()) ||
        langVoices.find((v) => v.localService) ||
        langVoices[0];
      setSelectedVoiceURI(preferred.voiceURI);
    } else if (voices.length > 0) {
      setSelectedVoiceURI('');
    }
  }, [language, langVoices, voices]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setSpeakingMessageId(null);
    setIsPaused(false);
    setActiveCharRange(null);
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || !speakingMessageId) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported, speakingMessageId]);

  const resume = useCallback(() => {
    if (!isSupported || !speakingMessageId) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported, speakingMessageId]);

  const speak = useCallback(
    (messageId, rawText) => {
      if (!isSupported || !rawText) return;

      window.speechSynthesis.cancel();
      const spokenText = cleanTextForSpeech(rawText);
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = TTS_BCP47[language] || 'en-IN';
      utterance.rate = rate;
      utterance.pitch = 1;

      const matchedVoice = voices.find((v) => v.voiceURI === selectedVoiceURI);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang;
      }

      utterance.onstart = () => {
        setSpeakingMessageId(messageId);
        setIsPaused(false);
        setActiveCharRange(null);
      };

      utterance.onboundary = (event) => {
        if (typeof event.charIndex === 'number') {
          const len =
            typeof event.charLength === 'number' && event.charLength > 0
              ? event.charLength
              : Math.max(1, (spokenText.slice(event.charIndex).match(/^\S+/)?.[0] || '').length);
          setActiveCharRange({ start: event.charIndex, end: event.charIndex + len });
        }
      };

      utterance.onend = () => {
        setSpeakingMessageId(null);
        setIsPaused(false);
        setActiveCharRange(null);
      };

      utterance.onerror = () => {
        setSpeakingMessageId(null);
        setIsPaused(false);
        setActiveCharRange(null);
      };

      setSpeakingMessageId(messageId);
      setIsPaused(false);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, language, rate, selectedVoiceURI, voices]
  );

  return {
    isSupported,
    voices,
    langVoices,
    hasVoiceForLanguage,
    selectedVoiceURI,
    setSelectedVoiceURI,
    rate,
    setRate,
    speakingMessageId,
    isPaused,
    activeCharRange,
    speak,
    pause,
    resume,
    stop,
  };
}
