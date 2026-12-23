import Card from './Card';
import { getWeeklySummary } from '../utils/progress';
import type { AppState } from '../data/types';

interface WeeklySummaryCardProps {
  state: AppState;
  now?: Date;
}

export default function WeeklySummaryCard({ state, now = new Date() }: WeeklySummaryCardProps) {
  const weekly = getWeeklySummary(state.attempts, now);

  return (
    <Card>
      <h2>This week</h2>
      <p className="field__hint">
        {weekly.wordsPractised === 0
          ? 'No words practised this week yet.'
          : `${weekly.wordsPractised} ${weekly.wordsPractised === 1 ? 'word' : 'words'} practised · ${weekly.correct} correct answers`}
      </p>

      <ul className="weekly-list" aria-label="Daily activity this week">
        {weekly.days.map((day) => {
          const statusText =
            day.attempted === 0
              ? 'No activity'
              : `${day.attempted} ${day.attempted === 1 ? 'answer' : 'answers'} · ${day.words.length} ${day.words.length === 1 ? 'word' : 'words'}`;
          return (
            <li
              key={day.dateKey}
              className={`weekly-day${day.isToday ? ' weekly-day--today' : ''}`}
              aria-current={day.isToday ? 'date' : undefined}
            >
              <span className="weekly-day__label">
                {day.shortLabel}
                {day.isToday && ' (today)'}
              </span>
              <span className="weekly-day__status">{statusText}</span>
              <span
                className={`badge ${day.attempted === 0 ? 'badge--neutral' : 'badge--success'}`}
              >
                {day.attempted === 0 ? 'Inactive' : 'Active'}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
