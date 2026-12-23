import Button from '../components/Button';
import Card from '../components/Card';
import { getProgressSummary } from '../utils/progress';
import type { AppState } from '../data/types';

interface HomePageProps {
  state: AppState;
  onStartPractice: () => void;
}

export default function HomePage({ state, onStartPractice }: HomePageProps) {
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
          <Button onClick={onStartPractice}>Start Practice</Button>
        </div>
      </header>

      <div className="grid" aria-label="Your practice summary">
        <Card>
          <p className="card__eyebrow">Today</p>
          <p className="stat-value">
            {summary.daily.attempted} / {summary.daily.goal}
          </p>
          <p className="stat-label">words practised today</p>
          <p className="field__hint">
            {summary.daily.attempted === 0
              ? 'No practice yet today — your first word is waiting!'
              : `${summary.daily.correct} correct so far today.`}
          </p>
        </Card>

        <Card>
          <p className="card__eyebrow">Current streak</p>
          <p className="stat-value">{summary.currentStreak}</p>
          <p className="stat-label">
            {summary.currentStreak === 1 ? 'day in a row' : 'days in a row'}
          </p>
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
