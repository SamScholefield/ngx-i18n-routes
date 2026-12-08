import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

import { LANGUAGE_ACTIVATOR } from './language-activator';
import { LocalizedLanguage } from './localized-language';
import { routeParam } from './localized-links';
import { LocalizedRoutePipe } from './localized-route.pipe';
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';

type TestLanguage = 'en' | 'de';

const config: LocalizedRoutingConfig<TestLanguage> = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
  dictionary: {
    users: { en: 'users', de: 'benutzer' },
    create: { en: 'create', de: 'erstellen' },
  },
  persistence: false,
};

describe('LocalizedRoutePipe', () => {
  let pipe: LocalizedRoutePipe;
  let language: LocalizedLanguage;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        LocalizedRoutePipe,
        { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
        { provide: LANGUAGE_ACTIVATOR, useValue: vi.fn() },
      ],
    });
    language = TestBed.inject(LocalizedLanguage);
    pipe = TestBed.inject(LocalizedRoutePipe);
  });

  it('translates tokens into the active language and prefixes "/"', () => {
    language.set('de');
    expect(pipe.transform(['users', 'create'])).toEqual(['/', 'benutzer', 'erstellen']);
  });

  it('passes dynamic parameter values through untouched', () => {
    language.set('de');
    expect(pipe.transform(['users', '123'])).toEqual(['/', 'benutzer', '123']);
  });

  it('re-translates when the language changes', () => {
    expect(pipe.transform(['users'])).toEqual(['/', 'users']);
    language.set('de');
    expect(pipe.transform(['users'])).toEqual(['/', 'benutzer']);
  });

  it('passes a number through untouched', () => {
    language.set('de');
    expect(pipe.transform(['users', 123])).toEqual(['/', 'benutzer', 123]);
  });

  it('passes a matrix-parameter object through', () => {
    language.set('de');
    expect(pipe.transform(['users', { sort: 'name' }])).toEqual([
      '/',
      'benutzer',
      { sort: 'name' },
    ]);
  });

  it('writes a routeParam() value as it is, even when it equals a token', () => {
    language.set('de');
    expect(pipe.transform(['users', routeParam('create')])).toEqual(['/', 'benutzer', 'create']);
  });

  // `routerLink` is usually written with a leading slash (`['/users', id]`),
  // and Angular reads one on the first entry only. The pipe reads it the same
  // way: the result is absolute either way.
  describe('a leading slash on the first entry', () => {
    it.each([
      ['an entry of its own', ['/', 'users', 'create']],
      ['the start of the first token', ['/users', 'create']],
      ['the start of a first entry that holds the whole path', ['/users/create']],
    ])('is accepted as %s', (_, commands) => {
      language.set('de');
      expect(pipe.transform(commands)).toEqual(['/', 'benutzer', 'erstellen']);
    });

    it('keeps the values of a whole path written into the first entry', () => {
      language.set('de');
      expect(pipe.transform(['/users/123', { sort: 'name' }])).toEqual([
        '/',
        'benutzer',
        '123',
        { sort: 'name' },
      ]);
    });

    it('alone links to the root', () => {
      expect(pipe.transform(['/'])).toEqual(['/']);
    });

    it('is not looked for on a later entry, which is a value', () => {
      language.set('de');
      expect(pipe.transform(['users', '/create'])).toEqual(['/', 'benutzer', '/create']);
    });

    it('is kept in a routeParam() value, which is written as it is', () => {
      language.set('de');
      expect(pipe.transform([routeParam('/users'), 'create'])).toEqual([
        '/',
        '/users',
        'erstellen',
      ]);
    });
  });

  it('gives no link for a missing command list, as routerLink does', () => {
    expect(pipe.transform(null)).toBeNull();
    expect(pipe.transform(undefined)).toBeNull();
  });

  it('returns an array for an array, so the result can be used without a null check', () => {
    const maybeMissing = null as readonly unknown[] | null;

    expectTypeOf(pipe.transform(['users'])).toEqualTypeOf<unknown[]>();
    expectTypeOf(pipe.transform(maybeMissing)).toEqualTypeOf<unknown[] | null>();
  });
});
