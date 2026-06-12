import { describe, expect, it } from 'vitest';

import { RouteSegmentDictionary } from './localized-routing-config';
import {
  getAcceptedSpellings,
  isRouteSegmentToken,
  listRouteSegmentTokens,
  normalizeLanguage,
  translateSegment,
} from './route-segment-dictionary';

const dictionary = {
  users: { en: 'users', de: 'benutzer' },
  create: { en: 'create', de: 'erstellen' },
} as const satisfies RouteSegmentDictionary<'en' | 'de'>;

const config = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
} as const;

describe('listRouteSegmentTokens', () => {
  it('returns every token in the dictionary', () => {
    expect(listRouteSegmentTokens(dictionary)).toEqual(['users', 'create']);
  });
});

describe('translateSegment', () => {
  it('translates a token into the requested language', () => {
    expect(translateSegment('users', 'de', dictionary)).toBe('benutzer');
    expect(translateSegment('users', 'en', dictionary)).toBe('users');
  });

  it('degrades to the token itself for unknown tokens', () => {
    expect(translateSegment('unknown', 'de', dictionary)).toBe('unknown');
  });
});

describe('getAcceptedSpellings', () => {
  it('accepts the canonical token plus every language spelling', () => {
    const spellings = getAcceptedSpellings('create', dictionary);
    expect(spellings.has('create')).toBe(true);
    expect(spellings.has('erstellen')).toBe(true);
    expect(spellings.size).toBe(2); // canonical name and 'en' spelling collapse
  });

  it('accepts only the token itself when it is not in the dictionary', () => {
    const spellings = getAcceptedSpellings('unknown', dictionary);
    expect([...spellings]).toEqual(['unknown']);
  });
});

describe('isRouteSegmentToken', () => {
  it('recognises dictionary tokens', () => {
    expect(isRouteSegmentToken('users', dictionary)).toBe(true);
  });

  it('rejects parameter-like values and prototype keys', () => {
    expect(isRouteSegmentToken('123', dictionary)).toBe(false);
    expect(isRouteSegmentToken('toString', dictionary)).toBe(false);
  });
});

describe('normalizeLanguage', () => {
  it('keeps a supported language', () => {
    expect(normalizeLanguage('de', config)).toBe('de');
  });

  it('falls back to the default for unsupported or missing values', () => {
    expect(normalizeLanguage('fr', config)).toBe('en');
    expect(normalizeLanguage(undefined, config)).toBe('en');
  });
});
