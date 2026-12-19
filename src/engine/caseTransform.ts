import type { CaseTransform } from './types.ts';

/**
 * Applies optional parent case transform to sheet output ONLY.
 * Never mutates the stored text.
 */
export function applyCaseTransform(text: string, transform: CaseTransform): string {
  if (transform === 'as-typed') return text;
  if (transform === 'lowercase') return text.toLowerCase();

  // sentence-case: lowercase everything, then capitalize the first letter of the text,
  // the first letter after sentence-ending punctuation (. ! ?) or newline,
  // and standalone pronoun "I" (including contractions like I'm, I'll, I've, I'd).
  const lower = text.toLowerCase();
  let result = '';
  let capitalizeNext = true;

  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (ch === '\n') {
      capitalizeNext = true;
      result += ch;
      continue;
    }
    if (capitalizeNext && /\p{L}/u.test(ch)) {
      result += ch.toUpperCase();
      capitalizeNext = false;
      continue;
    }
    result += ch;
    if (ch === '.' || ch === '!' || ch === '?') {
      capitalizeNext = true;
    }
  }

  // Restore standalone "i" / "i'm" / "i'll" / "i've" / "i'd"
  result = result.replace(/(^|[\s("'\u201C\u2018])i(?=$|[\s.,!?;:)"'\u201D\u2019]|'(?:m|ll|ve|d)\b|\u2019(?:m|ll|ve|d)\b)/g, '$1I');

  return result;
}
