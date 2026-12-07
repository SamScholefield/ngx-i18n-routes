import { describe, expect, it } from 'vitest';

import { matchPreferredLanguage, parseAcceptLanguage } from './preferred-languages';

describe('matchPreferredLanguage', () => {
  const supported = ['en', 'de'] as const;

  it('picks a supported language the visitor lists', () => {
    expect(matchPreferredLanguage(['de', 'en'], supported)).toBe('de');
  });

  it('matches a regional preference to its base language', () => {
    expect(matchPreferredLanguage(['de-AT'], supported)).toBe('de');
  });

  it('follows the order of preference, not the order of the supported languages', () => {
    expect(matchPreferredLanguage(['de-AT', 'en-US'], supported)).toBe('de');
    expect(matchPreferredLanguage(['en-US', 'de-AT'], supported)).toBe('en');
  });

  it('skips preferences the app does not support', () => {
    expect(matchPreferredLanguage(['fr-FR', 'fr', 'de'], supported)).toBe('de');
  });

  it('prefers an exact match over a base-language match for the same preference', () => {
    expect(matchPreferredLanguage(['pt-BR'], ['pt', 'pt-BR'])).toBe('pt-BR');
  });

  it('matches a plain preference to a supported regional language', () => {
    expect(matchPreferredLanguage(['de'], ['en-US', 'de-DE'])).toBe('de-DE');
  });

  it('compares without regard to case', () => {
    expect(matchPreferredLanguage(['DE-at'], supported)).toBe('de');
    expect(matchPreferredLanguage(['pt-br'], ['pt-BR'])).toBe('pt-BR');
  });

  it('gives null when nothing matches or nothing is listed', () => {
    expect(matchPreferredLanguage(['fr', 'es'], supported)).toBeNull();
    expect(matchPreferredLanguage([], supported)).toBeNull();
  });
});

describe('parseAcceptLanguage', () => {
  it('lists the languages of the header', () => {
    expect(parseAcceptLanguage('de-AT,de;q=0.9,en;q=0.8')).toEqual(['de-AT', 'de', 'en']);
  });

  it('orders by quality, keeping the written order among equals', () => {
    expect(parseAcceptLanguage('en;q=0.5, de;q=0.9, fr, es')).toEqual(['fr', 'es', 'de', 'en']);
  });

  it('leaves out the wildcard and anything with quality 0', () => {
    expect(parseAcceptLanguage('de, *;q=0.5, en;q=0')).toEqual(['de']);
  });

  it('tolerates spaces, an unreadable quality and an empty header', () => {
    expect(parseAcceptLanguage(' de ; q=0.9 , en ; q=abc ')).toEqual(['en', 'de']);
    expect(parseAcceptLanguage('')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });
});
