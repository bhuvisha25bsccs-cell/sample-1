import {
  DIFFICULTIES,
  GRADES,
  type AppState,
  type Difficulty,
  type DraftSession,
  type Grade,
} from '../data/types';

export const STORAGE_KEY = 'spellstreak.state.v1';

let memoryFallback: AppState | null = null;
let storageNotice: string | null = null;

export function getStorageNotice(): string | null {
  return storageNotice;
}

export function createDefaultState(): AppState {
  return {
    version: 1,
    preferences: {
      grade: null,
      difficulty: 'easy',
      soundEnabled: true,
      celebrationsEnabled: true,
    },
    attempts: [],
    wordBank: [],
    sessionsCompleted: 0,
    draft: null,
    contests: {
      config: null,
      results: [],
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asGrade(value: unknown): Grade | null {
  return typeof value === 'number' && (GRADES as readonly number[]).includes(value)
    ? (value as Grade)
    : null;
}

function asDifficulty(value: unknown, fallback: Difficulty = 'easy'): Difficulty {
  return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value)
    ? (value as Difficulty)
    : fallback;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asNonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function parseAttempts(value: unknown): AppState['attempts'] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    if (typeof item.wordId !== 'string' || typeof item.spelling !== 'string') return [];
    if (typeof item.timestamp !== 'string' || Number.isNaN(new Date(item.timestamp).getTime())) {
      return [];
    }
    const mode = ['practice', 'review', 'lightning', 'contest'].includes(asString(item.mode))
      ? (item.mode as AppState['attempts'][number]['mode'])
      : 'practice';
    return [
      {
        wordId: item.wordId,
        spelling: item.spelling,
        entered: asString(item.entered),
        correct: asBoolean(item.correct, false),
        attemptNumber: Math.max(1, asNonNegativeInt(item.attemptNumber, 1)),
        timestamp: item.timestamp,
        mode,
      },
    ];
  });
}

function parseWordBank(value: unknown): AppState['wordBank'] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    const grade = asGrade(item.grade);
    if (
      typeof item.wordId !== 'string' ||
      typeof item.spelling !== 'string' ||
      grade === null ||
      seen.has(item.wordId)
    ) {
      return [];
    }
    seen.add(item.wordId);
    return [
      {
        wordId: item.wordId,
        spelling: item.spelling,
        ...(typeof item.meaning === 'string' && item.meaning.trim()
          ? { meaning: item.meaning }
          : {}),
        grade,
        missCount: Math.max(1, asNonNegativeInt(item.missCount, 1)),
        reviewCount: asNonNegativeInt(item.reviewCount),
        lastMissedAt: asString(item.lastMissedAt),
        mastered: asBoolean(item.mastered, false),
      },
    ];
  });
}

function parseDraft(value: unknown): DraftSession | null {
  if (!isRecord(value) || !Array.isArray(value.queueIds)) return null;
  const queueIds = value.queueIds.filter((id): id is string => typeof id === 'string');
  if (queueIds.length === 0) return null;
  const recentIds = Array.isArray(value.recentIds)
    ? value.recentIds.filter((id): id is string => typeof id === 'string')
    : [];
  return {
    queueIds: queueIds.slice(0, 30),
    index: Math.min(Math.max(0, asNonNegativeInt(value.index)), queueIds.length - 1),
    attemptsOnWord: Math.min(3, asNonNegativeInt(value.attemptsOnWord)),
    correctCount: asNonNegativeInt(value.correctCount),
    recentIds: recentIds.slice(-20),
  };
}

function parseContests(value: unknown): AppState['contests'] {
  if (!isRecord(value)) return { config: null, results: [] };
  const config = isRecord(value.config)
    ? {
        title: asString(value.config.title, 'Classroom Spelling Bee'),
        grade: asGrade(value.config.grade) ?? 1,
        roundLength: Math.min(30, Math.max(3, asNonNegativeInt(value.config.roundLength, 8))),
        difficulty: asDifficulty(value.config.difficulty),
        createdAt: asString(value.config.createdAt),
      }
    : null;
  const results = Array.isArray(value.results)
    ? value.results.flatMap((item) =>
        isRecord(item) && typeof item.title === 'string'
          ? [
              {
                title: item.title,
                score: asNonNegativeInt(item.score),
                total: asNonNegativeInt(item.total),
                completedAt: asString(item.completedAt),
              },
            ]
          : [],
      )
    : [];
  return { config, results };
}

export function parseStoredState(raw: string | null | undefined): {
  state: AppState;
  recovered: boolean;
} {
  const defaults = createDefaultState();
  if (!raw) return { state: defaults, recovered: false };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1) {
      return { state: defaults, recovered: true };
    }
    const prefs = isRecord(parsed.preferences) ? parsed.preferences : {};
    return {
      state: {
        version: 1,
        preferences: {
          grade: asGrade(prefs.grade),
          difficulty: asDifficulty(prefs.difficulty),
          soundEnabled: asBoolean(prefs.soundEnabled, true),
          celebrationsEnabled: asBoolean(prefs.celebrationsEnabled, true),
        },
        attempts: parseAttempts(parsed.attempts),
        wordBank: parseWordBank(parsed.wordBank),
        sessionsCompleted: asNonNegativeInt(parsed.sessionsCompleted),
        draft: parseDraft(parsed.draft),
        contests: parseContests(parsed.contests),
      },
      recovered: false,
    };
  } catch {
    return { state: defaults, recovered: true };
  }
}

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    storageNotice = 'Browser storage is unavailable. Progress will last until you close this tab.';
    return null;
  }
}

export function loadState(): AppState {
  const storage = getStorage();
  if (!storage) return memoryFallback ?? createDefaultState();

  try {
    const raw = storage.getItem(STORAGE_KEY);
    const { state, recovered } = parseStoredState(raw);
    if (recovered) {
      storageNotice = 'Older or unreadable saved data was reset for a fresh start.';
    }
    memoryFallback = state;
    return state;
  } catch {
    storageNotice = 'We could not read saved data, so we started fresh.';
    return memoryFallback ?? createDefaultState();
  }
}

export function saveState(state: AppState): boolean {
  memoryFallback = state;
  const storage = getStorage();
  if (!storage) return false;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageNotice = null;
    return true;
  } catch {
    storageNotice = 'We could not save to this browser. Check available storage or private mode.';
    return false;
  }
}

export function clearState(): void {
  memoryFallback = null;
  storageNotice = null;
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    storageNotice = 'We could not clear saved data in this browser.';
  }
}
