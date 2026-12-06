import { useCallback, useEffect, useRef, useState } from 'react';

const BAR_COUNT = 16;

export function useVoiceRecorder() {
  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(navigator?.mediaDevices?.getUserMedia) &&
    typeof window.MediaRecorder !== 'undefined';

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [waveformBars, setWaveformBars] = useState(() => Array(BAR_COUNT).fill(12));
  const [error, setError] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);

  const stopAudioPipeline = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setWaveformBars(Array(BAR_COUNT).fill(12));
  }, []);

  const clearRecording = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl('');
    }
    setDurationSeconds(0);
    setError('');
  }, [audioUrl]);

  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    stopAudioPipeline();
    setIsRecording(false);
    setDurationSeconds(0);
  }, [stopAudioPipeline]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      setError('Audio recording is not supported in this browser. You can still type your question below.');
      return false;
    }

    clearRecording();
    setError('');
    setPermissionDenied(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live Web Audio sound-wave analyzer
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateWave = () => {
          analyser.getByteFrequencyData(dataArray);
          const bars = [];
          const step = Math.max(1, Math.floor(dataArray.length / BAR_COUNT));
          for (let i = 0; i < BAR_COUNT; i++) {
            const val = dataArray[i * step] || 0;
            bars.push(Math.max(12, Math.min(100, Math.round((val / 255) * 100))));
          }
          setWaveformBars(bars);
          rafRef.current = requestAnimationFrame(updateWave);
        };
        rafRef.current = requestAnimationFrame(updateWave);
      }

      const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) =>
        window.MediaRecorder.isTypeSupported?.(m)
      );
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
        }
        stopAudioPipeline();
        setIsRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setDurationSeconds(0);
      timerRef.current = setInterval(() => {
        setDurationSeconds((s) => s + 1);
      }, 1000);

      return true;
    } catch (err) {
      stopAudioPipeline();
      setIsRecording(false);
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setPermissionDenied(true);
        setError(
          'Microphone permission was denied. Allow microphone access in your browser bar or use text input instead.'
        );
      } else {
        setError(err?.message || 'Unable to access your microphone.');
      }
      return false;
    }
  }, [clearRecording, isSupported, stopAudioPipeline]);

  useEffect(() => {
    return () => {
      stopAudioPipeline();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [stopAudioPipeline, audioUrl]);

  return {
    isSupported,
    isRecording,
    durationSeconds,
    audioUrl,
    waveformBars,
    error,
    setError,
    permissionDenied,
    startRecording,
    stopRecording,
    cancelRecording,
    clearRecording,
  };
}
