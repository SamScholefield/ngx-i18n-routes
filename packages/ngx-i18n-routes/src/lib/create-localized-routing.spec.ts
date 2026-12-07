import { Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  MockInstance,
  vi,
} from 'vitest';

import { createLocalizedRouting } from './create-localized-routing';
import { LocalizedLanguage } from './localized-language';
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

  it('falls back to the browser language by default, and lets it be turned off', () => {
    expect(routing.config.browserLanguageFallback).toBe(true);

    const r = createLocalizedRouting({
      supportedLanguages: ['en', 'de'],
      dictionary,
      browserLanguageFallback: false,
    });
    expect(r.config.browserLanguageFallback).toBe(false);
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
    const match = (path: string) => matcher?.([{ path }] as never, null as never, null as never);
    expect(match('users')?.consumed.length).toBe(1); // canonical
    expect(match('benutzer')?.consumed.length).toBe(1); // German spelling
    expect(match('xyz')).toBeNull();
  });

  describe('token names', () => {
    it('are the only strings route() accepts', () => {
      expectTypeOf(routing.route).parameter(0).toEqualTypeOf<'users' | 'detail'>();
      // @ts-expect-error 'usres' is not a token of the dictionary
      routing.route('usres');
    });

    it('stay exact for a dictionary passed inline', () => {
      const inline = createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: { home: { en: 'home', de: 'start' } },
      });

      expectTypeOf(inline.route).parameter(0).toEqualTypeOf<'home'>();
    });

    it('are widened to any string by an annotated dictionary, as the README warns', () => {
      const annotated: RouteSegmentDictionary<'en' | 'de'> = dictionary;
      const widened = createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: annotated,
      });

      // Nothing checks the token any more: a misspelling compiles.
      expectTypeOf(widened.route).parameter(0).toEqualTypeOf<string>();
    });
  });

  describe('injectLanguage()', () => {
    beforeEach(() => {
      localStorage.clear();
      TestBed.configureTestingModule({ providers: [routing.provide(() => () => undefined)] });
    });

    it('returns the language store', () => {
      const language = TestBed.runInInjectionContext(() => routing.injectLanguage());

      expect(language).toBe(TestBed.inject(LocalizedLanguage));
    });

    it('types the store with the configured languages', () => {
      const language = TestBed.runInInjectionContext(() => routing.injectLanguage());

      expectTypeOf(language.current).toEqualTypeOf<Signal<'en' | 'de'>>();
      expectTypeOf(language.supported).toEqualTypeOf<readonly ('en' | 'de')[]>();
      expectTypeOf(language.changes).toEqualTypeOf<Observable<'en' | 'de'>>();
      expectTypeOf(language.set).parameter(0).toEqualTypeOf<'en' | 'de'>();
      // @ts-expect-error 'fr' is not one of the configured languages
      language.set('fr');
    });

    it('leaves a plain inject(LocalizedLanguage) usable without a type argument', () => {
      const language = TestBed.inject(LocalizedLanguage);

      expectTypeOf(language).toEqualTypeOf<LocalizedLanguage<string>>();
      expectTypeOf(language.current).toEqualTypeOf<Signal<string>>();
      language.set('de'); // any string compiles here
      expect(language.current()).toBe('de');
    });
  });

  describe('config validation', () => {
    type Dictionary = RouteSegmentDictionary<'en' | 'de'>;
    let warn: MockInstance<typeof console.warn>;

    /** Every warning logged so far, one string per call. */
    const warnings = () => warn.mock.calls.map((call) => String(call[0]));

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it('throws when supportedLanguages is empty', () => {
      expect(() => createLocalizedRouting({ supportedLanguages: [], dictionary: {} })).toThrowError(
        /\[ngx-i18n-routes\] supportedLanguages is empty/,
      );
    });

    it('throws when defaultLanguage is not one of the supported languages', () => {
      expect(() =>
        createLocalizedRouting({
          supportedLanguages: ['en', 'de'],
          defaultLanguage: 'fr' as 'en',
          dictionary,
        }),
      ).toThrowError(
        /\[ngx-i18n-routes\] defaultLanguage "fr" is not in supportedLanguages \("en", "de"\)/,
      );
    });

    it('says nothing about a valid config', () => {
      createLocalizedRouting({ supportedLanguages: ['en', 'de'], dictionary });

      expect(warnings()).toEqual([]);
    });

    it('warns when a token has no spelling for a supported language', () => {
      createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: { users: { en: 'users' } } as unknown as Dictionary,
      });

      expect(warnings()).toHaveLength(1);
      expect(warnings()[0]).toMatch(/\[ngx-i18n-routes\] Token "users" has no spelling for "de"/);
    });

    it('warns when a spelling is empty', () => {
      createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: { users: { en: 'users', de: '' } },
      });

      expect(warnings()).toHaveLength(1);
      expect(warnings()[0]).toMatch(
        /\[ngx-i18n-routes\] Token "users" has an empty spelling for "de"/,
      );
    });

    it.each(['/', '?', '#', ';'])('warns when a spelling contains "%s"', (character) => {
      const spelling = `be${character}nutzer`;
      createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: { users: { en: 'users', de: spelling } },
      });

      expect(warnings()).toHaveLength(1);
      expect(warnings()[0]).toContain(
        `[ngx-i18n-routes] Token "users" is spelled "${spelling}" for "de", which contains "${character}"`,
      );
    });

    it('warns when the persistence key is empty', () => {
      createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary,
        persistence: { key: '' },
      });

      expect(warnings()).toHaveLength(1);
      expect(warnings()[0]).toMatch(/\[ngx-i18n-routes\] persistence\.key is an empty string/);
    });

    it('reports every problem, one warning each', () => {
      createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: {
          users: { en: 'users' },
          detail: { en: 'de/tail', de: '' },
        } as unknown as Dictionary,
      });

      expect(warnings()).toHaveLength(3);
    });

    it('does not warn in a production build, but still throws', () => {
      vi.stubGlobal('ngDevMode', false);

      createLocalizedRouting({
        supportedLanguages: ['en', 'de'],
        dictionary: { users: { en: 'users', de: '' } },
      });
      expect(warnings()).toEqual([]);

      expect(() => createLocalizedRouting({ supportedLanguages: [], dictionary: {} })).toThrowError(
        /supportedLanguages is empty/,
      );
    });
  });
});
