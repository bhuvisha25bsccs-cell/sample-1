export const GRADES = [1, 2, 3, 4, 5, 6] as const;
export type Grade = (typeof GRADES)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type PracticeMode = 'practice' | 'review' | 'lightning' | 'contest';

/** A single curated spelling word shown to the learner. */
export interface Word {
  id: string;
  spelling: string;
  meaning: string;
  example?: string;
  grade: Grade;
  difficulty: Difficulty;
}

/** One submitted answer, stored locally for progress and word-bank features. */
export interface Attempt {
  wordId: string;
  spelling: string;
  entered: string;
  correct: boolean;
  attemptNumber: number;
  timestamp: string;
  mode: PracticeMode;
}

/** A personal mistake saved for later review. */
export interface WordBankEntry {
  wordId: string;
  spelling: string;
  /** Optional for entries saved before meanings were stored. */
  meaning?: string;
  grade: Grade;
  missCount: number;
  reviewCount: number;
  lastMissedAt: string;
  mastered: boolean;
}

export interface Preferences {
  /** Optional until the learner or teacher chooses a grade. */
  grade: Grade | null;
  difficulty: Difficulty;
  soundEnabled: boolean;
  celebrationsEnabled: boolean;
}

export interface ContestConfig {
  title: string;
  grade: Grade;
  roundLength: number;
  difficulty: Difficulty;
  createdAt: string;
}

export interface ContestResult {
  title: string;
  score: number;
  total: number;
  completedAt: string;
}

/** Saved in-progress practice session so learners can continue later. */
export interface DraftSession {
  queueIds: string[];
  index: number;
  attemptsOnWord: number;
  correctCount: number;
  recentIds: string[];
}

export interface AppState {
  version: 1;
  preferences: Preferences;
  attempts: Attempt[];
  wordBank: WordBankEntry[];
  sessionsCompleted: number;
  draft: DraftSession | null;
  contests: {
    config: ContestConfig | null;
    results: ContestResult[];
  };
}
