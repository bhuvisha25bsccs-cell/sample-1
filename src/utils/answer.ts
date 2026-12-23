/**
 * Spelling check rule (SpellStreak):
 * - Remove spaces at the start and end of the typed answer.
 * - Compare letters case-insensitively (uppercase and lowercase are equal).
 * - Preserve internal differences: extra/missing/reordered/incorrect letters inside
 *   the word or spaces between letters are NOT ignored.
 */
export const ANSWER_RULE =
  'Trim surrounding spaces and compare case-insensitively, while preserving internal spelling differences.';

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase();
}

export function isBlankAnswer(value: string): boolean {
  return value.trim().length === 0;
}

export function isCorrectAnswer(entered: string, expected: string): boolean {
  if (isBlankAnswer(entered)) return false;
  return normalizeAnswer(entered) === normalizeAnswer(expected);
}
