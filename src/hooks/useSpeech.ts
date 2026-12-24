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
  speak: (word: string) => SpeakResult;
  cancel: () => void;
}

export function useSpeech(): UseSpeechResult {
  const supported = isSpeechSupported();
  const [isSpeaking, setIsSpeaking] = useState(false);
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
      synth.cancel();
    };
  }, [supported]);

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (word: string): SpeakResult => {
      if (!supported) {
        return {
          ok: false,
          message: 'Sound is not available in this browser. Use the clue to spell the word.',
        };
      }
      if (!word.trim()) {
        return { ok: false, message: 'There is no word to play right now.' };
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word);
        const voice = selectEnglishVoice(voicesRef.current);
        if (voice) utterance.voice = voice as SpeechSynthesisVoice;
        utterance.lang = voice?.lang ?? 'en-US';
        utterance.rate = 0.85;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => {
          setIsSpeaking(false);
        };
        window.speechSynthesis.speak(utterance);
        return { ok: true, message: 'Playing the word now.' };
      } catch {
        setIsSpeaking(false);
        return {
          ok: false,
          message: 'We could not play the word right now. Please try again or use the clue.',
        };
      }
    },
    [supported],
  );

  return { supported, isSpeaking, speak, cancel };
}
