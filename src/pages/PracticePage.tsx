import { useMemo, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import FeedbackMessage from '../components/FeedbackMessage';
import { gradeLabel } from '../components/GradePicker';
import TextField from '../components/TextField';
import type { Attempt, AppState } from '../data/types';
import { usePracticeSession } from '../hooks/usePracticeSession';
import type { PracticeSessionState } from '../utils/session';
import { navigateTo } from '../utils/navigation';
import { selectPracticeWords } from '../utils/wordSelection';

const SESSION_LENGTH = 8;

interface PracticePageProps {
  state: AppState;
  onAttempt: (attempt: Attempt) => void;
  onSessionComplete: (session: PracticeSessionState) => void;
  onOpenSettings: () => void;
}

export default function PracticePage({
  state,
  onAttempt,
  onSessionComplete,
  onOpenSettings,
}: PracticePageProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const { grade, difficulty } = state.preferences;

  const selection = useMemo(
    () =>
      selectPracticeWords({
        grade,
        difficulty,
        count: SESSION_LENGTH,
        recentIds: state.attempts.slice(-10).map((attempt) => attempt.wordId),
      }),
    // Recompute only when preferences change or a new session is requested.
    [grade, difficulty],
  );

  const { status, session, setInput, submit, next, restart } = usePracticeSession({
    words: selection.words,
    fallbackReason: selection.fallbackReason,
    onAttempt,
    onSessionComplete,
  });

  const word = session.queue[session.index] ?? null;
  const total = session.queue.length;
  const currentNumber = Math.min(session.index + 1, total);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (session.feedback?.canAdvance) {
      next();
    } else {
      submit();
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1>Practice</h1>
        <p className="page-header__intro">
          Grade: <strong>{gradeLabel(grade)}</strong> · Difficulty: <strong>{difficulty}</strong>{' '}
          <button type="button" className="text-button" onClick={onOpenSettings}>
            Change in Settings
          </button>
        </p>
      </header>

      {selection.fallbackUsed && status === 'active' && (
        <FeedbackMessage tone="info" live={false}>
          We could not find enough words for this exact choice, so we mixed in a few nearby words
          for you.
        </FeedbackMessage>
      )}

      {notice && <FeedbackMessage tone="info">{notice}</FeedbackMessage>}

      {status === 'loading' && (
        <Card role="status" aria-live="polite">
          <h2>Getting your words ready…</h2>
          <p>Just a moment while we pick words for your session.</p>
        </Card>
      )}

      {status === 'empty' && (
        <Card>
          <EmptyState
            icon="📚"
            title="No words available yet"
            action={<Button onClick={() => restart()}>Try again</Button>}
          >
            <p>We could not load any spelling words. Please try again, or check your Settings.</p>
          </EmptyState>
        </Card>
      )}

      {status === 'active' && word && (
        <Card className="practice-card">
          <div className="practice-card__top">
            <span className="badge">
              Word {currentNumber} of {total}
            </span>
            <span className="badge badge--neutral">{word.grade === grade ? `Grade ${word.grade}` : 'Extra practice'}</span>
          </div>

          <progress
            className="progress-bar"
            value={currentNumber}
            max={total}
            aria-label={`Practice progress: word ${currentNumber} of ${total}`}
          />

          <div className="word-prompt" aria-labelledby="word-clue-label">
            <p id="word-clue-label" className="card__eyebrow">
              Listen and spell this word
            </p>
            <p className="word-prompt__clue">
              <strong>Clue:</strong> {word.meaning}
            </p>
            <Button variant="outline" onClick={() => setNotice('Play Word will pronounce the word here.')}>
              🔊 Play Word
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="practice-form" noValidate>
            <TextField
              label="Type the spelling"
              hint="Capital letters and extra spaces at the ends are fine."
              value={session.input}
              onChange={(event) => setInput(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={Boolean(session.feedback?.canAdvance)}
            />

            <div className="row">
              {session.feedback?.canAdvance ? (
                <Button type="submit">Next word</Button>
              ) : (
                <Button type="submit">Submit</Button>
              )}
            </div>
          </form>

          {session.feedback && (
            <FeedbackMessage tone={session.feedback.tone}>
              {session.feedback.message}
            </FeedbackMessage>
          )}

          {session.feedback?.revealSpelling && word.example && (
            <p className="field__hint">Example: {word.example}</p>
          )}
        </Card>
      )}

      {status === 'completed' && (
        <Card>
          <EmptyState
            icon="🎉"
            title="Session complete!"
            action={
              <div className="row">
                <Button onClick={() => restart()}>Practice again</Button>
                <Button variant="outline" onClick={() => navigateTo('home')}>
                  Back to Home
                </Button>
              </div>
            }
          >
            <p>
              You spelled <strong>{session.correctCount}</strong> out of <strong>{total}</strong>{' '}
              words correctly. Nice effort!
            </p>
          </EmptyState>
        </Card>
      )}
    </div>
  );
}
