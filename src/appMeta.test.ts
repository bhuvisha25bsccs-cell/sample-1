import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_TAGLINE } from './appMeta';

describe('app metadata', () => {
  it('names the app SpellStreak', () => {
    expect(APP_NAME).toBe('SpellStreak');
    expect(APP_TAGLINE.length).toBeGreaterThan(0);
  });
});
