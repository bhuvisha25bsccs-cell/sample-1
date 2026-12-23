import { useId } from 'react';
import { GRADES, type Grade } from '../data/types';

interface GradePickerProps {
  value: Grade | null;
  onChange: (grade: Grade | null) => void;
  label?: string;
  hint?: string;
  error?: string;
}

const GRADE_LABELS: Record<Grade, string> = {
  1: 'Grade 1',
  2: 'Grade 2',
  3: 'Grade 3',
  4: 'Grade 4',
  5: 'Grade 5',
  6: 'Grade 6',
};

export function gradeLabel(grade: Grade | null): string {
  return grade === null ? 'No grade chosen yet' : GRADE_LABELS[grade];
}

export default function GradePicker({
  value,
  onChange,
  label = 'School grade',
  hint = 'Choose your grade to get matching spelling words. You can change this later in Settings.',
  error,
}: GradePickerProps) {
  const groupName = useId();
  const hintId = `${groupName}-hint`;
  const errorId = error ? `${groupName}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset className="grade-picker" aria-describedby={describedBy}>
      <legend className="field__label">{label}</legend>
      <p className="field__hint" id={hintId}>
        {hint}
      </p>
      <div className="grade-picker__options">
        <label className={`grade-option${value === null ? ' grade-option--selected' : ''}`}>
          <input
            type="radio"
            name={groupName}
            checked={value === null}
            onChange={() => onChange(null)}
          />
          <span>Not chosen yet</span>
        </label>
        {GRADES.map((grade) => (
          <label
            key={grade}
            className={`grade-option${value === grade ? ' grade-option--selected' : ''}`}
          >
            <input
              type="radio"
              name={groupName}
              checked={value === grade}
              onChange={() => onChange(grade)}
            />
            <span>{GRADE_LABELS[grade]}</span>
          </label>
        ))}
      </div>
      {error && (
        <p className="field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
