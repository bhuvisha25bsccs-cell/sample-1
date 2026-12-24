import { useCallback, useEffect, useRef, useState } from 'react';
import type { Attempt, PracticeMode, Word } from '../data/types';
import type { FallbackReason } from '../utils/wordSelection';
import {
  advanceSession,
  createSessionState,
  revealAndSkip,
  submitAnswer,
  toDraft,
  type PracticeSessionState,
} from '../utils/session';

export type SessionStatus = 'loading' | 'active' | 'empty' | 'completed';

interface UsePracticeSessionOptions {
  words: readonly Word[];
  recentIds?: readonly string[];
  fallbackReason?: FallbackReason | null;
  mode?: PracticeMode;
  onAttempt?: (attempt: Attempt) => void;
  onSessionComplete?: (session: PracticeSessionState) => void;
  onDraftChange?: (draft: ReturnType<typeof toDraft>) => void;
  initialSession?: PracticeSessionState | null;
  now?: () => Date;
}

export interface UsePracticeSessionResult {
  status: SessionStatus;
  session: PracticeSessionState;
  setInput: (value: string) => void;
  submit: () => void;
  reveal: () => void;
  next: () => void;
  restart: (words?: readonly Word[], recentIds?: readonly string[]) => void;
}

export function usePracticeSession({
  words,
  recentIds = [],
  fallbackReason = null,
  mode = 'practice',
  onAttempt,
  onSessionComplete,
  onDraftChange,
  initialSession = null,
  now = () => new Date(),
}: UsePracticeSessionOptions): UsePracticeSessionResult {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [session, setSession] = useState<PracticeSessionState>(() =>
    createSessionState([], [], fallbackReason),
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prepare = useCallback(
    (nextWords: readonly Word[], nextRecentIds: readonly string[], resume = false) => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      setStatus('loading');
      setSession(createSessionState([], [], fallbackReason));
      // Defer selection one tick so the loading state is rendered honestly.
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const prepared =
          resume && initialSession
            ? initialSession
            : createSessionState(nextWords, nextRecentIds, fallbackReason);
        setSession(prepared);
        setStatus(prepared.queue.length === 0 ? 'empty' : 'active');
      }, 0);
    },
    [fallbackReason, initialSession],
  );

  useEffect(() => {
    prepare(words, recentIds, true);
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
    // Selection depends only on the initial word set for this session.
  }, []);

  const setInput = useCallback((value: string) => {
    setSession((previous) => ({ ...previous, input: value, feedback: null }));
  }, []);

  const submit = useCallback(() => {
    if (status !== 'active') return;
    const result = submitAnswer(session, session.input, mode, now());
    setSession(result.session);
    if (result.attempt) onAttempt?.(result.attempt);
    onDraftChange?.(toDraft(result.session));
  }, [session, status, mode, now, onAttempt, onDraftChange]);

  const reveal = useCallback(() => {
    if (status !== 'active' || session.completed || session.feedback?.canAdvance) return;
    const revealed = revealAndSkip(session);
    setSession(revealed);
    onDraftChange?.(toDraft(revealed));
  }, [session, status, onDraftChange]);

  const next = useCallback(() => {
    // Only advance once per resolved word, so repeated clicks cannot skip extra questions.
    if (status !== 'active' || session.completed || !session.feedback?.canAdvance) return;
    const advanced = advanceSession(session);
    setSession(advanced);
    onDraftChange?.(toDraft(advanced));
    if (advanced.completed) {
      setStatus('completed');
      onSessionComplete?.(advanced);
    }
  }, [session, status, onSessionComplete, onDraftChange]);

  const restart = useCallback(
    (nextWords?: readonly Word[], nextRecentIds?: readonly string[]) => {
      prepare(nextWords ?? words, nextRecentIds ?? recentIds, false);
    },
    [prepare, words, recentIds],
  );

  return { status, session, setInput, submit, reveal, next, restart };
}
