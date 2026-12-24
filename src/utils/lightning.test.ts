import { describe, expect, it } from 'vitest';
import { DEFAULT_LIGHTNING_SECONDS, getLightningRoundConfig, LIGHTNING_ROUNDS } from './lightning';

describe('lightning round configuration', () => {
  it('offers short configurable rounds', () => {
    expect(LIGHTNING_ROUNDS.map((round) => round.seconds)).toEqual([30, 60, 90]);
    expect(LIGHTNING_ROUNDS.every((round) => round.words > 0 && round.words <= 12)).toBe(true);
  });

  it('returns the selected round and falls back safely for unknown durations', () => {
    expect(getLightningRoundConfig(30)).toEqual(LIGHTNING_ROUNDS[0]);
    expect(getLightningRoundConfig(90)).toEqual(LIGHTNING_ROUNDS[2]);
    expect(getLightningRoundConfig(0)).toEqual(getLightningRoundConfig(DEFAULT_LIGHTNING_SECONDS));
  });
});
