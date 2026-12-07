import { DOCUMENT } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { inject, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LANGUAGE_ACTIVATOR } from './language-activator';
import {
  cookiePersistence,
  CookiePersistenceOptions,
  LanguagePersistence,
} from './language-persistence';
import { LocalizedLanguage } from './localized-language';
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';

type L = 'en' | 'de';

const baseConfig: LocalizedRoutingConfig<L> = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
  dictionary: { users: { en: 'users', de: 'benutzer' } },
};

/** Creates the language store with the given persistence, as the app does at startup. */
function startStore(persistence: LocalizedRoutingConfig<L>['persistence'], entryUrl = '/') {
  const activator = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: LOCALIZED_ROUTING_CONFIG, useValue: { ...baseConfig, persistence } },
      { provide: LANGUAGE_ACTIVATOR, useValue: activator },
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${entryUrl}` },
      },
    ],
  });
  return { store: TestBed.inject(LocalizedLanguage), activator };
}

/** Removes every cookie this document holds. */
function clearCookies(): void {
  for (const pair of document.cookie.split(';')) {
    const name = pair.split('=')[0].trim();
    if (name !== '') {
      document.cookie = `${name}=; Path=/; Max-Age=0`;
    }
  }
}

describe('a custom persistence', () => {
  /** An in-memory persistence, standing in for something like a user profile. */
  function inMemory(initial: string | null = null) {
    const state = { stored: initial };
    const persistence: LanguagePersistence = {
      read: vi.fn(() => state.stored),
      write: vi.fn((language: string) => {
        state.stored = language;
      }),
    };
    return { state, persistence, factory: () => persistence };
  }

  it('supplies the starting language, ahead of the entry URL', () => {
    const { factory } = inMemory('de');

    const { store } = startStore(factory, '/users');

    expect(store.current()).toBe('de');
  });

  it('receives the language the visitor switches to', () => {
    const { factory, state } = inMemory();
    const { store } = startStore(factory);

    store.set('de');

    expect(state.stored).toBe('de');
  });

  it('is not written to at startup: only a switch is a choice', () => {
    const { factory, persistence } = inMemory();

    startStore(factory, '/benutzer');

    expect(persistence.write).not.toHaveBeenCalled();
  });

  it('is created in an injection context, so it can inject what backs it', () => {
    const PROFILE_LANGUAGE = new InjectionToken<string>('PROFILE_LANGUAGE', {
      providedIn: 'root',
      factory: () => 'de',
    });

    const { store } = startStore(() => {
      const fromProfile = inject(PROFILE_LANGUAGE);
      return { read: () => fromProfile, write: () => undefined };
    });

    expect(store.current()).toBe('de');
  });

  it('is ignored when it returns something that is not a supported language', () => {
    const { factory } = inMemory('fr');

    const { store } = startStore(factory, '/benutzer');

    expect(store.current()).toBe('de'); // falls through to the entry URL
  });

  it('cannot break startup when reading throws', () => {
    const { store, activator } = startStore(
      () => ({
        read: () => {
          throw new Error('profile service is down');
        },
        write: () => undefined,
      }),
      '/benutzer',
    );

    expect(store.current()).toBe('de');
    expect(activator).toHaveBeenCalledWith('de');
  });

  it('cannot break a switch when writing throws', () => {
    const { store, activator } = startStore(() => ({
      read: () => null,
      write: () => {
        throw new Error('profile service is down');
      },
    }));

    expect(() => store.set('de')).not.toThrow();

    expect(store.current()).toBe('de');
    expect(activator).toHaveBeenLastCalledWith('de');
  });
});

describe('cookiePersistence()', () => {
  beforeEach(() => {
    localStorage.clear();
    clearCookies();
  });
  afterEach(() => {
    clearCookies();
    vi.restoreAllMocks();
  });

  describe('in the browser', () => {
    it('starts in the language the cookie holds, ahead of the entry URL', () => {
      document.cookie = 'theme=dark';
      document.cookie = 'ngx-i18n-routes-lang=de';

      const { store } = startStore(cookiePersistence(), '/users');

      expect(store.current()).toBe('de');
    });

    it('reads a cookie with a custom name', () => {
      document.cookie = 'ngx-i18n-routes-lang=en';
      document.cookie = 'site_language=de';

      const { store } = startStore(cookiePersistence({ name: 'site_language' }));

      expect(store.current()).toBe('de');
    });

    it('ignores a cookie whose name merely ends with the configured name', () => {
      document.cookie = 'other-ngx-i18n-routes-lang=de';

      const { store } = startStore(cookiePersistence());

      expect(store.current()).toBe('en');
    });

    it('stores the language the visitor switches to, and nothing in localStorage', () => {
      const { store } = startStore(cookiePersistence());

      store.set('de');

      expect(document.cookie).toContain('ngx-i18n-routes-lang=de');
      expect(localStorage.length).toBe(0);
    });

    it('stores nothing at startup', () => {
      startStore(cookiePersistence(), '/benutzer');

      expect(document.cookie).toBe('');
    });
  });

  describe('the cookie it writes', () => {
    /**
     * Creates the persistence against a stand-in document, to see the exact
     * cookie string and to choose the page's protocol.
     */
    function written(options?: CookiePersistenceOptions, protocol = 'http:') {
      const assignments: string[] = [];
      const fakeDocument = {
        location: { protocol },
        get cookie() {
          return '';
        },
        set cookie(value: string) {
          assignments.push(value);
        },
      };
      TestBed.configureTestingModule({
        providers: [{ provide: DOCUMENT, useValue: fakeDocument }],
      });
      const persistence = TestBed.runInInjectionContext(cookiePersistence(options));

      persistence.write('de');

      return assignments;
    }

    it('lasts a year, for the whole site, and is sent on same-site navigation', () => {
      expect(written()).toEqual([
        'ngx-i18n-routes-lang=de; Path=/; Max-Age=31536000; SameSite=Lax',
      ]);
    });

    it('is marked Secure when the page is served over HTTPS', () => {
      expect(written(undefined, 'https:')).toEqual([
        'ngx-i18n-routes-lang=de; Path=/; Max-Age=31536000; SameSite=Lax; Secure',
      ]);
    });

    it('takes its name, path, lifetime, SameSite, Secure and domain from the options', () => {
      expect(
        written({
          name: 'lang',
          path: '/app',
          maxAge: 3600,
          sameSite: 'Strict',
          secure: true,
          domain: 'example.com',
        }),
      ).toEqual(['lang=de; Path=/app; Max-Age=3600; SameSite=Strict; Domain=example.com; Secure']);
    });

    it('is always Secure with SameSite=None, which browsers require', () => {
      expect(written({ sameSite: 'None' })).toEqual([
        'ngx-i18n-routes-lang=de; Path=/; Max-Age=31536000; SameSite=None; Secure',
      ]);
    });

    it('can be kept off Secure explicitly, for a plain-HTTP intranet', () => {
      expect(written({ secure: false }, 'https:')).toEqual([
        'ngx-i18n-routes-lang=de; Path=/; Max-Age=31536000; SameSite=Lax',
      ]);
    });
  });
});
