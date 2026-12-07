import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LANGUAGE_ACTIVATOR } from './language-activator';
import { LocalizedLanguage } from './localized-language';
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';

type L = 'en' | 'de';

const baseConfig: LocalizedRoutingConfig<L> = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
  dictionary: { users: { en: 'users', de: 'benutzer' } },
  persistence: false,
};

const STORAGE_KEY = 'ngx-i18n-routes:lang';
const persistedConfig: LocalizedRoutingConfig<L> = {
  ...baseConfig,
  persistence: { key: STORAGE_KEY },
};

/**
 * Creates the store the way the app does at startup: `entryUrl` is what the
 * address bar shows when the app loads.
 */
function setup(config: LocalizedRoutingConfig<L> = baseConfig, entryUrl = '/') {
  const activator = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
      { provide: LANGUAGE_ACTIVATOR, useValue: activator },
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${entryUrl}` },
      },
    ],
  });
  return { store: TestBed.inject(LocalizedLanguage), activator };
}

describe('LocalizedLanguage', () => {
  beforeEach(() => localStorage.clear());

  describe('at startup', () => {
    it('starts in the default language when the entry URL names none', () => {
      expect(setup().store.current()).toBe('en');
    });

    it('starts in the language the entry URL is written in', () => {
      expect(setup(baseConfig, '/benutzer').store.current()).toBe('de');
    });

    it('activates the starting language, once', () => {
      const { activator } = setup(baseConfig, '/benutzer');

      expect(activator.mock.calls).toEqual([['de']]);
    });
  });

  it('set() updates the signal synchronously, before it activates and emits', () => {
    const { store, activator } = setup();
    const emitted: string[] = [];
    store.changes.subscribe((l) => emitted.push(l));
    let currentAtActivateTime: string | undefined;
    activator.mockImplementation(() => (currentAtActivateTime = store.current()));

    store.set('de');

    expect(store.current()).toBe('de');
    expect(currentAtActivateTime).toBe('de'); // signal set BEFORE activator runs (no lag)
    expect(activator).toHaveBeenCalledWith('de');
    expect(emitted).toEqual(['de']);
  });

  it('set() ignores no-ops and normalizes unsupported languages to the default', () => {
    const { store, activator } = setup();
    activator.mockClear(); // the starting language was activated at startup
    store.set('en'); // already active
    store.set('fr' as L); // unsupported → default 'en' → still a no-op
    expect(activator).not.toHaveBeenCalled();
    expect(store.current()).toBe('en');
  });

  describe('remembering the choice', () => {
    it('a stored choice wins over the entry URL', () => {
      localStorage.setItem(STORAGE_KEY, 'de');

      const { store } = setup(persistedConfig, '/users'); // URL says 'en', storage says 'de'

      expect(store.current()).toBe('de');
    });

    it('a first visit stores nothing, the visitor has not chosen yet', () => {
      const { store } = setup(persistedConfig, '/benutzer'); // language taken from the entry URL

      expect(store.current()).toBe('de');
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('set() stores the chosen language', () => {
      const { store } = setup(persistedConfig);

      store.set('de');

      expect(localStorage.getItem(STORAGE_KEY)).toBe('de');
    });

    it('set() stores the active language too, without activating or emitting again', () => {
      // Arrived on a German link; nothing is stored yet.
      const { store, activator } = setup(persistedConfig, '/benutzer');
      activator.mockClear();
      const emitted: string[] = [];
      store.changes.subscribe((l) => emitted.push(l));

      store.set('de'); // the visitor confirms German in the language picker

      expect(localStorage.getItem(STORAGE_KEY)).toBe('de');
      expect(activator).not.toHaveBeenCalled();
      expect(emitted).toEqual([]);
    });

    it('stores nothing when persistence is disabled', () => {
      const { store } = setup(); // persistence: false

      store.set('de');

      expect(localStorage.length).toBe(0);
    });
  });

  describe('with a storage that throws', () => {
    const denied = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };

    afterEach(() => vi.restoreAllMocks());

    it('starts in the default language when the stored choice cannot be read', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

      expect(setup(persistedConfig).store.current()).toBe('en');
    });

    it('still starts in the entry URL language, and activates it, when reading throws', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

      const { store, activator } = setup(persistedConfig, '/benutzer');

      expect(store.current()).toBe('de');
      expect(activator).toHaveBeenCalledWith('de');
    });

    it('set() still switches, activates and emits when writing throws', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
      const { store, activator } = setup(persistedConfig);
      const emitted: string[] = [];
      store.changes.subscribe((l) => emitted.push(l));

      expect(() => store.set('de')).not.toThrow();

      expect(store.current()).toBe('de');
      expect(activator).toHaveBeenCalledWith('de');
      expect(emitted).toEqual(['de']);
    });
  });

  describe('<html lang> sync', () => {
    beforeEach(() => (document.documentElement.lang = ''));

    it('reflects the starting language onto <html lang>', () => {
      setup(baseConfig, '/benutzer');
      TestBed.tick(); // flush the sync effect

      expect(document.documentElement.lang).toBe('de');
    });

    it('updates <html lang> when the language changes via set()', () => {
      const { store } = setup();

      store.set('de');
      TestBed.tick();

      expect(document.documentElement.lang).toBe('de');
    });

    it('leaves <html lang> untouched when syncDocumentLang is false', () => {
      document.documentElement.lang = 'xx'; // sentinel
      const { store } = setup({ ...baseConfig, syncDocumentLang: false });

      store.set('de');
      TestBed.tick();

      expect(document.documentElement.lang).toBe('xx');
    });
  });

  describe("the browser's languages, when neither storage nor the entry URL names one", () => {
    afterEach(() => vi.restoreAllMocks());

    /** Makes this browser report the given list of preferred languages. */
    const browserPrefers = (...languages: string[]) =>
      vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);

    it('starts a first visit to "/" in the visitor\'s language', () => {
      browserPrefers('de-AT', 'de', 'en');

      const { store, activator } = setup(persistedConfig, '/');

      expect(store.current()).toBe('de');
      expect(activator.mock.calls).toEqual([['de']]);
    });

    it('does not store the browser language: it is not a choice', () => {
      browserPrefers('de');

      setup(persistedConfig, '/');

      expect(localStorage.length).toBe(0);
    });

    it('gives way to the language of the entry URL', () => {
      browserPrefers('de');

      expect(setup(persistedConfig, '/users').store.current()).toBe('en');
    });

    it('gives way to a stored choice', () => {
      browserPrefers('de');
      localStorage.setItem(STORAGE_KEY, 'en');

      expect(setup(persistedConfig, '/').store.current()).toBe('en');
    });

    it('falls back to the default language when the browser prefers none of ours', () => {
      browserPrefers('fr-FR', 'fr');

      expect(setup({ ...baseConfig, defaultLanguage: 'de' }, '/').store.current()).toBe('de');
    });

    it('is skipped when browserLanguageFallback is off', () => {
      browserPrefers('de');

      const { store } = setup({ ...baseConfig, browserLanguageFallback: false }, '/');

      expect(store.current()).toBe('en');
    });
  });
});
