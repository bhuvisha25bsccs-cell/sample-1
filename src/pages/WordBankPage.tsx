import { useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import { getWordById } from '../data/words';
import type { AppState, WordBankEntry } from '../data/types';
import { formatShortDate } from '../utils/dates';

type BankFilter = 'all' | 'needs-practice' | 'mastered';

interface WordBankPageProps {
  state: AppState;
  onStartPractice: () => void;
  onReview: () => void;
  onPracticeWord: (wordId: string) => void;
  onMarkReviewed: (wordId: string) => void;
  onRemoveWord: (wordId: string) => void;
}

const FILTER_LABELS: Record<BankFilter, string> = {
  all: 'All words',
  'needs-practice': 'Needs practice',
  mastered: 'Mastered',
};

function displayMeaning(entry: WordBankEntry): string {
  return entry.meaning ?? getWordById(entry.wordId)?.meaning ?? 'Saved from your practice';
}

export default function WordBankPage({
  state,
  onStartPractice,
  onReview,
  onPracticeWord,
  onMarkReviewed,
  onRemoveWord,
}: WordBankPageProps) {
  const [filter, setFilter] = useState<BankFilter>('all');
  const entries = state.wordBank;
  const needsPractice = entries.filter((entry) => !entry.mastered).length;
  const mastered = entries.length - needsPractice;
  const visible: WordBankEntry[] =
    filter === 'needs-practice'
      ? entries.filter((entry) => !entry.mastered)
      : filter === 'mastered'
        ? entries.filter((entry) => entry.mastered)
        : entries;

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1>Word Bank</h1>
        <p className="page-header__intro">
          Every word you miss during practice is saved here with its meaning so you can try it
          again. Your Word Bank stays in this browser.
        </p>
      </header>

      {entries.length === 0 ? (
        <Card>
          <EmptyState
            icon="💛"
            title="Your Word Bank is empty"
            action={<Button onClick={onStartPractice}>Start Practice</Button>}
          >
            <p>
              Nice start! When you miss a word, we will tuck it in here so you can review it later.
            </p>
          </EmptyState>
        </Card>
      ) : (
        <>
          <Card tone="soft">
            <div className="row word-bank__actions">
              <p>
                <strong>{needsPractice}</strong> to practise · <strong>{mastered}</strong> mastered
              </p>
              <Button onClick={onReview} disabled={needsPractice === 0}>
                Review mistakes
              </Button>
            </div>
          </Card>

          <div className="filter-tabs" role="group" aria-label="Filter Word Bank">
            {(['all', 'needs-practice', 'mastered'] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={`filter-tab${filter === option ? ' filter-tab--active' : ''}`}
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {FILTER_LABELS[option]}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <Card>
              <EmptyState icon="✨" title={`No ${FILTER_LABELS[filter].toLowerCase()} words`}>
                <p>Try another filter to see the rest of your Word Bank.</p>
              </EmptyState>
            </Card>
          ) : (
            <ul className="word-bank__list">
              {visible.map((entry) => (
                <li key={entry.wordId}>
                  <Card className="word-bank__item">
                    <div className="row word-bank__item-row">
                      <div>
                        <h2 className="word-bank__spelling">{entry.spelling}</h2>
                        <p className="word-bank__meaning">{displayMeaning(entry)}</p>
                        <p className="field__hint">
                          Grade {entry.grade} · reviewed {entry.reviewCount}{' '}
                          {entry.reviewCount === 1 ? 'time' : 'times'} · missed {entry.missCount}{' '}
                          {entry.missCount === 1 ? 'time' : 'times'}
                          {entry.lastMissedAt ? ` · last on ${formatShortDate(entry.lastMissedAt)}` : ''}
                        </p>
                      </div>
                      <span
                        className={`badge ${entry.mastered ? 'badge--success' : 'badge--warning'}`}
                      >
                        {entry.mastered ? 'Mastered' : 'Needs practice'}
                      </span>
                    </div>
                    <div className="row word-bank__controls">
                      <Button variant="outline" onClick={() => onPracticeWord(entry.wordId)}>
                        Practise
                      </Button>
                      {!entry.mastered && (
                        <Button variant="ghost" onClick={() => onMarkReviewed(entry.wordId)}>
                          Mark reviewed
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        onClick={() => onRemoveWord(entry.wordId)}
                        aria-label={`Remove ${entry.spelling} from your Word Bank`}
                      >
                        Remove
                      </Button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
