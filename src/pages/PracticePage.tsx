import { useMemo, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import FeedbackMessage from '../components/FeedbackMessage';
import { gradeLabel } from '../components/GradePicker';
import SpeakAnswer from '../components/SpeakAnswer';
import TextField from '../components/TextField';
import type { Attempt, AppState, DraftSession } from '../data/types';
import { usePracticeSession } from '../hooks/usePracticeSession';
import { useSpeech } from '../hooks/useSpeech';
import { fromDraft, type PracticeSessionState } from '../utils/session';
import { navigateTo } from '../utils/navigation';
import { getDailySummary } from '../utils/progress';
import { selectPracticeWords } from '../utils/wordSelection';

const SESSION_LENGTH = 8;

interface PracticePageProps {
  state: AppState;
  onAttempt: (attempt: Attempt) => void;
  onSessionComplete: (session: PracticeSessionState) => void;
  onDraftChange: (draft: DraftSession | null) => void;
  onOpenSettings: () => void;
}

export default function PracticePage({
  state,
  onAttempt,
  onSessionComplete,
  onDraftChange,
  onOpenSettings,
}: PracticePageProps) {
  const [soundMessage, setSoundMessage] = useState<string | null>(null);
  const speech = useSpeech();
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

  const resumedSession = useMemo(() => fromDraft(state.draft, selection.fallbackReason), []);
  const { status, session, setInput, submit, reveal, next, restart } = usePracticeSession({
    words: selection.words,
    fallbackReason: selection.fallbackReason,
    initialSession: resumedSession,
    onAttempt,
    onSessionComplete,
    onDraftChange,
  });

  const word = session.queue[session.index] ?? null;
  const total = session.queue.length;
  const celebrating = Boolean(
    state.preferences.celebrationsEnabled &&
      session.feedback?.tone === 'success' &&
      getDailySummary([...state.attempts, ...session.attempts]).complete &&
      !getDailySummary(state.attempts).complete,
  );
  const currentNumber = Math.min(session.index + 1, total);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    speech.cancel();
    setSoundMessage(null);
    if (session.feedback?.canAdvance) {
      next();
    } else {
      submit();
    }
  };

  const handleReveal = () => {
    speech.cancel();
    setSoundMessage(null);
    reveal();
  };

  const handlePlayWord = () => {
    if (!word) return;
    if (!state.preferences.soundEnabled) {
      setSoundMessage('Sound is turned off in Settings. Turn it back on to hear words.');
      return;
    }
    const result = speech.speak(word.spelling);
    setSoundMessage(result.ok ? null : result.message);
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
          {grade === null
            ? 'No grade chosen yet — here is a friendly mix of words. You can pick your grade in Settings any time.'
            : 'We could not find enough words for this exact choice, so we mixed in a few nearby words for you.'}
        </FeedbackMessage>
      )}

      {(soundMessage ?? speech.error) && (
        <FeedbackMessage tone="info">{soundMessage ?? speech.error}</FeedbackMessage>
      )}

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
            {session.currentCorrectRun >= 2 && (
              <span
                className={`streak-badge${
                  state.preferences.celebrationsEnabled ? ' streak-badge--celebrate' : ''
                }`}
              >
                <span aria-hidden="true">🌟</span> {session.currentCorrectRun} in a row
              </span>
            )}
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
            <Button variant="outline" onClick={handlePlayWord}>
              <span aria-hidden="true">🔊</span>{' '}
              {speech.isSpeaking ? 'Play Word again' : 'Play Word'}
            </Button>
            {!speech.supported && (
              <p className="field__hint">
                Your browser does not support spoken words, so use the clue above to spell.
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="practice-form" noValidate>
            <SpeakAnswer
              onTranscript={setInput}
              onBeforeStart={() => {
                speech.cancel();
                setSoundMessage(null);
              }}
              active={!session.feedback?.canAdvance}
            />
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
              aria-invalid={session.feedback?.tone === 'error' ? true : undefined}
            />

            <div className="row">
              {session.feedback?.canAdvance ? (
                <Button type="submit">Next word</Button>
              ) : (
                <>
                  <Button type="submit">Submit</Button>
                  <Button type="button" variant="ghost" onClick={handleReveal}>
                    Reveal answer / Skip word
                  </Button>
                </>
              )}
            </div>
            {!session.feedback?.canAdvance && (
              <p className="field__hint">
                Wrong guesses are fine — try again, or reveal the answer to move on without any
                penalty.
              </p>
            )}
          </form>

          {session.feedback && (
            <div className={celebrating ? 'celebration-bounce' : undefined}>
              <FeedbackMessage tone={session.feedback.tone}>
                {session.feedback.message}
                {celebrating && ' 🎉 Daily goal reached!'}
              </FeedbackMessage>
            </div>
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
              You finished <strong>{total}</strong> {total === 1 ? 'question' : 'questions'} and
              spelled <strong>{session.correctCount}</strong> correctly. Nice effort!
            </p>
            {session.bestCorrectRun >= 2 && (
              <p className="field__hint">
                Your best run was {session.bestCorrectRun} correct in a row. 🌟
              </p>
            )}
          </EmptyState>
        </Card>
      )}
    </div>
  );
}
