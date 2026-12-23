import Button from '../components/Button';
import Card from '../components/Card';
import { gradeLabel } from '../components/GradePicker';
import StreakBadge from '../components/StreakBadge';
import { getProgressSummary } from '../utils/progress';
import type { AppState } from '../data/types';

interface HomePageProps {
  state: AppState;
  onStartPractice: () => void;
  onOpenSettings: () => void;
  onLightning: () => void;
  onReview: () => void;
  onContestSetup: () => void;
}

export default function HomePage({
  state,
  onStartPractice,
  onOpenSettings,
  onLightning,
  onReview,
  onContestSetup,
}: HomePageProps) {
  const mistakesToReview = state.wordBank.filter((entry) => !entry.mastered).length;
  const summary = getProgressSummary(state);

  return (
    <div className="page-stack">
      <header className="page-header">
        <p className="card__eyebrow">Welcome to SpellStreak</p>
        <h1>Ready to spell something new?</h1>
        <p className="page-header__intro">
          Listen to a word, type what you hear, and collect a little streak each day. Missed words
          go into your Word Bank so you can practise them again.
        </p>
        <div className="row">
          <Button onClick={onStartPractice}>
            {state.draft ? 'Continue Practice' : 'Start Practice'}
          </Button>
          <Button variant="outline" onClick={onLightning}>
            <span aria-hidden="true">⚡</span> Lightning Round
          </Button>
          <Button variant="outline" onClick={onReview} disabled={mistakesToReview === 0}>
            Review Mistakes{mistakesToReview > 0 ? ` (${mistakesToReview})` : ''}
          </Button>
          <Button variant="ghost" onClick={onContestSetup}>
            Set up a Spelling Bee
          </Button>
        </div>
        {state.draft && (
          <p className="field__hint">
            You have a practice session in progress — we will pick up at word {state.draft.index + 1}.
          </p>
        )}
      </header>

      <Card tone="warm" className="grade-banner">
        <div className="row grade-banner__row">
          <div>
            <p className="card__eyebrow">Your grade</p>
            <p className="grade-banner__value">{gradeLabel(state.preferences.grade)}</p>
          </div>
          <Button variant="outline" small onClick={onOpenSettings}>
            {state.preferences.grade === null ? 'Choose grade' : 'Change grade'}
          </Button>
        </div>
      </Card>

      <div className="grid" aria-label="Your practice summary">
        <Card>
          <p className="card__eyebrow">Today</p>
          <p className="stat-value">
            {summary.daily.attempted} / {summary.daily.goal}
          </p>
          <p className="stat-label">words practised today</p>
          <progress
            className="progress-bar"
            value={summary.daily.attempted}
            max={summary.daily.goal}
            aria-label={`Daily goal: ${summary.daily.attempted} of ${summary.daily.goal} words practised`}
          />
          <p className="field__hint">
            {summary.daily.complete
              ? `Daily goal reached! ${summary.daily.correct} correct today.`
              : summary.daily.attempted === 0
                ? 'No practice yet today — your first word is waiting!'
                : `${summary.daily.correct} correct so far today. ${summary.daily.remaining} to go for your daily goal.`}
          </p>
        </Card>

        <Card>
          <p className="card__eyebrow">Current streak</p>
          <p className="stat-value">{summary.currentStreak}</p>
          <StreakBadge days={summary.currentStreak} celebrate={summary.daily.complete && state.preferences.celebrationsEnabled} />
          <p className="field__hint">
            {summary.currentStreak === 0
              ? 'Practise today to begin your streak.'
              : 'Keep going — one word a day builds a streak!'}
          </p>
        </Card>

        <Card>
          <p className="card__eyebrow">Words learned</p>
          <p className="stat-value">{summary.wordsLearned}</p>
          <p className="stat-label">spelled correctly</p>
          <p className="field__hint">
            {summary.wordsLearned === 0
              ? 'Your learned words will appear here as you spell them.'
              : 'Great work! Practise regularly to grow this count.'}
          </p>
        </Card>
      </div>

      <Card tone="soft">
        <h2>How SpellStreak works</h2>
        <ol className="how-list">
          <li>Press <strong>Play Word</strong> to hear a word spoken aloud.</li>
          <li>Type the spelling and choose <strong>Submit</strong>.</li>
          <li>See friendly feedback right away, and revisit any tricky words in your Word Bank.</li>
        </ol>
      </Card>
    </div>
  );
}
