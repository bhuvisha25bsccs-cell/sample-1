import { describe, expect, it } from 'vitest';
import type { Word } from '../data/types';
import { advanceSession, createSessionState, currentWord, revealAndSkip, submitAnswer } from './session';

const words: Word[] = [
  { id: '1-cat', spelling: 'cat', meaning: 'a small furry pet', grade: 1, difficulty: 'easy' },
  { id: '1-dog', spelling: 'dog', meaning: 'a friendly pet', grade: 1, difficulty: 'easy' },
];

const now = new Date(2026, 3, 10, 9, 0, 0);

describe('practice session progression', () => {
  it('blocks empty submissions without recording an attempt', () => {
    const start = createSessionState(words);
    const { session, attempt } = submitAnswer(start, '   ', 'practice', now);
    expect(attempt).toBeNull();
    expect(session.attempts).toHaveLength(0);
    expect(session.feedback?.tone).toBe('error');
    expect(session.feedback?.canAdvance).toBe(false);
  });

  it('keeps the spelling hidden until submission, then gives friendly correct feedback', () => {
    const start = createSessionState(words);
    expect(start.feedback).toBeNull();

    const wrong = submitAnswer(start, 'catt', 'practice', now);
    expect(wrong.attempt?.correct).toBe(false);
    expect(wrong.session.feedback?.tone).toBe('retry');
    expect(wrong.session.feedback?.canAdvance).toBe(false);
    expect(wrong.session.feedback?.message).not.toContain('"cat"');

    const correct = submitAnswer(wrong.session, '  Cat ', 'practice', now);
    expect(correct.attempt?.correct).toBe(true);
    expect(correct.attempt?.attemptNumber).toBe(2);
    expect(correct.session.correctCount).toBe(1);
    expect(correct.session.feedback?.tone).toBe('success');
    expect(correct.session.feedback?.revealSpelling).toBe('cat');
  });

  it('reveals the answer after three incorrect attempts so the learner can move on', () => {
    let session = createSessionState([words[0]]);
    session = submitAnswer(session, 'ct', 'practice', now).session;
    expect(session.feedback?.revealSpelling).toBeUndefined();
    session = submitAnswer(session, 'cta', 'practice', now).session;
    expect(session.feedback?.revealSpelling).toBeUndefined();
    const final = submitAnswer(session, 'at', 'practice', now);
    expect(final.session.feedback?.canAdvance).toBe(true);
    expect(final.session.feedback?.revealSpelling).toBe('cat');
    expect(final.session.attempts).toHaveLength(3);
  });

  it('offers a reveal/skip action that shows the spelling without counting a correct answer', () => {
    let session = createSessionState(words);
    session = submitAnswer(session, 'catt', 'practice', now).session;
    expect(session.feedback?.canAdvance).toBe(false);

    const revealed = revealAndSkip(session);
    expect(revealed.feedback?.canAdvance).toBe(true);
    expect(revealed.feedback?.revealSpelling).toBe('cat');
    expect(revealed.correctCount).toBe(0);
    expect(revealed.attempts).toHaveLength(1);
    expect(advanceSession(revealed).index).toBe(1);
  });

  it('tracks consecutive correct answers and celebrates milestones without shaming mistakes', () => {
    let session = createSessionState(words);
    const day = new Date(2026, 3, 10, 9, 0, 0);
    session = submitAnswer(session, 'cat', 'practice', day).session;
    expect(session.currentCorrectRun).toBe(1);
    expect(session.feedback?.message).not.toContain('in a row');

    session = advanceSession(session);
    session = submitAnswer(session, 'wrong', 'practice', day).session;
    expect(session.currentCorrectRun).toBe(0);
    expect(session.bestCorrectRun).toBe(1);
    expect(session.feedback?.message).not.toContain('wrong');

    session = submitAnswer(session, 'dog', 'practice', day).session;
    expect(session.currentCorrectRun).toBe(1);

    const revealed = revealAndSkip(session);
    expect(revealed.currentCorrectRun).toBe(0);
    expect(revealed.bestCorrectRun).toBe(1);
  });

  it('adds a positive milestone message at three correct in a row', () => {
    let session = createSessionState([
      ...words,
      { id: '1-sun', spelling: 'sun', meaning: 'a star', grade: 1, difficulty: 'easy' },
    ]);
    let lastFeedback: string | undefined;
    for (const answer of ['cat', 'dog', 'sun']) {
      const submitted = submitAnswer(session, answer, 'practice', now);
      session = submitted.session;
      lastFeedback = submitted.session.feedback?.message;
      session = advanceSession(session);
    }
    expect(session.currentCorrectRun).toBe(3);
    expect(session.bestCorrectRun).toBe(3);
    expect(lastFeedback).toContain('3 correct in a row');
  });

  it('advances through the queue and marks the session completed', () => {
    let session = createSessionState(words);
    session = submitAnswer(session, 'cat', 'practice', now).session;
    session = advanceSession(session);
    expect(currentWord(session)?.spelling).toBe('dog');
    expect(session.recentIds).toContain('1-cat');

    session = submitAnswer(session, 'dog', 'practice', now).session;
    session = advanceSession(session);
    expect(session.completed).toBe(true);
    expect(session.correctCount).toBe(2);
    expect(session.attempts).toHaveLength(2);
  });
});
