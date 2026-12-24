import { describe, expect, it } from 'vitest';
import type { AppState, Attempt } from '../data/types';
import { createDefaultState } from './storage';
import { markWordReviewed, recordAttempt, removeWord, saveWordForReview } from './wordBank';

const baseAttempt: Attempt = {
  wordId: '1-cat',
  spelling: 'cat',
  entered: 'catt',
  correct: false,
  attemptNumber: 1,
  timestamp: '2026-04-10T09:00:00.000Z',
  mode: 'practice',
};

describe('personal Word Bank updates', () => {
  it('saves a mistake as a new entry with grade and miss count', () => {
    const result = recordAttempt(createDefaultState(), baseAttempt);
    expect(result.attempts).toHaveLength(1);
    expect(result.wordBank).toEqual([
      {
        wordId: '1-cat',
        spelling: 'cat',
        meaning: 'a small furry pet that says meow',
        grade: 1,
        missCount: 1,
        reviewCount: 0,
        lastMissedAt: baseAttempt.timestamp,
        mastered: false,
      },
    ]);
  });

  it('increments miss count on repeated mistakes without duplicating entries', () => {
    const first = recordAttempt(createDefaultState(), baseAttempt);
    const second = recordAttempt(first, { ...baseAttempt, timestamp: '2026-04-11T09:00:00.000Z' });
    expect(second.wordBank).toHaveLength(1);
    expect(second.wordBank[0].missCount).toBe(2);
    expect(second.wordBank[0].lastMissedAt).toBe('2026-04-11T09:00:00.000Z');
  });

  it('marks an entry mastered after a correct answer', () => {
    const withMistake = recordAttempt(createDefaultState(), baseAttempt);
    const corrected = recordAttempt(withMistake, {
      ...baseAttempt,
      entered: 'cat',
      correct: true,
      mode: 'review',
    });
    expect(corrected.wordBank[0].mastered).toBe(true);
    expect(corrected.wordBank[0].reviewCount).toBe(1);
  });

  it('tracks review attempts and reopens mastery on a review miss', () => {
    let state: AppState = recordAttempt(createDefaultState(), baseAttempt);
    state = recordAttempt(state, {
      ...baseAttempt,
      entered: 'cat',
      correct: true,
      mode: 'review',
    });
    state = recordAttempt(state, {
      ...baseAttempt,
      entered: 'cta',
      correct: false,
      mode: 'review',
    });
    expect(state.wordBank[0].mastered).toBe(false);
    expect(state.wordBank[0].reviewCount).toBe(2);
    expect(state.wordBank[0].missCount).toBe(2);
  });

  it('does not add entries for correct answers on words never missed', () => {
    const result = recordAttempt(createDefaultState(), {
      ...baseAttempt,
      entered: 'cat',
      correct: true,
    });
    expect(result.wordBank).toEqual([]);
  });

  it('saves a word once, marks it reviewed and removes it locally', () => {
    const day = new Date(2026, 3, 10, 9, 0, 0);
    let state = saveWordForReview(
      createDefaultState(),
      { wordId: '1-cat', spelling: 'cat', grade: 1 },
      day,
    );
    expect(state.wordBank).toHaveLength(1);
    expect(state.wordBank[0].meaning).toBe('a small furry pet that says meow');
    expect(state.wordBank[0].mastered).toBe(false);

    const duplicate = saveWordForReview(state, {
      wordId: '1-cat',
      spelling: 'cat',
      grade: 1,
      meaning: 'a different meaning',
    });
    expect(duplicate).toBe(state);

    state = markWordReviewed(state, '1-cat');
    expect(state.wordBank[0].mastered).toBe(true);
    expect(state.wordBank[0].reviewCount).toBe(1);

    state = removeWord(state, '1-cat');
    expect(state.wordBank).toEqual([]);
  });
});
