import Card from '../components/Card';
import GradePicker, { gradeLabel } from '../components/GradePicker';
import type { AppState, Grade } from '../data/types';

interface SettingsPageProps {
  state: AppState;
  onGradeChange: (grade: Grade | null) => void;
}

export default function SettingsPage({ state, onGradeChange }: SettingsPageProps) {
  return (
    <div className="page-stack">
      <header className="page-header">
        <h1>Settings</h1>
        <p className="page-header__intro">Your choices are saved in this browser.</p>
      </header>

      <Card>
        <h2>School grade</h2>
        <p className="field__hint">Current choice: <strong>{gradeLabel(state.preferences.grade)}</strong></p>
        <GradePicker value={state.preferences.grade} onChange={onGradeChange} />
      </Card>
    </div>
  );
}
