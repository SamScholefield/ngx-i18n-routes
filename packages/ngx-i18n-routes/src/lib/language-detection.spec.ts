import { describe, expect, it } from 'vitest';

import { detectLanguageFromUrl } from './language-detection';
import { LocalizedRoutingConfig } from './localized-routing-config';

const config: LocalizedRoutingConfig<'en' | 'de'> = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
  dictionary: {
    users: { en: 'users', de: 'benutzer' },
    create: { en: 'create', de: 'erstellen' },
    edit: { en: 'edit', de: 'bearbeiten' },
  },
};

describe('detectLanguageFromUrl', () => {
  it('detects German from German spellings', () => {
    expect(detectLanguageFromUrl('/benutzer/erstellen', config)).toBe('de');
  });

  it('detects English from English spellings', () => {
    expect(detectLanguageFromUrl('/users/create', config)).toBe('en');
  });

  it('ignores dynamic parameter values', () => {
    expect(detectLanguageFromUrl('/benutzer/123', config)).toBe('de');
  });

  it('falls back to the default language when there is no evidence', () => {
    expect(detectLanguageFromUrl('/', config)).toBe('en');
  });

  it('falls back on a tie', () => {
    // One vote each: 'users' (en) + 'bearbeiten' (de).
    expect(detectLanguageFromUrl('/users/bearbeiten', config)).toBe('en');
  });

  it('ignores query string and fragment', () => {
    expect(detectLanguageFromUrl('/benutzer?tab=users#users', config)).toBe('de');
  });

  it('ignores matrix parameters on a segment', () => {
    expect(detectLanguageFromUrl('/benutzer;sort=name/123', config)).toBe('de');
  });

  it('honours an explicit fallback override', () => {
    expect(detectLanguageFromUrl('/', config, 'de')).toBe('de');
  });
});
