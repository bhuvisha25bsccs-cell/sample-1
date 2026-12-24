import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  describeRecognitionError,
  getSpeechRecognitionConstructor,
  startRecognition,
  UNSUPPORTED_MESSAGE,
  type SpeechRecognitionConstructor,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
} from './useSpeechRecognition';

class FakeRecognition implements SpeechRecognitionLike {
  lang = '';
  continuous = true;
  interimResults = true;
  maxAlternatives = 3;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;
  started = false;
  stopped = false;

  start() {
    this.started = true;
  }

  stop() {
    this.stopped = true;
  }

  emitTranscript(transcript: string) {
    this.onresult?.({
      results: {
        length: 1,
        0: { 0: { transcript }, length: 1, item: () => ({ transcript }) },
        item: () => ({
          0: { transcript },
          length: 1,
          isFinal: true,
          item: () => ({ transcript }),
        }),
      },
    });
  }

  emitError(error: string) {
    this.onerror?.({ error });
  }

  emitEnd() {
    this.onend?.();
  }
}

function installRecognition(Constructor: SpeechRecognitionConstructor | undefined) {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: Constructor
      ? { SpeechRecognition: Constructor }
      : {},
  });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'window');
});

describe('optional spoken answer recognition', () => {
  it('handles browsers without speech recognition by keeping typing available', () => {
    installRecognition(undefined);
    expect(getSpeechRecognitionConstructor()).toBeNull();
    const onMessage = vi.fn();
    expect(startRecognition({ onTranscript: vi.fn(), onMessage, onEnd: vi.fn() })).toBeNull();
    expect(onMessage).toHaveBeenCalledWith(UNSUPPORTED_MESSAGE);
  });

  it('supports webkitSpeechRecognition and sends transcripts for review without auto-submitting', () => {
    const recognition = new FakeRecognition();
    installRecognition(undefined);
    (globalThis.window as unknown as Record<string, unknown>).webkitSpeechRecognition = class {
      constructor() {
        return recognition;
      }
    } as SpeechRecognitionConstructor;
    expect(getSpeechRecognitionConstructor()).not.toBeNull();

    const onTranscript = vi.fn();
    const onMessage = vi.fn();
    const onEnd = vi.fn();
    const session = startRecognition({ onTranscript, onMessage, onEnd });
    expect(session).not.toBeNull();
    expect(recognition.started).toBe(true);
    expect(recognition.lang).toBe('en-US');
    expect(recognition.interimResults).toBe(false);

    recognition.emitTranscript('  Wednesday  ');
    expect(onTranscript).toHaveBeenCalledWith('Wednesday');
    expect(onMessage).toHaveBeenCalledWith(expect.stringContaining('check the spelling'));
    expect(onTranscript).toHaveBeenCalledTimes(1);

    session?.stop();
    expect(recognition.stopped).toBe(true);
    expect(recognition.onresult).toBeNull();
  });

  it('explains microphone permission denial and other recognition errors gently', () => {
    installRecognition(class {
      constructor() {
        return new FakeRecognition();
      }
    } as SpeechRecognitionConstructor);
    expect(describeRecognitionError('not-allowed')).toContain('Microphone access was blocked');
    expect(describeRecognitionError('service-not-allowed')).toContain('typing');
    expect(describeRecognitionError('no-speech')).toContain('type your spelling');

    const recognition = new FakeRecognition();
    installRecognition(class {
      constructor() {
        return recognition;
      }
    } as SpeechRecognitionConstructor);
    const onMessage = vi.fn();
    startRecognition({ onTranscript: vi.fn(), onMessage, onEnd: vi.fn() });
    recognition.emitError('not-allowed');
    expect(onMessage).toHaveBeenCalledWith(expect.stringContaining('Microphone access was blocked'));
    recognition.emitEnd();
  });
});
