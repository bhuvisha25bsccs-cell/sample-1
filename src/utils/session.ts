import type { Attempt, PracticeMode, Word } from '../data/types';
import type { FallbackReason } from './wordSelection';

export const MAX_ATTEMPTS_PER_WORD = 3;

export interface SessionFeedback {
  tone: 'success' | 'retry' | 'error';
  message: string;
  revealSpelling?: string;
  canAdvance: boolean;
}

export interface PracticeSessionState {
  queue: Word[];
  index: number;
  input: string;
  attemptsOnWord: number;
  correctCount: number;
  attempts: Attempt[];
  recentIds: string[];
  feedback: SessionFeedback | null;
  completed: boolean;
  fallbackReason: FallbackReason | null;
}

/** Documented answer rule: trim surrounding spaces, compare case-insensitively, keep internal spacing. */
export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase();
}

export function createSessionState(
  queue: readonly Word[],
  recentIds: readonly string[] = [],
  fallbackReason: FallbackReason | null = null,
): PracticeSessionState {
  return {
    queue: [...queue],
    index: 0,
    input: '',
    attemptsOnWord: 0,
    correctCount: 0,
    attempts: [],
    recentIds: [...recentIds],
    feedback: null,
    completed: queue.length === 0,
    fallbackReason,
  };
}

export function currentWord(session: PracticeSessionState): Word | null {
  return session.queue[session.index] ?? null;
}

export interface SubmitResult {
  session: PracticeSessionState;
  attempt: Attempt | null;
}

export function submitAnswer(
  session: PracticeSessionState,
  rawAnswer: string,
  mode: PracticeMode = 'practice',
  now: Date = new Date(),
): SubmitResult {
  const word = currentWord(session);
  if (session.completed || !word) return { session, attempt: null };

  const trimmed = rawAnswer.trim();
  if (trimmed === '') {
    return {
      session: {
        ...session,
        feedback: {
          tone: 'error',
          message: 'Please type your spelling before submitting.',
          canAdvance: false,
        },
      },
      attempt: null,
    };
  }

  const correct = normalizeAnswer(trimmed) === normalizeAnswer(word.spelling);
  const attemptNumber = session.attemptsOnWord + 1;
  const attempt: Attempt = {
    wordId: word.id,
    spelling: word.spelling,
    entered: trimmed,
    correct,
    attemptNumber,
    timestamp: now.toISOString(),
    mode,
  };
  const attempts = [...session.attempts, attempt];

  let feedback: SessionFeedback;
  if (correct) {
    feedback = {
      tone: 'success',
      message: `Great job! You spelled "${word.spelling}" correctly.`,
      revealSpelling: word.spelling,
      canAdvance: true,
    };
  } else if (attemptNumber >= MAX_ATTEMPTS_PER_WORD) {
    feedback = {
      tone: 'retry',
      message: `This one is tricky! The spelling is "${word.spelling}". You can try it again later.`,
      revealSpelling: word.spelling,
      canAdvance: true,
    };
  } else {
    feedback = {
      tone: 'retry',
      message: `Not quite — take a breath and try again! Hint: ${word.meaning}`,
      canAdvance: false,
    };
  }

  return {
    session: {
      ...session,
      input: '',
      attemptsOnWord: attemptNumber,
      correctCount: session.correctCount + (correct ? 1 : 0),
      attempts,
      feedback,
    },
    attempt,
  };
}

export function advanceSession(session: PracticeSessionState): PracticeSessionState {
  const word = currentWord(session);
  const recentIds = word ? [...session.recentIds, word.id].slice(-20) : session.recentIds;
  const nextIndex = session.index + 1;
  const completed = nextIndex >= session.queue.length;
  return {
    ...session,
    index: nextIndex,
    input: '',
    attemptsOnWord: 0,
    feedback: null,
    recentIds,
    completed,
  };
}
