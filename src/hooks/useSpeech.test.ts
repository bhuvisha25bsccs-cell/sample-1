import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSpeechSupported, selectEnglishVoice } from './useSpeech';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isSpeechSupported', () => {
  it('reports unsupported when the browser APIs are missing', () => {
    vi.stubGlobal('window', {});
    expect(isSpeechSupported()).toBe(false);
  });

  it('reports supported when speechSynthesis and SpeechSynthesisUtterance exist', () => {
    vi.stubGlobal('window', {
      speechSynthesis: { speak: () => {}, cancel: () => {} },
      SpeechSynthesisUtterance: function Utterance() {},
    });
    expect(isSpeechSupported()).toBe(true);
  });
});

describe('selectEnglishVoice', () => {
  it('prefers en-US English voices', () => {
    const chosen = selectEnglishVoice([
      { lang: 'fr-FR', name: 'French' },
      { lang: 'en-GB', name: 'British English' },
      { lang: 'en-US', name: 'US English' },
    ]);
    expect(chosen?.name).toBe('US English');
  });

  it('falls back to en-GB, then any English voice, then null', () => {
    expect(
      selectEnglishVoice([
        { lang: 'es-ES', name: 'Spanish' },
        { lang: 'en-GB', name: 'British English' },
      ])?.name,
    ).toBe('British English');
    expect(
      selectEnglishVoice([
        { lang: 'en-AU', name: 'Australian English' },
        { lang: 'de-DE', name: 'German' },
      ])?.name,
    ).toBe('Australian English');
    expect(selectEnglishVoice([{ lang: 'fr-FR', name: 'French' }])).toBeNull();
    expect(selectEnglishVoice([])).toBeNull();
  });
});
