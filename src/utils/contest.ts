import type { ContestConfig, Difficulty, Grade, Word } from '../data/types';
import { selectPracticeWords } from './wordSelection';

export interface ContestFormValues {
  title: string;
  grade: Grade | null;
  roundLength: string;
  difficulty: Difficulty;
}

export type ContestFieldErrors = Partial<Record<keyof ContestFormValues, string>>;

export const CONTEST_MIN_ROUND = 3;
export const CONTEST_MAX_ROUND = 20;

export function validateContestForm(values: ContestFormValues): ContestFieldErrors {
  const errors: ContestFieldErrors = {};
  const title = values.title.trim();
  if (!title) errors.title = 'Please give your spelling bee a title.';
  else if (title.length < 3) errors.title = 'Use at least 3 characters for the title.';
  else if (title.length > 60) errors.title = 'Keep the title to 60 characters or fewer.';

  if (values.grade === null) errors.grade = 'Please choose a grade.';

  const length = Number(values.roundLength);
  if (!values.roundLength.trim() || !Number.isInteger(length)) {
    errors.roundLength = 'Enter a whole number of words.';
  } else if (length < CONTEST_MIN_ROUND || length > CONTEST_MAX_ROUND) {
    errors.roundLength = `Choose between ${CONTEST_MIN_ROUND} and ${CONTEST_MAX_ROUND} words.`;
  }

  return errors;
}

export function createContestConfig(
  values: ContestFormValues,
  now: Date = new Date(),
): ContestConfig | null {
  const errors = validateContestForm(values);
  if (Object.keys(errors).length > 0 || values.grade === null) return null;
  return {
    title: values.title.trim(),
    grade: values.grade,
    roundLength: Number(values.roundLength),
    difficulty: values.difficulty,
    createdAt: now.toISOString(),
  };
}

export function getContestWords(config: ContestConfig, words?: readonly Word[]): Word[] {
  return selectPracticeWords({
    grade: config.grade,
    difficulty: config.difficulty,
    count: config.roundLength,
    words,
  }).words;
}
