import { describe, expect, it } from 'vitest';
import { createContestConfig, getContestWords, validateContestForm, type ContestFormValues } from './contest';

const validForm: ContestFormValues = {
  title: 'Friday Class Spelling Bee',
  grade: 3,
  roundLength: '6',
  difficulty: 'medium',
};

describe('contest setup validation', () => {
  it('accepts a complete valid form', () => {
    expect(validateContestForm(validForm)).toEqual({});
    const config = createContestConfig(validForm, new Date(2026, 5, 1));
    expect(config).toEqual({
      title: 'Friday Class Spelling Bee',
      grade: 3,
      roundLength: 6,
      difficulty: 'medium',
      createdAt: new Date(2026, 5, 1).toISOString(),
    });
  });

  it('reports friendly errors for invalid fields', () => {
    const errors = validateContestForm({
      title: '  ',
      grade: null,
      roundLength: '99',
      difficulty: 'easy',
    });
    expect(errors.title).toBeTruthy();
    expect(errors.grade).toBeTruthy();
    expect(errors.roundLength).toBeTruthy();
    expect(createContestConfig({ title: '  ', grade: null, roundLength: '99', difficulty: 'easy' })).toBeNull();
  });

  it('rejects non-numeric or fractional round lengths', () => {
    expect(validateContestForm({ ...validForm, roundLength: 'six' }).roundLength).toBeTruthy();
    expect(validateContestForm({ ...validForm, roundLength: '4.5' }).roundLength).toBeTruthy();
    expect(validateContestForm({ ...validForm, roundLength: '2' }).roundLength).toBeTruthy();
  });

  it('selects the configured number of words for the contest grade', () => {
    const config = createContestConfig({ ...validForm, roundLength: '4' });
    if (!config) throw new Error('Expected valid config');
    const words = getContestWords(config);
    expect(words).toHaveLength(4);
    expect(words.every((word) => word.grade === 3 && word.difficulty === 'medium')).toBe(true);
  });
});
