import { useId, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import FeedbackMessage from '../components/FeedbackMessage';
import GradePicker, { gradeLabel } from '../components/GradePicker';
import { DIFFICULTIES, type AppState, type Difficulty, type Grade } from '../data/types';

interface SettingsPageProps {
  state: AppState;
  storageNotice: string | null;
  onChangeGrade: (grade: Grade | null) => void;
  onChangeDifficulty: (difficulty: Difficulty) => void;
  onToggleSound: (enabled: boolean) => void;
  onToggleCelebrations: (enabled: boolean) => void;
  onResetPreferences: () => void;
  onLocalDataReset: () => void;
}

const DIFFICULTY_LABELS: Record<Difficulty, { title: string; description: string }> = {
  easy: { title: 'Easy', description: 'Shorter, familiar words' },
  medium: { title: 'Medium', description: 'A little more challenge' },
  hard: { title: 'Hard', description: 'Longer or trickier words' },
};

export default function SettingsPage({
  state,
  storageNotice,
  onChangeGrade,
  onChangeDifficulty,
  onToggleSound,
  onToggleCelebrations,
  onResetPreferences,
  onLocalDataReset,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDataReset, setConfirmDataReset] = useState(false);
  const difficultyName = useId();
  const soundId = useId();
  const celebrationsId = useId();
  const { preferences } = state;

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1>Settings</h1>
        <p className="page-header__intro">
          Choose what feels right for you. Your choices are saved in this browser — we never ask for
          your name, email, or other personal information.
        </p>
      </header>

      {storageNotice && <FeedbackMessage tone="info">{storageNotice}</FeedbackMessage>}

      <Card>
        <h2>School grade</h2>
        <p className="field__hint">Current choice: <strong>{gradeLabel(preferences.grade)}</strong></p>
        <GradePicker value={preferences.grade} onChange={onChangeGrade} />
      </Card>

      <Card>
        <h2>Word difficulty</h2>
        <fieldset className="grade-picker" aria-describedby={`${difficultyName}-hint`}>
          <legend className="field__label">Choose a difficulty</legend>
          <p className="field__hint" id={`${difficultyName}-hint`}>
            You can switch at any time; your progress stays saved.
          </p>
          <div className="grade-picker__options">
            {DIFFICULTIES.map((level) => (
              <label
                key={level}
                className={`grade-option${preferences.difficulty === level ? ' grade-option--selected' : ''}`}
              >
                <input
                  type="radio"
                  name={difficultyName}
                  checked={preferences.difficulty === level}
                  onChange={() => onChangeDifficulty(level)}
                />
                <span>
                  <strong>{DIFFICULTY_LABELS[level].title}</strong>
                  <span className="field__hint"> — {DIFFICULTY_LABELS[level].description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card>
        <h2>Sound and celebrations</h2>
        <div className="settings-toggles">
          <label className="toggle-row" htmlFor={soundId}>
            <input
              id={soundId}
              type="checkbox"
              checked={preferences.soundEnabled}
              onChange={(event) => onToggleSound(event.target.checked)}
            />
            <span>
              <strong>Play spoken words</strong>
              <span className="field__hint">
                Turn on pronunciation when you press Play Word.
              </span>
            </span>
          </label>
          <label className="toggle-row" htmlFor={celebrationsId}>
            <input
              id={celebrationsId}
              type="checkbox"
              checked={preferences.celebrationsEnabled}
              onChange={(event) => onToggleCelebrations(event.target.checked)}
            />
            <span>
              <strong>Celebration effects</strong>
              <span className="field__hint">
                Little bounces when you reach a daily goal. Motion is still reduced if your device
                asks for it.
              </span>
            </span>
          </label>
        </div>
      </Card>

      <Card tone="warm">
        <h2>Reset preferences</h2>
        <p>
          Put grade, difficulty, sound, and celebration effects back to their defaults. Your
          practice history and Word Bank will be kept.
        </p>
        {!confirmReset ? (
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            Reset preferences
          </Button>
        ) : (
          <div className="confirm-box" role="group" aria-label="Confirm resetting preferences">
            <p><strong>Are you sure?</strong> This will restore the default settings.</p>
            <div className="row">
              <Button
                variant="danger"
                onClick={() => {
                  onResetPreferences();
                  setConfirmReset(false);
                }}
              >
                Yes, reset preferences
              </Button>
              <Button variant="outline" onClick={() => setConfirmReset(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h2>Your data in this browser</h2>
        <p>
          Preferences, progress, streaks, contest results, and your Word Bank stay in this
          browser/device only. Nothing is sent to a server and we do not collect personal
          identifying information.
        </p>
        {!confirmDataReset ? (
          <Button variant="danger" onClick={() => setConfirmDataReset(true)}>
            Reset all local data
          </Button>
        ) : (
          <div className="confirm-box" role="group" aria-label="Confirm resetting all local data">
            <p>
              <strong>Are you sure?</strong> This permanently removes your saved progress, streak,
              Word Bank, and local contest results from this browser. This cannot be undone.
            </p>
            <div className="row">
              <Button
                variant="danger"
                onClick={() => {
                  onLocalDataReset();
                  setConfirmDataReset(false);
                }}
              >
                Yes, erase my local data
              </Button>
              <Button variant="outline" onClick={() => setConfirmDataReset(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
