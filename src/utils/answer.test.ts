import { describe, expect, it } from 'vitest';
import { isBlankAnswer, isCorrectAnswer, normalizeAnswer } from './answer';

describe('spelling answer validation', () => {
  it('trims surrounding spaces and ignores letter case', () => {
    expect(normalizeAnswer('  CaT  ')).toBe('cat');
    expect(isCorrectAnswer('  CAT ', 'cat')).toBe(true);
    expect(isCorrectAnswer('Sun', 'sun')).toBe(true);
  });

  it('preserves internal spelling differences', () => {
    expect(isCorrectAnswer('ct', 'cat')).toBe(false);
    expect(isCorrectAnswer('caat', 'cat')).toBe(false);
    expect(isCorrectAnswer('cta', 'cat')).toBe(false);
    expect(isCorrectAnswer('c a t', 'cat')).toBe(false);
    expect(isCorrectAnswer('cat!', 'cat')).toBe(false);
  });

  it('blocks blank answers', () => {
    expect(isBlankAnswer('')).toBe(true);
    expect(isBlankAnswer('   \t\n ')).toBe(true);
    expect(isCorrectAnswer('   ', 'cat')).toBe(false);
  });
});
