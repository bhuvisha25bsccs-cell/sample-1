import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

export interface SpeechRecognitionResultLike {
  readonly 0: SpeechRecognitionAlternativeLike;
  readonly length: number;
  isFinal?: boolean;
  item(index: number): SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  readonly results: {
    readonly length: number;
    readonly 0: SpeechRecognitionResultLike;
    item(index: number): SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export const UNSUPPORTED_MESSAGE =
  'Speak Answer is not available in this browser. No worries — typing always works.';

/** Returns the browser's speech-to-text constructor, if available. */
export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const candidate = window as WindowWithSpeechRecognition;
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

export function describeRecognitionError(error: string): string {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was blocked. Allow the microphone in your browser settings, or keep typing your spelling.';
    case 'no-speech':
      return 'We did not hear anything. Try speaking again, or type your spelling.';
    case 'audio-capture':
      return 'No microphone was found. You can keep typing your spelling.';
    case 'network':
      return 'Speech recognition is unavailable right now. You can keep typing your spelling.';
    default:
      return 'We could not catch that. Try again, or type your spelling.';
  }
}

export interface RecognitionSession {
  stop: () => void;
}

export interface RecognitionCallbacks {
  onTranscript: (transcript: string) => void;
  onMessage: (message: string) => void;
  onEnd: () => void;
}

/**
 * Starts one speech-to-text attempt. Results are handed back for review in the
 * editable spelling field and are never submitted automatically. No audio is
 * recorded or uploaded.
 */
export function startRecognition(callbacks: RecognitionCallbacks): RecognitionSession | null {
  const Constructor = getSpeechRecognitionConstructor();
  if (!Constructor) {
    callbacks.onMessage(UNSUPPORTED_MESSAGE);
    return null;
  }

  try {
    const recognition = new Constructor();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results.item(0).item(0).transcript.trim();
      if (!transcript) {
        callbacks.onMessage('We did not catch a word. Try again, or type your spelling.');
        return;
      }
      callbacks.onTranscript(transcript);
      callbacks.onMessage(`We heard "${transcript}" — check the spelling in the box, then press Submit.`);
    };
    recognition.onerror = (event) => {
      callbacks.onMessage(describeRecognitionError(event.error));
    };
    recognition.onend = () => {
      callbacks.onEnd();
    };
    recognition.start();
    return {
      stop: () => {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        try {
          recognition.stop();
        } catch {
          // Some browsers throw when stopping an already-finished recognition session.
        }
      },
    };
  } catch {
    callbacks.onMessage('Speak Answer could not start. You can keep typing your spelling.');
    callbacks.onEnd();
    return null;
  }
}

export interface UseSpeechRecognitionResult {
  supported: boolean;
  isListening: boolean;
  message: string | null;
  start: () => void;
  stop: () => void;
}

/** React wrapper around optional browser speech recognition. */
export function useSpeechRecognition(
  onTranscript: (transcript: string) => void,
): UseSpeechRecognitionResult {
  const supported = getSpeechRecognitionConstructor() !== null;
  const [isListening, setIsListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const sessionRef = useRef<RecognitionSession | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const stop = useCallback(() => {
    if (!sessionRef.current) return;
    sessionRef.current.stop();
    sessionRef.current = null;
    setIsListening(false);
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(() => {
    if (sessionRef.current) return;
    setMessage('Listening now. Speak the word clearly, then check the text in the box.');
    const session = startRecognition({
      onTranscript: (transcript) => onTranscriptRef.current(transcript),
      onMessage: setMessage,
      onEnd: () => {
        sessionRef.current = null;
        setIsListening(false);
      },
    });
    if (session) {
      sessionRef.current = session;
      setIsListening(true);
    }
  }, []);

  return { supported, isListening, message, start, stop };
}
