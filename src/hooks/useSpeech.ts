import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeakResult {
  ok: boolean;
  message: string;
}

export interface SpeechVoiceLike {
  lang: string;
  name: string;
  default?: boolean;
}

/** Prefers clear English voices (en-US / en-GB) when the browser provides them. */
export function selectEnglishVoice(voices: readonly SpeechVoiceLike[]): SpeechVoiceLike | null {
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en'));
  if (english.length === 0) return null;
  const preferred = english.find((voice) => voice.lang.toLowerCase() === 'en-us');
  if (preferred) return preferred;
  const british = english.find((voice) => voice.lang.toLowerCase() === 'en-gb');
  if (british) return british;
  return english[0];
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export interface UseSpeechResult {
  supported: boolean;
  isSpeaking: boolean;
  /** Friendly message when speech fails asynchronously, for visible fallback feedback. */
  error: string | null;
  speak: (word: string) => SpeakResult;
  cancel: () => void;
}

export function useSpeech(): UseSpeechResult {
  const supported = isSpeechSupported();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const voicesRef = useRef<SpeechVoiceLike[]>([]);

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const refreshVoices = () => {
      try {
        voicesRef.current = synth.getVoices();
      } catch {
        voicesRef.current = [];
      }
    };
    refreshVoices();
    synth.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', refreshVoices);
      try {
        synth.cancel();
      } catch {
        // Some browsers throw on cancel during teardown; practice still works without sound.
      }
    };
  }, [supported]);

  const cancel = useCallback(() => {
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation failures so navigation and submission are never blocked.
      }
    }
    setIsSpeaking(false);
    setError(null);
  }, [supported]);

  const speak = useCallback(
    (word: string): SpeakResult => {
      if (!supported) {
        const message = 'Sound is not available in this browser. Use the clue to spell the word.';
        setError(message);
        return { ok: false, message };
      }
      if (!word.trim()) {
        const message = 'There is no word to play right now.';
        setError(message);
        return { ok: false, message };
      }

      try {
        setError(null);
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word);
        const voice = selectEnglishVoice(voicesRef.current);
        if (voice) utterance.voice = voice as SpeechSynthesisVoice;
        utterance.lang = voice?.lang ?? 'en-US';
        utterance.rate = 0.85;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = (event) => {
          setIsSpeaking(false);
          // Cancellation is normal when advancing to the next word; only report real failures.
          if (event.error !== 'interrupted' && event.error !== 'canceled') {
            setError('We could not play the word right now. Please try again or use the clue.');
          }
        };
        window.speechSynthesis.speak(utterance);
        return { ok: true, message: 'Playing the word now.' };
      } catch {
        const message = 'We could not play the word right now. Please try again or use the clue.';
        setIsSpeaking(false);
        setError(message);
        return { ok: false, message };
      }
    },
    [supported],
  );

  return { supported, isSpeaking, error, speak, cancel };
}
