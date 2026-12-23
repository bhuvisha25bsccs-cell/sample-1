import { WORDS } from '../data/words';
import type { Difficulty, Grade, Word } from '../data/types';

export type FallbackReason = 'no-grade' | 'no-matching-difficulty' | 'not-enough-words' | 'no-words';

export interface SelectionOptions {
  grade: Grade | null;
  difficulty: Difficulty;
  count: number;
  words?: readonly Word[];
  /** Recently shown word ids, oldest first, used to reduce repeats. */
  recentIds?: readonly string[];
  /** Injectable RNG for deterministic tests. */
  random?: () => number;
}

export interface SelectionResult {
  words: Word[];
  fallbackUsed: boolean;
  fallbackReason: FallbackReason | null;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects practice words for the learner's grade and difficulty.
 * Falls back gracefully to same grade, same difficulty, then any available word,
 * and prefers words that have not appeared recently in the session.
 */
export function selectPracticeWords({
  grade,
  difficulty,
  count,
  words = WORDS,
  recentIds = [],
  random = Math.random,
}: SelectionOptions): SelectionResult {
  if (count <= 0 || words.length === 0) {
    return { words: [], fallbackUsed: true, fallbackReason: 'no-words' };
  }

  const exact = grade === null
    ? []
    : words.filter((word) => word.grade === grade && word.difficulty === difficulty);
  const sameGrade = grade === null
    ? []
    : words.filter((word) => word.grade === grade && word.difficulty !== difficulty);
  const sameDifficulty = words.filter(
    (word) => word.difficulty === difficulty && word.grade !== grade,
  );
  const remaining = words.filter(
    (word) =>
      word.grade !== grade &&
      word.difficulty !== difficulty,
  );

  // Ordered pools: exact match first, then progressively broader fallbacks.
  const pools = [exact, sameGrade, sameDifficulty, remaining];
  const seen = new Set<string>();
  const orderedCandidates: Word[] = [];
  for (const pool of pools) {
    for (const word of shuffle(pool, random)) {
      if (!seen.has(word.id)) {
        seen.add(word.id);
        orderedCandidates.push(word);
      }
    }
  }

  const recent = new Set(recentIds);
  const fresh = orderedCandidates.filter((word) => !recent.has(word.id));
  // Least recently used first when we have to reuse words.
  const reuseOrder = (word: Word) => {
    const index = recentIds.indexOf(word.id);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const recycled = shuffle(
    orderedCandidates.filter((word) => recent.has(word.id)),
    random,
  ).sort((a, b) => reuseOrder(a) - reuseOrder(b));

  const selected = [...fresh, ...recycled].slice(0, count);
  const usedFallback = selected.some((word) => !exact.some((exactWord) => exactWord.id === word.id));
  let fallbackReason: FallbackReason | null = null;
  if (usedFallback) {
    if (grade === null) fallbackReason = 'no-grade';
    else if (exact.length === 0) fallbackReason = 'no-matching-difficulty';
    else fallbackReason = 'not-enough-words';
  }

  return { words: selected, fallbackUsed: usedFallback, fallbackReason };
}
