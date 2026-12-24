import { useEffect, useMemo, useRef, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import FeedbackMessage from '../components/FeedbackMessage';
import SpeakAnswer from '../components/SpeakAnswer';
import TextField from '../components/TextField';
import type { Attempt, AppState } from '../data/types';
import { useSpeech } from '../hooks/useSpeech';
import { getLightningRoundConfig, LIGHTNING_ROUNDS, DEFAULT_LIGHTNING_SECONDS } from '../utils/lightning';
import { navigateTo } from '../utils/navigation';
import {
  advanceSession,
  createSessionState,
  revealAndSkip,
  submitAnswer,
  type PracticeSessionState,
} from '../utils/session';
import { selectPracticeWords } from '../utils/wordSelection';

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
  const [selectedSeconds, setSelectedSeconds] = useState(DEFAULT_LIGHTNING_SECONDS);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_LIGHTNING_SECONDS);
  const [soundMessage, setSoundMessage] = useState<string | null>(null);
  const [timerAnnouncement, setTimerAnnouncement] = useState('');
  const advancedSessionRef = useRef<PracticeSessionState | null>(null);
  const speech = useSpeech();
  const config = useMemo(() => getLightningRoundConfig(selectedSeconds), [selectedSeconds]);

  const [session, setSession] = useState<PracticeSessionState>(() =>
    createSessionState([], [], null),
  );

  // The timer only runs after the learner starts a round and is cleaned up on finish or navigation.
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => Math.max(0, previous - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, config.seconds]);

  useEffect(() => {
    if (phase === 'running' && secondsLeft === 0) {
      speech.cancel();
      setPhase('finished');
    }
  }, [phase, secondsLeft, speech.cancel]);

  useEffect(() => {
    if (phase !== 'running') return;
    if (secondsLeft === 30 && config.seconds > 30) setTimerAnnouncement('30 seconds left.');
    else if (secondsLeft === 10) setTimerAnnouncement('10 seconds left.');
    else if (secondsLeft === 0) setTimerAnnouncement('Time is up!');
  }, [phase, secondsLeft, config.seconds]);

  const finishRound = (finishedSession: PracticeSessionState) => {
    speech.cancel();
    setPhase('finished');
    onSessionComplete(finishedSession);
  };

  const startRound = () => {
    speech.cancel();
    advancedSessionRef.current = null;
    setSoundMessage(null);
    setTimerAnnouncement('');
    setSecondsLeft(config.seconds);
    const fresh = selectPracticeWords({
      grade: state.preferences.grade,
      difficulty: state.preferences.difficulty,
      count: config.words,
      recentIds: state.attempts.slice(-10).map((attempt) => attempt.wordId),
    });
    setSession(createSessionState(fresh.words, [], fresh.fallbackReason));
    setSoundMessage(fresh.fallbackUsed ? 'We mixed in a few nearby words for this round.' : null);
    setPhase('running');
  };

  const word = session.queue[session.index] ?? null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!word || phase !== 'running') return;
    speech.cancel();
    setSoundMessage(null);
    if (session.feedback?.canAdvance) {
      // Guard against duplicate submissions advancing more than one word.
      if (advancedSessionRef.current === session) return;
      advancedSessionRef.current = session;
      const advanced = advanceSession(session);
      setSession(advanced);
      if (advanced.completed) finishRound(advanced);
      return;
    }
    const result = submitAnswer(session, session.input, 'lightning');
    setSession(result.session);
    if (result.attempt) onAttempt(result.attempt);
  };

  const handleReveal = () => {
    if (phase !== 'running' || session.feedback?.canAdvance) return;
    speech.cancel();
    setSession(revealAndSkip(session));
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
          Pick a short round and spell as many words as you like! The clock is just for fun — no
          penalties if time runs out.
        </p>
      </header>

      {(soundMessage ?? speech.error) && (
        <FeedbackMessage tone="info">{soundMessage ?? speech.error}</FeedbackMessage>
      )}

      {phase === 'ready' && (
        <Card>
          <h2>Ready, set, spell!</h2>
          <fieldset className="grade-picker" aria-describedby="lightning-round-hint">
            <legend className="field__label">Round length</legend>
            <p className="field__hint" id="lightning-round-hint">
              Choose a short session. Standard Practice is always untimed.
            </p>
            <div className="grade-picker__options">
              {LIGHTNING_ROUNDS.map((option) => (
                <label
                  key={option.seconds}
                  className={`grade-option${
                    selectedSeconds === option.seconds ? ' grade-option--selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="lightning-round-length"
                    checked={selectedSeconds === option.seconds}
                    onChange={() => setSelectedSeconds(option.seconds)}
                  />
                  <span>
                    <strong>{option.label}</strong>
                    <span className="field__hint"> · {option.words} words</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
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
            max={config.seconds}
            aria-label={`Time left: ${secondsLeft} of ${config.seconds} seconds`}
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
            <SpeakAnswer
              onTranscript={(transcript) =>
                setSession((previous) => ({ ...previous, input: transcript, feedback: null }))
              }
              onBeforeStart={() => {
                speech.cancel();
                setSoundMessage(null);
              }}
              active={!session.feedback?.canAdvance}
            />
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
            <div className="row">
              <Button type="submit">
                {session.feedback?.canAdvance ? 'Next word' : 'Submit'}
              </Button>
              {!session.feedback?.canAdvance && (
                <Button type="button" variant="ghost" onClick={handleReveal}>
                  Reveal answer / Skip word
                </Button>
              )}
            </div>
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
          <h2>{secondsLeft === 0 ? 'Time is up! ⚡' : 'Round complete! ⚡'}</h2>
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
