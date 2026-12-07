import { describe, expect, it } from 'vitest';

import { createLocalizedRouting } from './create-localized-routing';
import { RouteSegmentDictionary } from './localized-routing-config';

const dictionary = {
  users: { en: 'users', de: 'benutzer' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<'en' | 'de'>;

describe('createLocalizedRouting', () => {
  const routing = createLocalizedRouting({ supportedLanguages: ['en', 'de'], dictionary });

  it('defaults defaultLanguage to the first supported language', () => {
    expect(routing.config.defaultLanguage).toBe('en');
  });

  it('honours an explicit defaultLanguage', () => {
    const r = createLocalizedRouting({
      supportedLanguages: ['en', 'de'],
      defaultLanguage: 'de',
      dictionary,
    });
    expect(r.config.defaultLanguage).toBe('de');
  });

  it('defaults persistence + syncDocumentLang + languageChangeStrategy', () => {
    expect(routing.config.persistence).toEqual({ key: 'ngx-i18n-routes:lang' });
    expect(routing.config.syncDocumentLang).toBe(true);
    expect(routing.config.languageChangeStrategy).toBe('replace');
  });

  it('honours an explicit languageChangeStrategy', () => {
    const r = createLocalizedRouting({
      supportedLanguages: ['en', 'de'],
      dictionary,
      languageChangeStrategy: 'navigate',
    });
    expect(r.config.languageChangeStrategy).toBe('navigate');
  });

  it('route() derives the matcher + i18nToken from the token (written once)', () => {
    const r = routing.route('users', {
      data: { feature: 'users', titleKey: 'users.title' },
      loadChildren: () => Promise.resolve([]),
    });
    expect(typeof r.matcher).toBe('function');
    expect(r.data).toEqual({ feature: 'users', titleKey: 'users.title', i18nToken: 'users' });
    expect(r.loadChildren).toBeDefined();
  });

  it('route() works with no route argument', () => {
    const r = routing.route('detail');
    expect(r.data).toEqual({ i18nToken: 'detail' });
    expect(typeof r.matcher).toBe('function');
  });

  it('route() derives a matcher that accepts any language spelling of the token', () => {
    const matcher = routing.route('users').matcher;
    const match = (path: string) =>
      matcher?.([{ path }] as never, null as never, null as never);
    expect(match('users')?.consumed.length).toBe(1); // canonical
    expect(match('benutzer')?.consumed.length).toBe(1); // German spelling
    expect(match('xyz')).toBeNull();
  });
});
