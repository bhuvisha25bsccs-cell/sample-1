import { useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';
import GradePicker from '../components/GradePicker';
import TextField from '../components/TextField';
import { DIFFICULTIES, type ContestConfig, type Difficulty, type Grade } from '../data/types';
import {
  CONTEST_MAX_ROUND,
  CONTEST_MIN_ROUND,
  createContestConfig,
  validateContestForm,
  type ContestFormValues,
} from '../utils/contest';
import { navigateTo } from '../utils/navigation';

interface ContestSetupPageProps {
  savedConfig: ContestConfig | null;
  onSaveConfig: (config: ContestConfig) => void;
}

export default function ContestSetupPage({ savedConfig, onSaveConfig }: ContestSetupPageProps) {
  const [values, setValues] = useState<ContestFormValues>(() => ({
    title: savedConfig?.title ?? 'Classroom Spelling Bee',
    grade: savedConfig?.grade ?? null,
    roundLength: String(savedConfig?.roundLength ?? 8),
    difficulty: savedConfig?.difficulty ?? 'easy',
  }));
  const [submitted, setSubmitted] = useState(false);

  const errors = validateContestForm(values);
  const isValid = Object.keys(errors).length === 0;
  const preview = createContestConfig(values);

  const update = <K extends keyof ContestFormValues>(field: K, value: ContestFormValues[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    const config = createContestConfig(values);
    if (!config) return;
    onSaveConfig(config);
    navigateTo('contest');
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1>Spelling Bee Setup</h1>
        <p className="page-header__intro">
          Set up a friendly spelling bee for one classroom or device. Everything stays local to this
          browser — no accounts, public rooms, or online classmates.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="page-stack">
        <Card>
          <h2>Contest details</h2>
          <div className="page-stack">
            <TextField
              label="Contest title"
              value={values.title}
              onChange={(event) => update('title', event.target.value)}
              error={submitted ? errors.title : undefined}
              hint="For example: Friday Class Spelling Bee"
              maxLength={80}
            />

            <GradePicker
              value={values.grade}
              onChange={(grade: Grade | null) => update('grade', grade)}
              label="Grade for the contest"
              hint="All competitors in this round will hear words from the chosen grade."
            />
            {submitted && errors.grade && <p className="field__error">{errors.grade}</p>}

            <TextField
              label={`Round length (${CONTEST_MIN_ROUND}–${CONTEST_MAX_ROUND} words)`}
              type="number"
              inputMode="numeric"
              min={CONTEST_MIN_ROUND}
              max={CONTEST_MAX_ROUND}
              step={1}
              value={values.roundLength}
              onChange={(event) => update('roundLength', event.target.value)}
              error={submitted ? errors.roundLength : undefined}
            />

            <fieldset className="grade-picker">
              <legend className="field__label">Word difficulty</legend>
              <div className="grade-picker__options">
                {DIFFICULTIES.map((level: Difficulty) => (
                  <label
                    key={level}
                    className={`grade-option${values.difficulty === level ? ' grade-option--selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="contest-difficulty"
                      checked={values.difficulty === level}
                      onChange={() => update('difficulty', level)}
                    />
                    <span>{level[0].toUpperCase() + level.slice(1)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </Card>

        <Card tone="soft">
          <h2>Preview</h2>
          {preview ? (
            <dl className="preview-list">
              <div>
                <dt>Title</dt>
                <dd>{preview.title}</dd>
              </div>
              <div>
                <dt>Grade</dt>
                <dd>Grade {preview.grade}</dd>
              </div>
              <div>
                <dt>Round length</dt>
                <dd>{preview.roundLength} words</dd>
              </div>
              <div>
                <dt>Difficulty</dt>
                <dd>{preview.difficulty}</dd>
              </div>
            </dl>
          ) : (
            <p className="field__hint">Complete the fields above to see your contest preview.</p>
          )}
          <p className="field__hint">
            This is a single-device round. Words and answers are not shared with anyone online.
          </p>
        </Card>

        <div className="row">
          <Button type="submit" disabled={submitted && !isValid}>
            Save and start Spelling Bee
          </Button>
          <Button variant="outline" onClick={() => navigateTo('home')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
