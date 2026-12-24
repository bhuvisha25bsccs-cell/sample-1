import { useEffect, useMemo, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import FeedbackMessage from '../components/FeedbackMessage';
import TextField from '../components/TextField';
import type { Attempt, AppState } from '../data/types';
import { useSpeech } from '../hooks/useSpeech';
import { navigateTo } from '../utils/navigation';
import { createSessionState, submitAnswer, advanceSession, type PracticeSessionState } from '../utils/session';
import { selectPracticeWords } from '../utils/wordSelection';

const ROUND_SECONDS = 60;
const ROUND_WORDS = 8;

interface LightningPageProps {
  state: AppState;
  onAttempt: (attempt: Attempt) => void;
  onSessionComplete: (session: PracticeSessionState) => void;
  onOpenSettings: () => void;
}

export default function LightningPage({
  state,
  onAttempt,
  onSessionComplete,
  onOpenSettings,
}: LightningPageProps) {
  const [phase, setPhase] = useState<'ready' | 'running' | 'finished'>('ready');
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [soundMessage, setSoundMessage] = useState<string | null>(null);
  const [timerAnnouncement, setTimerAnnouncement] = useState('');
  const speech = useSpeech();

  const selection = useMemo(
    () =>
      selectPracticeWords({
        grade: state.preferences.grade,
        difficulty: state.preferences.difficulty,
        count: ROUND_WORDS,
        recentIds: state.attempts.slice(-10).map((attempt) => attempt.wordId),
      }),
    [state.preferences.grade, state.preferences.difficulty, state.attempts],
  );

  const [session, setSession] = useState<PracticeSessionState>(() =>
    createSessionState(selection.words, [], selection.fallbackReason),
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          setPhase('finished');
          return 0;
        }
        return previous - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'running') return;
    if (secondsLeft === 30) setTimerAnnouncement('30 seconds left.');
    else if (secondsLeft === 10) setTimerAnnouncement('10 seconds left.');
    else if (secondsLeft === 0) setTimerAnnouncement('Time is up!');
  }, [phase, secondsLeft]);

  const finishRound = (finishedSession: PracticeSessionState) => {
    setPhase('finished');
    onSessionComplete(finishedSession);
  };

  const startRound = () => {
    speech.cancel();
    setSoundMessage(null);
    setSecondsLeft(ROUND_SECONDS);
    const fresh = selectPracticeWords({
      grade: state.preferences.grade,
      difficulty: state.preferences.difficulty,
      count: ROUND_WORDS,
      recentIds: state.attempts.slice(-10).map((attempt) => attempt.wordId),
    });
    setSession(createSessionState(fresh.words, [], fresh.fallbackReason));
    setPhase('running');
    setSoundMessage(fresh.fallbackUsed ? 'We mixed in a few nearby words for this round.' : null);
  };

  const word = session.queue[session.index] ?? null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!word || phase !== 'running') return;
    speech.cancel();
    setSoundMessage(null);
    if (session.feedback?.canAdvance) {
      // Guard against duplicate advancement from repeated clicks.
      const advanced = advanceSession(session);
      setSession(advanced);
      if (advanced.completed) finishRound(advanced);
      return;
    }
    const result = submitAnswer(session, session.input, 'lightning');
    setSession(result.session);
    if (result.attempt) onAttempt(result.attempt);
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
        <h1>Lightning Round</h1>
        <p className="page-header__intro">
          Spell as many words as you can in {ROUND_SECONDS} seconds! Take your time to read each
          clue — accuracy counts.
        </p>
      </header>

      {(soundMessage ?? speech.error) && (
        <FeedbackMessage tone="info">{soundMessage ?? speech.error}</FeedbackMessage>
      )}

      {phase === 'ready' && (
        <Card>
          <h2>Ready, set, spell!</h2>
          <p>
            You will get {ROUND_WORDS} words and {ROUND_SECONDS} seconds. Press <strong>Play Word</strong>{' '}
            to hear each one, then type your answer.
          </p>
          <div className="row">
            <Button onClick={startRound}>Start Lightning Round</Button>
            <Button variant="outline" onClick={onOpenSettings}>
              Change grade or difficulty
            </Button>
          </div>
        </Card>
      )}

      <p className="sr-only" aria-live="polite">
        {timerAnnouncement}
      </p>

      {phase === 'running' && word && (
        <Card className="practice-card">
          <div className="practice-card__top">
            <span className="badge" aria-label={`${secondsLeft} seconds left`}>
              <span aria-hidden="true">⏱</span> {secondsLeft}s left
            </span>
            <span className="badge badge--neutral">
              Score: {session.correctCount} / {session.attempts.length}
            </span>
          </div>
          <progress
            className="progress-bar"
            value={secondsLeft}
            max={ROUND_SECONDS}
            aria-label={`Time left: ${secondsLeft} of ${ROUND_SECONDS} seconds`}
          />

          <div className="word-prompt" aria-labelledby="lightning-clue-label">
            <p id="lightning-clue-label" className="card__eyebrow">
              Word {session.index + 1} of {session.queue.length}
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
              onChange={(event) =>
                setSession((previous) => ({ ...previous, input: event.target.value, feedback: null }))
              }
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={session.feedback?.tone === 'error' ? true : undefined}
            />
            <Button type="submit">
              {session.feedback?.canAdvance ? 'Next word' : 'Submit'}
            </Button>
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
          <h2>Time is up! ⚡</h2>
          <p>
            You spelled <strong>{session.correctCount}</strong> out of{' '}
            <strong>{session.attempts.length}</strong> answers correctly.
          </p>
          <p className="field__hint">
            {session.attempts.length === 0
              ? 'No words submitted this round — give it another go whenever you are ready.'
              : 'Any tricky words are saved in your Word Bank for later practice.'}
          </p>
          <div className="row">
            <Button onClick={startRound}>Play again</Button>
            <Button variant="outline" onClick={() => navigateTo('home')}>
              Back to Home
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
