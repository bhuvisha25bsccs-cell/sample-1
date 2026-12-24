import { describe, expect, it } from 'vitest';
import type { Attempt } from '../data/types';
import {
  calculateStreak,
  getDailySummary,
  getProgressSummary,
  getWeeklySummary,
  getWordsLearned,
} from './progress';
import { createDefaultState } from './storage';

function attempt(date: Date, spelling: string, correct = true): Attempt {
  return {
    wordId: `1-${spelling}`,
    spelling,
    entered: spelling,
    correct,
    attemptNumber: 1,
    timestamp: date.toISOString(),
    mode: 'practice',
  };
}

describe('progress calculations', () => {
  const wednesday = new Date(2026, 5, 10, 10, 0, 0);

  it('starts at zero streak and zero daily activity for a new learner', () => {
    expect(calculateStreak([], wednesday)).toEqual({ current: 0, best: 0 });
    expect(getDailySummary([], wednesday)).toMatchObject({ attempted: 0, correct: 0, remaining: 10 });
    expect(getWordsLearned([])).toBe(0);
    expect(getProgressSummary(createDefaultState(), wednesday)).toMatchObject({
      sessionsCompleted: 0,
      wordsAttempted: 0,
      correctAnswers: 0,
      accuracy: 0,
      currentStreak: 0,
      bestStreak: 0,
      recentActivity: [],
    });
  });

  it('counts consecutive practice days for the current streak', () => {
    const attempts = [
      attempt(new Date(2026, 5, 8, 10, 0, 0), 'cat'),
      attempt(new Date(2026, 5, 9, 10, 0, 0), 'dog'),
      attempt(new Date(2026, 5, 10, 10, 0, 0), 'sun'),
    ];
    expect(calculateStreak(attempts, wednesday)).toEqual({ current: 3, best: 3 });
    // Yesterday's activity still keeps the streak alive until the day after tomorrow.
    expect(calculateStreak(attempts.slice(0, 2), wednesday)).toEqual({ current: 2, best: 2 });
    // A gap breaks the current streak but best is remembered.
    expect(calculateStreak([attempts[0], attempts[2]], wednesday)).toEqual({ current: 1, best: 1 });
  });

  it('groups weekly activity by the Monday-Sunday week and marks inactive days', () => {
    // 2026-06-08 is Monday, 2026-06-14 is Sunday.
    const attempts = [
      attempt(new Date(2026, 5, 8, 9, 0, 0), 'cat'),
      attempt(new Date(2026, 5, 8, 9, 5, 0), 'cat', false),
      attempt(new Date(2026, 5, 14, 9, 0, 0), 'dog'),
      // Previous Sunday must not be counted in this week.
      attempt(new Date(2026, 5, 7, 9, 0, 0), 'sun'),
    ];
    const weekly = getWeeklySummary(attempts, wednesday);
    expect(weekly.days.map((day) => day.shortLabel)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(weekly.days[0].attempted).toBe(2);
    expect(weekly.days[0].correct).toBe(1);
    expect(weekly.days[0].words).toEqual(['cat']);
    expect(weekly.days[1].attempted).toBe(0);
    expect(weekly.days[6].attempted).toBe(1);
    expect(weekly.wordsPractised).toBe(2);
    expect(weekly.attempted).toBe(3);
  });

  it('handles the Sunday-to-Monday week boundary', () => {
    const sunday = new Date(2026, 5, 14, 15, 0, 0);
    const monday = new Date(2026, 5, 15, 9, 0, 0);
    const attempts = [
      attempt(sunday, 'cat'),
      attempt(monday, 'dog'),
    ];
    expect(getWeeklySummary(attempts, sunday).days[6].attempted).toBe(1);
    expect(getWeeklySummary(attempts, monday).days[0].attempted).toBe(1);
    expect(getWeeklySummary(attempts, monday).wordsPractised).toBe(1);
  });
});
