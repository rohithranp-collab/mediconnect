import { useCallback, useEffect, useRef, useState } from 'react';

const SPEECH_LANG_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

export function useSpeechRecognition() {
  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionCtor);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
    setIsListening(false);
  }, [clearTimer]);

  const cancelListening = useCallback(() => {
    clearTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setTranscript('');
    setInterimTranscript('');
    setElapsedSeconds(0);
    setError('');
  }, [clearTimer]);

  const startListening = useCallback(
    (language = 'en') => {
      if (!SpeechRecognitionCtor) {
        setError(
          'Browser speech recognition is not supported on this device/browser. Please type your question below.'
        );
        return false;
      }

      cancelListening();
      setError('');
      setPermissionDenied(false);
      setElapsedSeconds(0);

      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = SPEECH_LANG_MAP[language] || 'en-IN';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        let finalAccumulated = '';

        recognition.onstart = () => {
          setIsListening(true);
          timerRef.current = setInterval(() => {
            setElapsedSeconds((s) => s + 1);
          }, 1000);
        };

        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finalAccumulated += (finalAccumulated ? ' ' : '') + res[0].transcript.trim();
            } else {
              interim += res[0].transcript;
            }
          }
          setTranscript(finalAccumulated);
          setInterimTranscript(interim.trim());
        };

        recognition.onerror = (event) => {
          clearTimer();
          setIsListening(false);

          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setPermissionDenied(true);
            setError(
              'Microphone access was denied. Enable microphone permission in your browser settings or type your question instead.'
            );
          } else if (event.error === 'no-speech') {
            setError('No speech was detected. Try speaking closer to your microphone or type your question.');
          } else if (event.error === 'language-not-supported') {
            setError(
              `Speech recognition for this language (${recognition.lang}) is not supported by your browser. Try English or type your question.`
            );
          } else if (event.error !== 'aborted') {
            setError(`Voice recognition stopped (${event.error}). You can edit any recognized text or type below.`);
          }
        };

        recognition.onend = () => {
          clearTimer();
          setIsListening(false);
          setInterimTranscript('');
        };

        recognitionRef.current = recognition;
        recognition.start();
        return true;
      } catch (err) {
        clearTimer();
        setIsListening(false);
        setError(err?.message || 'Could not start speech recognition.');
        return false;
      }
    },
    [SpeechRecognitionCtor, cancelListening, clearTimer]
  );

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setElapsedSeconds(0);
    setError('');
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, [clearTimer]);

  return {
    isSupported,
    isListening,
    transcript,
    setTranscript,
    interimTranscript,
    elapsedSeconds,
    error,
    setError,
    permissionDenied,
    startListening,
    stopListening,
    cancelListening,
    resetTranscript,
  };
}
