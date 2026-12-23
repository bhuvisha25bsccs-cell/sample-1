import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import StreakBadge from '../components/StreakBadge';
import WeeklySummaryCard from '../components/WeeklySummaryCard';
import type { AppState } from '../data/types';
import { formatShortDate } from '../utils/dates';
import { getProgressSummary } from '../utils/progress';
import { navigateTo } from '../utils/navigation';

interface ProgressPageProps {
  state: AppState;
}

const MODE_LABELS: Record<string, string> = {
  practice: 'Practice',
  review: 'Review',
  lightning: 'Lightning Round',
  contest: 'Spelling Bee',
};

export default function ProgressPage({ state }: ProgressPageProps) {
  const summary = getProgressSummary(state);
  const hasActivity = summary.wordsAttempted > 0;

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1>Progress</h1>
        <p className="page-header__intro">
          Everything here comes from your own practice in this browser. New learners start at zero —
          your history grows as you spell.
        </p>
      </header>

      <div className="grid" aria-label="Your progress numbers">
        <Card>
          <p className="card__eyebrow">Sessions completed</p>
          <p className="stat-value">{summary.sessionsCompleted}</p>
          <p className="stat-label">finished practice rounds</p>
        </Card>
        <Card>
          <p className="card__eyebrow">Words attempted</p>
          <p className="stat-value">{summary.wordsAttempted}</p>
          <p className="stat-label">answers submitted</p>
        </Card>
        <Card>
          <p className="card__eyebrow">Correct answers</p>
          <p className="stat-value">{summary.correctAnswers}</p>
          <p className="stat-label">spelled right</p>
        </Card>
        <Card>
          <p className="card__eyebrow">Accuracy</p>
          <p className="stat-value">{summary.accuracy}%</p>
          <p className="stat-label">of submitted answers</p>
        </Card>
      </div>

      <Card tone="soft">
        <div className="row progress-streak">
          <div>
            <p className="card__eyebrow">Current streak</p>
            <p className="stat-value">{summary.currentStreak}</p>
          </div>
          <StreakBadge days={summary.currentStreak} />
          <p className="field__hint">Best streak: {summary.bestStreak} days</p>
        </div>
      </Card>

      <WeeklySummaryCard state={state} />

      <Card>
        <h2>Recent activity</h2>
        {!hasActivity ? (
          <EmptyState
            icon="📝"
            title="No activity yet"
            action={<Button onClick={() => navigateTo('practice')}>Start Practice</Button>}
          >
            <p>Your recent answers will appear here once you try your first word.</p>
          </EmptyState>
        ) : (
          <ul className="activity-list">
            {summary.recentActivity.map((attempt, index) => (
              <li key={`${attempt.timestamp}-${index}`} className="activity-list__item">
                <span className={`badge ${attempt.correct ? 'badge--success' : 'badge--warning'}`}>
                  {attempt.correct ? 'Correct' : 'Try again'}
                </span>
                <div>
                  <strong>{attempt.spelling}</strong>
                  <p className="field__hint">
                    {MODE_LABELS[attempt.mode] ?? attempt.mode} · {formatShortDate(attempt.timestamp)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
