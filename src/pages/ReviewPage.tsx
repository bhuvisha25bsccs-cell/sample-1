import { useMemo, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import FeedbackMessage from '../components/FeedbackMessage';
import SpeakAnswer from '../components/SpeakAnswer';
import TextField from '../components/TextField';
import { getWordById } from '../data/words';
import type { AppState, Attempt, Word } from '../data/types';
import { usePracticeSession } from '../hooks/usePracticeSession';
import { useSpeech } from '../hooks/useSpeech';
import { navigateTo } from '../utils/navigation';
import type { PracticeSessionState } from '../utils/session';

interface ReviewPageProps {
  state: AppState;
  onAttempt: (attempt: Attempt) => void;
  onSessionComplete: (session: PracticeSessionState) => void;
  /** When set, practise just this Word Bank entry instead of the whole review queue. */
  focusWordId?: string | null;
}

const REVIEW_LIMIT = 10;

export default function ReviewPage({
  state,
  onAttempt,
  onSessionComplete,
  focusWordId = null,
}: ReviewPageProps) {
  const [soundMessage, setSoundMessage] = useState<string | null>(null);
  const speech = useSpeech();

  const reviewWords = useMemo<Word[]>(() => {
    const entries = focusWordId
      ? state.wordBank.filter((entry) => entry.wordId === focusWordId)
      : state.wordBank.filter((entry) => !entry.mastered).slice(0, REVIEW_LIMIT);
    return entries.flatMap((entry) => {
        const known = getWordById(entry.wordId);
        return known
          ? [known]
          : [
              {
                id: entry.wordId,
                spelling: entry.spelling,
                meaning: 'A word from your Word Bank',
                grade: entry.grade,
                difficulty: 'medium' as const,
              },
            ];
      });
  }, [state.wordBank, focusWordId]);

  const { status, session, setInput, submit, reveal, next, restart } = usePracticeSession({
    words: reviewWords,
    mode: 'review',
    onAttempt,
    onSessionComplete,
  });

  const word = session.queue[session.index] ?? null;
  const total = session.queue.length;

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
        <h1>{focusWordId ? 'Practise This Word' : 'Review Mistakes'}</h1>
        <p className="page-header__intro">
          {focusWordId
            ? "Listen, type the spelling, and see friendly feedback just like in normal practice."
            : "Let's practise the words you missed. Listen, type the spelling, and see friendly feedback just like in normal practice."}
        </p>
      </header>

      {(soundMessage ?? speech.error) && (
        <FeedbackMessage tone="info">{soundMessage ?? speech.error}</FeedbackMessage>
      )}

      {status === 'loading' && (
        <Card role="status" aria-live="polite">
          <h2>Getting your review words ready…</h2>
        </Card>
      )}

      {status === 'empty' && (
        <Card>
          <EmptyState
            icon="🌟"
            title="Nothing to review right now"
            action={
              <div className="row">
                <Button onClick={() => navigateTo('practice')}>Start Practice</Button>
                <Button variant="outline" onClick={() => navigateTo('word-bank')}>
                  Open Word Bank
                </Button>
              </div>
            }
          >
            <p>
              You have no saved mistakes waiting for review. Any words you miss will appear here so
              you can practise them again.
            </p>
          </EmptyState>
        </Card>
      )}

      {status === 'active' && word && (
        <Card className="practice-card">
          <div className="practice-card__top">
            <span className="badge">
              Review word {session.index + 1} of {total}
            </span>
            <span className="badge badge--warning">From your Word Bank</span>
          </div>
          <progress
            className="progress-bar"
            value={session.index + 1}
            max={total}
            aria-label={`Review progress: word ${session.index + 1} of ${total}`}
          />

          <div className="word-prompt" aria-labelledby="review-clue-label">
            <p id="review-clue-label" className="card__eyebrow">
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
              <Button type="submit">{session.feedback?.canAdvance ? 'Next word' : 'Submit'}</Button>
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

      {status === 'completed' && (
        <Card>
          <EmptyState
            icon="🌈"
            title="Review complete!"
            action={
              <div className="row">
                <Button onClick={() => restart()}>Review again</Button>
                <Button variant="outline" onClick={() => navigateTo('word-bank')}>
                  Back to Word Bank
                </Button>
              </div>
            }
          >
            <p>
              You spelled <strong>{session.correctCount}</strong> out of <strong>{total}</strong>{' '}
              review words correctly. Words you spelled well are now marked as mastered.
            </p>
          </EmptyState>
        </Card>
      )}
    </div>
  );
}
