import { describe, expect, it } from 'vitest';
import { getLanguageById, LANGUAGES } from './languages';

describe('LANGUAGES config', () => {
  it('declares both target languages with unique ids and native names', () => {
    const ids = LANGUAGES.map((l) => l.id);
    const natives = LANGUAGES.map((l) => l.nativeName);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(natives).size).toBe(natives.length);
    expect(ids).toEqual(['en','hi']);
    expect(natives).toEqual(['English','हिन्दी']);
  });

  it('makes every language available with an Indian TTS locale', () => {
    expect(LANGUAGES.every((l) => l.ttsLocale)).toBe(true);
    const locales = LANGUAGES.map((l) => l.ttsLocale);
    expect(locales).toEqual(['en-IN','hi-IN']);
  });

  it('falls back to English for unknown ids', () => {
    expect(getLanguageById('xx').id).toBe('en');
    expect(getLanguageById('').id).toBe('en');
  });
});