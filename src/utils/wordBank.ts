import { getWordById } from '../data/words';
import type { AppState, Attempt, Grade, WordBankEntry } from '../data/types';

export interface SaveableWord {
  wordId: string;
  spelling: string;
  grade: Grade;
  meaning?: string;
}

function meaningFor(wordId: string, meaning?: string): string | undefined {
  return meaning ?? getWordById(wordId)?.meaning;
}

/** Saves a word once; repeated saves never duplicate an entry. */
export function saveWordForReview(
  state: AppState,
  word: SaveableWord,
  now: Date = new Date(),
): AppState {
  if (state.wordBank.some((entry) => entry.wordId === word.wordId)) return state;
  const meaning = meaningFor(word.wordId, word.meaning);
  const entry: WordBankEntry = {
    wordId: word.wordId,
    spelling: word.spelling,
    ...(meaning ? { meaning } : {}),
    grade: word.grade,
    missCount: 1,
    reviewCount: 0,
    lastMissedAt: now.toISOString(),
    mastered: false,
  };
  return { ...state, wordBank: [...state.wordBank, entry] };
}

/** Marks a saved word as reviewed without creating duplicate entries. */
export function markWordReviewed(state: AppState, wordId: string): AppState {
  if (!state.wordBank.some((entry) => entry.wordId === wordId)) return state;
  return {
    ...state,
    wordBank: state.wordBank.map((entry) =>
      entry.wordId === wordId
        ? { ...entry, reviewCount: entry.reviewCount + 1, mastered: true }
        : entry,
    ),
  };
}

/** Removes a word from the personal Word Bank. */
export function removeWord(state: AppState, wordId: string): AppState {
  if (!state.wordBank.some((entry) => entry.wordId === wordId)) return state;
  return { ...state, wordBank: state.wordBank.filter((entry) => entry.wordId !== wordId) };
}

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
    const known = getWordById(attempt.wordId);
    const grade = known?.grade ?? 1;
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
      const meaning = known?.meaning;
      wordBank = [
        ...state.wordBank,
        {
          wordId: attempt.wordId,
          spelling: attempt.spelling,
          ...(meaning ? { meaning } : {}),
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
