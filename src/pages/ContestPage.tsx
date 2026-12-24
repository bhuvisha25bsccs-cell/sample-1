import { useMemo, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import FeedbackMessage from '../components/FeedbackMessage';
import TextField from '../components/TextField';
import type { AppState, Attempt } from '../data/types';
import { usePracticeSession } from '../hooks/usePracticeSession';
import { useSpeech } from '../hooks/useSpeech';
import { getContestWords } from '../utils/contest';
import { formatShortDate } from '../utils/dates';
import { navigateTo } from '../utils/navigation';
import type { PracticeSessionState } from '../utils/session';

interface ContestPageProps {
  state: AppState;
  onAttempt: (attempt: Attempt) => void;
  onSessionComplete: (session: PracticeSessionState) => void;
  onSaveResult: (score: number, total: number, title: string) => void;
}

export default function ContestPage({
  state,
  onAttempt,
  onSessionComplete,
  onSaveResult,
}: ContestPageProps) {
  const config = state.contests.config;
  const [phase, setPhase] = useState<'ready' | 'running' | 'finished'>('ready');
  const [soundMessage, setSoundMessage] = useState<string | null>(null);
  const speech = useSpeech();

  const words = useMemo(() => (config ? getContestWords(config) : []), [config]);

  const { status, session, setInput, submit, next, restart } = usePracticeSession({
    words,
    mode: 'contest',
    onAttempt,
    onSessionComplete: (finished) => {
      onSessionComplete(finished);
      if (config) onSaveResult(finished.correctCount, finished.queue.length, config.title);
      setPhase('finished');
    },
  });

  const word = session.queue[session.index] ?? null;

  const handleStartOrRestart = () => {
    speech.cancel();
    setSoundMessage(null);
    setPhase('running');
    restart();
  };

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

  const handlePlayWord = () => {
    if (!word) return;
    if (!state.preferences.soundEnabled) {
      setSoundMessage('Sound is turned off in Settings. Turn it back on to hear words.');
      return;
    }
    const result = speech.speak(word.spelling);
    setSoundMessage(result.ok ? null : result.message);
  };

  if (!config) {
    return (
      <div className="page-stack">
        <header className="page-header">
          <h1>Spelling Bee</h1>
        </header>
        <Card>
          <EmptyState
            icon="🏆"
            title="No spelling bee set up yet"
            action={<Button onClick={() => navigateTo('contest-setup')}>Set up a Spelling Bee</Button>}
          >
            <p>
              Create a local classroom contest first. Choose a title, grade, round length, and
              difficulty to get started.
            </p>
          </EmptyState>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <header className="page-header">
        <p className="card__eyebrow">Local classroom contest</p>
        <h1>{config.title}</h1>
        <p className="page-header__intro">
          Grade {config.grade} · {config.difficulty} · {config.roundLength} words. This round happens
          on this device only — no online classmates are connected and no answers are shared.
        </p>
      </header>

      {(soundMessage ?? speech.error) && (
        <FeedbackMessage tone="info">{soundMessage ?? speech.error}</FeedbackMessage>
      )}

      {phase === 'ready' && (
        <Card>
          <h2>Ready to begin?</h2>
          <p>
            One word at a time will appear here. Press <strong>Play Word</strong> to hear it, then
            type your answer. Your score is kept on this device.
          </p>
          <div className="row">
            <Button onClick={handleStartOrRestart}>Start Spelling Bee</Button>
            <Button variant="outline" onClick={() => navigateTo('contest-setup')}>
              Edit contest setup
            </Button>
          </div>
        </Card>
      )}

      {phase === 'running' && status === 'loading' && (
        <Card role="status" aria-live="polite">
          <h2>Preparing your words…</h2>
        </Card>
      )}

      {phase === 'running' && status === 'empty' && (
        <Card>
          <EmptyState
            icon="📚"
            title="No words for this contest"
            action={
              <div className="row">
                <Button onClick={() => navigateTo('contest-setup')}>Edit contest setup</Button>
                <Button variant="outline" onClick={() => navigateTo('home')}>
                  Back to Home
                </Button>
              </div>
            }
          >
            <p>We could not load words for these settings. Try choosing a different grade or difficulty.</p>
          </EmptyState>
        </Card>
      )}

      {phase === 'running' && status === 'active' && word && (
        <Card className="practice-card">
          <div className="practice-card__top">
            <span className="badge">
              Word {session.index + 1} of {session.queue.length}
            </span>
            <span className="badge badge--neutral">
              Score: {session.correctCount} / {session.attempts.length}
            </span>
          </div>
          <progress
            className="progress-bar"
            value={session.index + 1}
            max={session.queue.length}
            aria-label={`Contest progress: word ${session.index + 1} of ${session.queue.length}`}
          />

          <div className="word-prompt" aria-labelledby="contest-clue-label">
            <p id="contest-clue-label" className="card__eyebrow">
              Listen and spell this word
            </p>
            <p className="word-prompt__clue">
              <strong>Clue:</strong> {word.meaning}
            </p>
            <Button variant="outline" onClick={handlePlayWord}>
              <span aria-hidden="true">🔊</span> Play Word
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="practice-form" noValidate>
            <TextField
              label="Type the spelling"
              value={session.input}
              onChange={(event) => setInput(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={Boolean(session.feedback?.canAdvance)}
              aria-invalid={session.feedback?.tone === 'error' ? true : undefined}
            />
            <Button type="submit">{session.feedback?.canAdvance ? 'Next word' : 'Submit'}</Button>
          </form>

          {session.feedback && (
            <FeedbackMessage tone={session.feedback.tone}>
              {session.feedback.message}
            </FeedbackMessage>
          )}
        </Card>
      )}

      {phase === 'finished' && (
        <Card>
          <EmptyState
            icon="🏅"
            title="Round summary"
            action={
              <div className="row">
                <Button onClick={handleStartOrRestart}>Play again</Button>
                <Button variant="outline" onClick={() => navigateTo('home')}>
                  Return to dashboard
                </Button>
              </div>
            }
          >
            <p>
              You spelled <strong>{session.correctCount}</strong> out of{' '}
              <strong>{session.queue.length}</strong> words correctly.
            </p>
            <p className="field__hint">
              Saved on this device only. No classmates or online scores are involved.
            </p>
          </EmptyState>
        </Card>
      )}

      {state.contests.results.length > 0 && (
        <Card tone="soft">
          <h2>Past local rounds</h2>
          <ul className="activity-list">
            {state.contests.results.slice(-5).reverse().map((result, index) => (
              <li key={`${result.completedAt}-${index}`} className="activity-list__item">
                <span className="badge badge--success">
                  {result.score} / {result.total}
                </span>
                <div>
                  <strong>{result.title}</strong>
                  <p className="field__hint">{formatShortDate(result.completedAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
