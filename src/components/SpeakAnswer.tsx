import { useEffect } from 'react';
import Button from './Button';
import FeedbackMessage from './FeedbackMessage';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface SpeakAnswerProps {
  onTranscript: (transcript: string) => void;
  onBeforeStart?: () => void;
  /** Speech input stops automatically when the word is resolved or the page changes. */
  active?: boolean;
}

/** Optional speech-to-text helper: results fill the editable spelling field for review. */
export default function SpeakAnswer({
  onTranscript,
  onBeforeStart,
  active = true,
}: SpeakAnswerProps) {
  const recognition = useSpeechRecognition(onTranscript);

  useEffect(() => {
    if (!active) recognition.stop();
  }, [active, recognition.stop]);

  if (!recognition.supported) {
    return (
      <p className="field__hint">
        Speak Answer is not available in this browser — typing your spelling always works.
      </p>
    );
  }

  return (
    <div className="speak-answer">
      <Button
        type="button"
        variant="outline"
        disabled={!active || recognition.isListening}
        onClick={() => {
          onBeforeStart?.();
          recognition.start();
        }}
      >
        <span aria-hidden="true">🎙</span> {recognition.isListening ? 'Listening…' : 'Speak Answer'}
      </Button>
      <p className="field__hint">
        Optional: speak the word, review what we heard in the box, then press Submit. No audio is
        recorded or uploaded, and you can always type instead.
      </p>
      {recognition.message && <FeedbackMessage tone="info">{recognition.message}</FeedbackMessage>}
    </div>
  );
}
