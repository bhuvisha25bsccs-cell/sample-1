export interface LightningRoundConfig {
  seconds: number;
  words: number;
  label: string;
}

/** Short, informational rounds — no penalties for running out of time. */
export const LIGHTNING_ROUNDS: readonly LightningRoundConfig[] = [
  { seconds: 30, words: 5, label: 'Quick (30 seconds)' },
  { seconds: 60, words: 8, label: 'Classic (60 seconds)' },
  { seconds: 90, words: 12, label: 'Longer (90 seconds)' },
];

export const DEFAULT_LIGHTNING_SECONDS = 60;

export function getLightningRoundConfig(seconds: number): LightningRoundConfig {
  return (
    LIGHTNING_ROUNDS.find((option) => option.seconds === seconds) ??
    LIGHTNING_ROUNDS.find((option) => option.seconds === DEFAULT_LIGHTNING_SECONDS) ??
    LIGHTNING_ROUNDS[0]
  );
}
