import { getWordById } from '../data/words';
import type { AppState, Attempt, WordBankEntry } from '../data/types';

/** Updates attempts and the personal Word Bank after a submitted answer. */
export function recordAttempt(state: AppState, attempt: Attempt): AppState {
  const attempts = [...state.attempts, attempt];
  const existing = state.wordBank.find((entry) => entry.wordId === attempt.wordId);
  let wordBank: WordBankEntry[];

  if (attempt.correct) {
    wordBank = existing
      ? state.wordBank.map((entry) =>
          entry.wordId === attempt.wordId
            ? {
                ...entry,
                reviewCount: entry.reviewCount + (attempt.mode === 'review' ? 1 : 0),
                mastered: true,
              }
            : entry,
        )
      : state.wordBank;
  } else {
    const grade = getWordById(attempt.wordId)?.grade ?? 1;
    if (existing) {
      wordBank = state.wordBank.map((entry) =>
        entry.wordId === attempt.wordId
          ? {
              ...entry,
              missCount: entry.missCount + 1,
              reviewCount: entry.reviewCount + (attempt.mode === 'review' ? 1 : 0),
              lastMissedAt: attempt.timestamp,
              mastered: false,
            }
          : entry,
      );
    } else {
      wordBank = [
        ...state.wordBank,
        {
          wordId: attempt.wordId,
          spelling: attempt.spelling,
          grade,
          missCount: 1,
          reviewCount: attempt.mode === 'review' ? 1 : 0,
          lastMissedAt: attempt.timestamp,
          mastered: false,
        },
      ];
    }
  }

  return { ...state, attempts, wordBank };
}
