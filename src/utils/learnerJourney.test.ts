import { describe, expect, it } from 'vitest';
import { createSessionState, advanceSession, submitAnswer } from './session';
import { recordAttempt } from './wordBank';
import { getProgressSummary } from './progress';
import { createDefaultState } from './storage';
import { WORDS } from '../data/words';
import { selectPracticeWords } from './wordSelection';

const today = new Date(2026, 5, 10, 10, 0, 0);

describe('deterministic learner journey', () => {
  it('updates streak, progress and Word Bank from a session', () => {
    let state = createDefaultState();
    const picked = selectPracticeWords({
      grade: 2,
      difficulty: 'easy',
      count: 3,
      random: () => 0.2,
    });
    expect(picked.words).toHaveLength(3);
    expect(picked.words.every((word) => word.grade === 2 && word.difficulty === 'easy')).toBe(true);

    let session = createSessionState(picked.words);
    for (const [index, word] of picked.words.entries()) {
      const answer = index === 0 ? 'wrong' : ` ${word.spelling.toUpperCase()} `;
      const result = submitAnswer(session, answer, 'practice', today);
      state = recordAttempt(state, result.attempt!);
      session = advanceSession(result.session);
    }

    expect(session.completed).toBe(true);
    state = { ...state, sessionsCompleted: state.sessionsCompleted + 1, draft: null };

    const summary = getProgressSummary(state, today);
    expect(summary.sessionsCompleted).toBe(1);
    expect(summary.wordsAttempted).toBe(3);
    expect(summary.correctAnswers).toBe(2);
    expect(summary.accuracy).toBe(67);
    expect(summary.currentStreak).toBe(1);
    expect(summary.wordsLearned).toBe(2);
    expect(summary.daily.attempted).toBe(3);
    expect(state.wordBank).toHaveLength(1);
    expect(state.wordBank[0].spelling).toBe(picked.words[0].spelling);
    expect(state.wordBank[0].missCount).toBe(1);
  });

  it('does not reveal the spelling in feedback before submission', () => {
    const word = WORDS[0];
    const session = createSessionState([word]);
    expect(session.feedback).toBeNull();
    expect(session.attempts).toEqual([]);
  });
});
