import { getWordById } from '../data/words';
import type { Attempt, DraftSession, PracticeMode, Word } from '../data/types';
import { isBlankAnswer, isCorrectAnswer } from './answer';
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
  /** Consecutive correct answers in this session (not persisted locally). */
  currentCorrectRun: number;
  bestCorrectRun: number;
  attempts: Attempt[];
  recentIds: string[];
  feedback: SessionFeedback | null;
  completed: boolean;
  fallbackReason: FallbackReason | null;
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
    currentCorrectRun: 0,
    bestCorrectRun: 0,
    attempts: [],
    recentIds: [...recentIds],
    feedback: null,
    completed: queue.length === 0,
    fallbackReason,
  };
}

export function toDraft(session: PracticeSessionState): DraftSession | null {
  if (session.completed || session.queue.length === 0) return null;
  return {
    queueIds: session.queue.map((word) => word.id),
    index: session.index,
    attemptsOnWord: session.attemptsOnWord,
    correctCount: session.correctCount,
    recentIds: session.recentIds.slice(-20),
  };
}

export function fromDraft(
  draft: DraftSession | null,
  fallbackReason: FallbackReason | null = null,
): PracticeSessionState | null {
  if (!draft) return null;
  const queue = draft.queueIds.flatMap((id) => {
    const word = getWordById(id);
    return word ? [word] : [];
  });
  if (queue.length === 0) return null;
  return {
    queue,
    index: Math.min(draft.index, queue.length - 1),
    input: '',
    attemptsOnWord: draft.attemptsOnWord,
    correctCount: draft.correctCount,
    currentCorrectRun: 0,
    bestCorrectRun: 0,
    attempts: [],
    recentIds: draft.recentIds,
    feedback: null,
    completed: false,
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
  if (isBlankAnswer(trimmed)) {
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

  const correct = isCorrectAnswer(trimmed, word.spelling);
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

  const currentCorrectRun = correct ? session.currentCorrectRun + 1 : 0;
  const bestCorrectRun = Math.max(session.bestCorrectRun, currentCorrectRun);
  const milestone = [3, 5, 8].includes(currentCorrectRun)
    ? ` 🌟 ${currentCorrectRun} correct in a row!`
    : '';

  let feedback: SessionFeedback;
  if (correct) {
    feedback = {
      tone: 'success',
      message: `Great job! You spelled "${word.spelling}" correctly.${milestone}`,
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
      currentCorrectRun,
      bestCorrectRun,
      attempts,
      feedback,
    },
    attempt,
  };
}

/** Lets a stuck learner see the spelling and move on without counting it as correct. */
export function revealAndSkip(session: PracticeSessionState): PracticeSessionState {
  const word = currentWord(session);
  if (session.completed || !word) return session;
  return {
    ...session,
    input: '',
    currentCorrectRun: 0,
    feedback: {
      tone: 'retry',
      message: `This word is "${word.spelling}". No worries — you can try it again later.`,
      revealSpelling: word.spelling,
      canAdvance: true,
    },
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
