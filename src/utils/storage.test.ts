import { describe, expect, it } from 'vitest';
import { createDefaultState, parseStoredState } from './storage';

describe('guarded local storage parsing', () => {
  it('returns honest defaults for missing or malformed data', () => {
    expect(parseStoredState(null)).toEqual({ state: createDefaultState(), recovered: false });
    expect(parseStoredState(undefined).state).toEqual(createDefaultState());
    expect(parseStoredState('{bad json')).toEqual({
      state: createDefaultState(),
      recovered: true,
    });
    expect(parseStoredState('[]').recovered).toBe(true);
  });

  it('resets outdated schema versions to defaults', () => {
    const outdated = JSON.stringify({ version: 0, preferences: { grade: 3 } });
    expect(parseStoredState(outdated)).toEqual({ state: createDefaultState(), recovered: true });
  });

  it('keeps valid saved data and drops invalid entries safely', () => {
    const raw = JSON.stringify({
      version: 1,
      preferences: {
        grade: 3,
        difficulty: 'medium',
        soundEnabled: false,
        celebrationsEnabled: false,
      },
      attempts: [
        {
          wordId: '3-mail',
          spelling: 'mail',
          entered: 'mail',
          correct: true,
          attemptNumber: 1,
          timestamp: '2026-06-08T10:00:00.000Z',
          mode: 'practice',
        },
        { wordId: 'bad', timestamp: 'not-a-date' },
      ],
      wordBank: [
        {
          wordId: '3-star',
          spelling: 'star',
          grade: 3,
          missCount: 2,
          reviewCount: 1,
          lastMissedAt: '2026-06-08T10:00:00.000Z',
          mastered: false,
        },
        { wordId: 'invalid', grade: 99 },
      ],
      sessionsCompleted: 4,
      draft: { queueIds: ['3-mail'], index: 0, attemptsOnWord: 0, correctCount: 0, recentIds: [] },
    });

    const { state, recovered } = parseStoredState(raw);
    expect(recovered).toBe(false);
    expect(state.preferences).toEqual({
      grade: 3,
      difficulty: 'medium',
      soundEnabled: false,
      celebrationsEnabled: false,
    });
    expect(state.attempts).toHaveLength(1);
    expect(state.wordBank).toHaveLength(1);
    expect(state.sessionsCompleted).toBe(4);
    expect(state.draft?.queueIds).toEqual(['3-mail']);
  });

  it('drops duplicate Word Bank entries loaded from older saved data', () => {
    const entry = {
      wordId: '1-cat',
      spelling: 'cat',
      grade: 1,
      missCount: 1,
      reviewCount: 0,
      lastMissedAt: '2026-06-08T10:00:00.000Z',
      mastered: false,
    };
    const { state } = parseStoredState(
      JSON.stringify({ version: 1, wordBank: [entry, { ...entry, missCount: 3 }] }),
    );
    expect(state.wordBank).toHaveLength(1);
    expect(state.wordBank[0].missCount).toBe(1);
  });

  it('keeps Word Bank meanings across a save-and-reload round trip', () => {
    const saved = parseStoredState(
      JSON.stringify({
        version: 1,
        wordBank: [
          {
            wordId: '1-cat',
            spelling: 'cat',
            meaning: 'a small furry pet that says meow',
            grade: 1,
            missCount: 2,
            reviewCount: 1,
            lastMissedAt: '2026-06-08T10:00:00.000Z',
            mastered: false,
          },
        ],
      }),
    );
    const reloaded = parseStoredState(JSON.stringify(saved.state));
    expect(reloaded.recovered).toBe(false);
    expect(reloaded.state.wordBank[0].meaning).toBe('a small furry pet that says meow');
  });

  it('uses defaults for invalid individual preference values', () => {
    const { state } = parseStoredState(
      JSON.stringify({ version: 1, preferences: { grade: 99, difficulty: 'impossible' } }),
    );
    expect(state.preferences).toEqual(createDefaultState().preferences);
  });
});
