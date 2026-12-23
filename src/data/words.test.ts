import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, GRADES } from './types';
import { validateWords, WORDS } from './words';

describe('bundled spelling words', () => {
  it('passes runtime validation', () => {
    const result = validateWords(WORDS);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('has age-appropriate words for every grade and difficulty', () => {
    for (const grade of GRADES) {
      for (const difficulty of DIFFICULTIES) {
        const matches = WORDS.filter(
          (word) => word.grade === grade && word.difficulty === difficulty,
        );
        expect(matches.length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('rejects duplicate ids and invalid spellings', () => {
    const invalid = validateWords([
      { id: '1-cat', spelling: 'cat', meaning: 'a pet', grade: 1, difficulty: 'easy' },
      {
        id: '1-cat',
        spelling: 'CAT 2',
        meaning: '',
        grade: 9 as never,
        difficulty: 'tricky' as never,
      },
    ]);
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(2);
  });
});
