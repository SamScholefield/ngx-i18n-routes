import { Location } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationStart, provideRouter, Router, withHashLocation } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createLocalizedRouting } from './create-localized-routing';
import { LocalizedLanguage } from './localized-language';
import { LanguageChangeStrategy, RouteSegmentDictionary } from './localized-routing-config';

type L = 'en' | 'de';

const STORAGE_KEY = 'ngx-i18n-routes:lang';

const dictionary = {
  users: { en: 'users', de: 'benutzer' },
  all: { en: 'all', de: 'alle' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<L>;

@Component({ template: '' })
class Page {}

interface BootOptions {
  /** The URL in the address bar when the app starts, exactly as the browser shows it. */
  readonly startUrl: string;
  readonly strategy?: LanguageChangeStrategy;
  /** Use `HashLocationStrategy` (`/#/users/all`). */
  readonly hashRouting?: boolean;
  /** The value of `<base href>`, when the app is not served from `/`. */
  readonly baseHref?: string;
  /** A language choice left in storage by an earlier visit. */
  readonly stored?: L;
}

/** Resolves once the router has no navigation in flight. */
async function settled(router: Router): Promise<void> {
  do {
    await new Promise((resolve) => setTimeout(resolve));
  } while (router.currentNavigation() !== null);
}

/**
 * Starts a real router on Angular's in-memory platform location, wired the way
 * a consumer wires it (`routing.route` + `routing.provide`), and waits for the
 * initial navigation.
 */
async function boot(options: BootOptions) {
  const routing = createLocalizedRouting({
    supportedLanguages: ['en', 'de'],
    dictionary,
    languageChangeStrategy: options.strategy,
  });
  if (options.stored !== undefined) {
    localStorage.setItem(STORAGE_KEY, options.stored);
  }

  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [
          routing.route('users', {
            children: [
              routing.route('all', { component: Page }),
              routing.route('detail', { children: [{ path: ':id', component: Page }] }),
            ],
          }),
          { path: '', pathMatch: 'full', component: Page },
        ],
        ...(options.hashRouting ? [withHashLocation()] : []),
      ),
      routing.provide(() => () => undefined),
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${options.startUrl}`, appBaseHref: options.baseHref },
      },
    ],
  });

  const router = TestBed.inject(Router);
  router.initialNavigation();
  await settled(router);

  return {
    router,
    location: TestBed.inject(Location),
    language: TestBed.inject(LocalizedLanguage),
  };
}

describe('LocalizedUrlService', () => {
  beforeEach(() => localStorage.clear());

  describe('at startup', () => {
    it('boots in the language the entry URL is written in', async () => {
      const { language, location } = await boot({ startUrl: '/benutzer/alle' });

      expect(language.current()).toBe('de');
      expect(location.path()).toBe('/benutzer/alle');
    });

    it('boots in the language of the entry URL under hash routing', async () => {
      const { language, location } = await boot({
        startUrl: '/#/benutzer/alle',
        hashRouting: true,
      });

      expect(language.current()).toBe('de');
      expect(location.path()).toBe('/benutzer/alle');
    });

    it('boots in the language of the entry URL behind a base href', async () => {
      const { language, location } = await boot({
        startUrl: '/app/benutzer/alle',
        baseHref: '/app/',
      });

      expect(language.current()).toBe('de');
      expect(location.path()).toBe('/benutzer/alle');
    });

    it('re-spells a deep link when another language is stored', async () => {
      const { language, location } = await boot({
        startUrl: '/benutzer/alle?tab=a#top',
        stored: 'en',
      });

      expect(language.current()).toBe('en');
      expect(location.path(true)).toBe('/users/all?tab=a#top');
    });
  });

  describe('after a navigation', () => {
    it('re-spells a URL that is written in another language', async () => {
      const { router, location } = await boot({ startUrl: '/benutzer/alle' });

      await router.navigateByUrl('/users/detail/42');

      expect(location.path()).toBe('/benutzer/details/42');
    });

    it.each<[string, BootOptions]>([
      ['at the root', { startUrl: '/benutzer/alle' }],
      ['behind a base href', { startUrl: '/app/benutzer/alle', baseHref: '/app/' }],
      ['under hash routing', { startUrl: '/#/benutzer/alle', hashRouting: true }],
    ])('leaves a URL that is already correct alone (%s)', async (_, options) => {
      const { router, location } = await boot(options);
      const replaceState = vi.spyOn(location, 'replaceState');

      await router.navigateByUrl('/benutzer/details/42');

      expect(location.path()).toBe('/benutzer/details/42');
      expect(replaceState).not.toHaveBeenCalled();
    });

    it('re-spells the URL under hash routing', async () => {
      const { router, location } = await boot({ startUrl: '/#/benutzer/alle', hashRouting: true });

      await router.navigateByUrl('/users/detail/42');

      expect(location.path()).toBe('/benutzer/details/42');
    });

    it('keeps a fragment that contains a question mark', async () => {
      const { router, location } = await boot({ startUrl: '/benutzer/alle' });

      await router.navigateByUrl('/users/all?tab=a#what?now');

      expect(location.path(true)).toBe('/benutzer/alle?tab=a#what?now');
    });

    it('keeps the history state of the entry it re-spells', async () => {
      const { router, location } = await boot({ startUrl: '/benutzer/alle' });

      await router.navigateByUrl('/users/detail/42', { state: { from: 'list' } });

      expect(location.path()).toBe('/benutzer/details/42');
      expect(location.getState()).toMatchObject({ from: 'list', navigationId: 2 });
    });
  });

  describe('on a language switch', () => {
    it("'replace' rewrites the address bar in place, without a navigation", async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all?tab=a#top',
        strategy: 'replace',
      });
      const navigations: NavigationStart[] = [];
      router.events.subscribe((event) => {
        if (event instanceof NavigationStart) {
          navigations.push(event);
        }
      });
      const stateBefore = location.getState();

      language.set('de');
      await settled(router);

      expect(location.path(true)).toBe('/benutzer/alle?tab=a#top');
      expect(location.getState()).toEqual(stateBefore);
      expect(navigations).toEqual([]);
    });

    it("'navigate' navigates to the re-spelled URL, replacing the history entry", async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all?tab=a#top',
        strategy: 'navigate',
      });
      const navigateByUrl = vi.spyOn(router, 'navigateByUrl');

      language.set('de');
      await settled(router);

      expect(router.url).toBe('/benutzer/alle?tab=a#top');
      expect(location.path(true)).toBe('/benutzer/alle?tab=a#top');
      expect(navigateByUrl).toHaveBeenCalledWith(expect.anything(), { replaceUrl: true });
    });
  });
});
