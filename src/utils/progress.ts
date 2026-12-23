import type { AppState, Attempt } from '../data/types';
import { dayDifference, getWeekDays, parseDateKey, toDateKey } from './dates';

export interface StreakSummary {
  current: number;
  best: number;
}

export interface DailySummary {
  attempted: number;
  correct: number;
  goal: number;
  remaining: number;
  complete: boolean;
}

export interface WeeklyDaySummary {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  isToday: boolean;
  attempted: number;
  correct: number;
  words: string[];
}

export interface WeeklySummary {
  days: WeeklyDaySummary[];
  wordsPractised: number;
  attempted: number;
  correct: number;
}

export interface ProgressSummary {
  sessionsCompleted: number;
  wordsAttempted: number;
  correctAnswers: number;
  accuracy: number;
  currentStreak: number;
  bestStreak: number;
  wordsLearned: number;
  daily: DailySummary;
  weekly: WeeklySummary;
  recentActivity: Attempt[];
}

export const DAILY_GOAL = 10;

function attemptDateKey(attempt: Attempt): string | null {
  const date = new Date(attempt.timestamp);
  return Number.isNaN(date.getTime()) ? null : toDateKey(date);
}

/** Consecutive active days, counting today or yesterday as the start of the current streak. */
export function calculateStreak(attempts: Attempt[], now: Date = new Date()): StreakSummary {
  const activeDays = new Set<string>();
  for (const attempt of attempts) {
    const key = attemptDateKey(attempt);
    if (key) activeDays.add(key);
  }

  const todayKey = toDateKey(now);
  let cursor: string | null = null;
  if (activeDays.has(todayKey)) {
    cursor = todayKey;
  } else {
    const yesterdayKey = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    if (activeDays.has(yesterdayKey)) cursor = yesterdayKey;
  }

  let current = 0;
  while (cursor && activeDays.has(cursor)) {
    current += 1;
    const parsed = parseDateKey(cursor);
    if (!parsed) break;
    cursor = toDateKey(new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() - 1));
  }

  let best = 0;
  const sortedDays = [...activeDays].sort();
  let run = 0;
  let previous: string | null = null;
  for (const day of sortedDays) {
    const diff = previous ? dayDifference(previous, day) : null;
    run = diff === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }

  return { current, best: Math.max(best, current) };
}

export function getDailySummary(
  attempts: Attempt[],
  now: Date = new Date(),
  goal: number = DAILY_GOAL,
): DailySummary {
  const todayKey = toDateKey(now);
  const todays = attempts.filter((attempt) => attemptDateKey(attempt) === todayKey);
  const correct = todays.filter((attempt) => attempt.correct).length;
  return {
    attempted: todays.length,
    correct,
    goal,
    remaining: Math.max(0, goal - todays.length),
    complete: todays.length >= goal,
  };
}

/** Distinct correctly spelled words across all stored attempts. */
export function getWordsLearned(attempts: Attempt[]): number {
  const learned = new Set<string>();
  for (const attempt of attempts) {
    if (attempt.correct) learned.add(attempt.spelling.trim().toLowerCase());
  }
  return learned.size;
}

export function getWeeklySummary(attempts: Attempt[], now: Date = new Date()): WeeklySummary {
  const days = getWeekDays(now).map((day) => ({
    ...day,
    attempted: 0,
    correct: 0,
    words: [] as string[],
  }));
  const byKey = new Map(days.map((day) => [day.dateKey, day]));
  const uniqueWords = new Set<string>();

  for (const attempt of attempts) {
    const key = attemptDateKey(attempt);
    const day = key ? byKey.get(key) : undefined;
    if (!day) continue;
    day.attempted += 1;
    if (attempt.correct) day.correct += 1;
    const spelling = attempt.spelling.trim().toLowerCase();
    if (!day.words.includes(spelling)) day.words.push(spelling);
    uniqueWords.add(spelling);
  }

  return {
    days,
    wordsPractised: uniqueWords.size,
    attempted: days.reduce((sum, day) => sum + day.attempted, 0),
    correct: days.reduce((sum, day) => sum + day.correct, 0),
  };
}

export function getProgressSummary(state: AppState, now: Date = new Date()): ProgressSummary {
  const streak = calculateStreak(state.attempts, now);
  const wordsAttempted = state.attempts.length;
  const correctAnswers = state.attempts.filter((attempt) => attempt.correct).length;
  return {
    sessionsCompleted: state.sessionsCompleted,
    wordsAttempted,
    correctAnswers,
    accuracy: wordsAttempted === 0 ? 0 : Math.round((correctAnswers / wordsAttempted) * 100),
    currentStreak: streak.current,
    bestStreak: streak.best,
    wordsLearned: getWordsLearned(state.attempts),
    daily: getDailySummary(state.attempts, now),
    weekly: getWeeklySummary(state.attempts, now),
    recentActivity: [...state.attempts].reverse().slice(0, 8),
  };
}
