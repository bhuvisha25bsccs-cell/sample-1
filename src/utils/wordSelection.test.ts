import { describe, expect, it } from 'vitest';
import type { Word } from '../data/types';
import { selectPracticeWords } from './wordSelection';

const sampleWords: Word[] = [
  { id: '1-a', spelling: 'cat', meaning: 'a pet', grade: 1, difficulty: 'easy' },
  { id: '1-b', spelling: 'dog', meaning: 'a pet', grade: 1, difficulty: 'easy' },
  { id: '1-c', spelling: 'sun', meaning: 'a star', grade: 1, difficulty: 'medium' },
  { id: '2-a', spelling: 'fish', meaning: 'swims', grade: 2, difficulty: 'easy' },
  { id: '2-b', spelling: 'star', meaning: 'twinkles', grade: 2, difficulty: 'hard' },
];

const stableRandom = () => 0.1;

describe('selectPracticeWords', () => {
  it('filters by grade and difficulty when enough words match', () => {
    const result = selectPracticeWords({
      grade: 1,
      difficulty: 'easy',
      count: 2,
      words: sampleWords,
      random: stableRandom,
    });
    expect(result.words.map((word) => word.id).sort()).toEqual(['1-a', '1-b']);
    expect(result.fallbackUsed).toBe(false);
    expect(result.fallbackReason).toBeNull();
  });

  it('falls back to other difficulties in the same grade first', () => {
    const result = selectPracticeWords({
      grade: 1,
      difficulty: 'hard',
      count: 2,
      words: sampleWords,
      random: stableRandom,
    });
    expect(result.words).toHaveLength(2);
    expect(result.words.every((word) => word.grade === 1)).toBe(true);
    expect(result.fallbackUsed).toBe(true);
    expect(result.fallbackReason).toBe('no-matching-difficulty');
  });

  it('supplements with other grades when the grade has too few words', () => {
    const result = selectPracticeWords({
      grade: 1,
      difficulty: 'medium',
      count: 4,
      words: sampleWords,
      random: stableRandom,
    });
    expect(result.words).toHaveLength(4);
    expect(result.words[0].id).toBe('1-c');
    expect(result.fallbackUsed).toBe(true);
    expect(result.fallbackReason).toBe('not-enough-words');
  });

  it('uses difficulty-only selection when no grade has been chosen', () => {
    const result = selectPracticeWords({
      grade: null,
      difficulty: 'easy',
      count: 2,
      words: sampleWords,
      random: stableRandom,
    });
    expect(result.words.every((word) => word.difficulty === 'easy')).toBe(true);
    expect(result.fallbackReason).toBe('no-grade');
  });

  it('prefers words not shown recently', () => {
    const result = selectPracticeWords({
      grade: 1,
      difficulty: 'easy',
      count: 2,
      words: sampleWords,
      recentIds: ['1-a'],
      random: stableRandom,
    });
    expect(result.words.map((word) => word.id).sort()).toEqual(['1-b', '1-c']);
  });

  it('reuses recent words only when fresh options run out, starting with least recent', () => {
    const result = selectPracticeWords({
      grade: 1,
      difficulty: 'easy',
      count: 5,
      words: sampleWords,
      recentIds: ['1-a', '1-b'],
      random: stableRandom,
    });
    expect(result.words).toHaveLength(5);
    expect(result.words.slice(0, 3).map((word) => word.id).sort()).toEqual(['1-c', '2-a', '2-b']);
    expect(result.words.slice(3).map((word) => word.id)).toEqual(['1-a', '1-b']);
  });

  it('returns an empty selection safely when no words exist', () => {
    const result = selectPracticeWords({
      grade: 1,
      difficulty: 'easy',
      count: 5,
      words: [],
    });
    expect(result.words).toEqual([]);
    expect(result.fallbackReason).toBe('no-words');
  });
});
