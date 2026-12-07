import { Location } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NavigationEnd,
  NavigationStart,
  provideRouter,
  Route,
  Router,
  Routes,
  withHashLocation,
} from '@angular/router';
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
  /** Routes of the app's own, placed ahead of the localized ones. */
  readonly routesFirst?: Routes;
  /** Guards, resolvers and the like for the two localized pages. */
  readonly page?: Pick<Route, 'canActivate' | 'resolve' | 'runGuardsAndResolvers'>;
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
          ...(options.routesFirst ?? []),
          routing.route('users', {
            children: [
              routing.route('all', { component: Page, ...options.page }),
              routing.route('detail', {
                children: [{ path: ':id', component: Page, ...options.page }],
              }),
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

/**
 * Records promise rejections that nothing handled, as the runtime reports
 * them, until `stop()` is called.
 */
function watchUnhandledRejections() {
  // The tests run in Node.js, whose types this project does not load.
  type Listener = (reason: unknown) => void;
  const runtime = (
    globalThis as unknown as {
      process: Record<'on' | 'off', (event: 'unhandledRejection', listener: Listener) => void>;
    }
  ).process;

  const reasons: unknown[] = [];
  const record: Listener = (reason) => reasons.push(reason);
  runtime.on('unhandledRejection', record);
  return { reasons, stop: () => runtime.off('unhandledRejection', record) };
}

/** Resolves in a later task: by then the runtime has reported what the current one left unhandled. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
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

    // The README states both as the cost of 'navigate' and the way out of it.
    it("'navigate' runs the guards and resolvers of the page again, though its own segment is the same", async () => {
      const runs = { guard: 0, resolver: 0 };
      const { router, language } = await boot({
        startUrl: '/users/detail/42',
        strategy: 'navigate',
        page: {
          canActivate: [() => (runs.guard++, true)],
          resolve: { data: () => runs.resolver++ },
        },
      });
      expect(runs).toEqual({ guard: 1, resolver: 1 });

      language.set('de');
      await settled(router);

      // Angular's default counts the re-spelled parents (`users`, `detail`) as a change.
      expect(router.url).toBe('/benutzer/details/42');
      expect(runs).toEqual({ guard: 2, resolver: 2 });
    });

    it("'navigate' leaves a parameter route alone when it sets runGuardsAndResolvers: 'pathParamsChange'", async () => {
      const runs = { guard: 0, resolver: 0 };
      const { router, language } = await boot({
        startUrl: '/users/detail/42',
        strategy: 'navigate',
        page: {
          runGuardsAndResolvers: 'pathParamsChange',
          canActivate: [() => (runs.guard++, true)],
          resolve: { data: () => runs.resolver++ },
        },
      });

      language.set('de');
      await settled(router);

      expect(router.url).toBe('/benutzer/details/42');
      expect(runs).toEqual({ guard: 1, resolver: 1 });
    });
  });

  describe("under 'navigate', the router and the address bar agree", () => {
    it('after a navigation written with canonical tokens while another language is active', async () => {
      const { router, location } = await boot({ startUrl: '/benutzer/alle', strategy: 'navigate' });

      await router.navigateByUrl('/users/detail/42?tab=a#top');
      await settled(router);

      expect(location.path(true)).toBe('/benutzer/details/42?tab=a#top');
      expect(router.url).toBe('/benutzer/details/42?tab=a#top');
    });

    it('after a deep link in one language while another language is stored', async () => {
      const { router, location } = await boot({
        startUrl: '/benutzer/alle',
        stored: 'en',
        strategy: 'navigate',
      });

      expect(location.path()).toBe('/users/all');
      expect(router.url).toBe('/users/all');
    });

    it('after Back into a history entry that is in another language', async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
      });
      await router.navigateByUrl('/users/detail/42');
      language.set('de'); // the detail entry becomes /benutzer/details/42
      await settled(router);

      location.back(); // the first entry was written as /users/all
      await settled(router);

      expect(location.path()).toBe('/benutzer/alle');
      expect(router.url).toBe('/benutzer/alle');

      location.forward(); // re-spelling replaced the entry, so Forward still works
      await settled(router);

      expect(location.path()).toBe('/benutzer/details/42');
      expect(router.url).toBe('/benutzer/details/42');
    });

    it('without adding a history entry for the re-spelling', async () => {
      const { router, location } = await boot({ startUrl: '/benutzer/alle', strategy: 'navigate' });
      await router.navigateByUrl('/users/detail/42');
      await settled(router);

      location.back();
      await settled(router);

      expect(location.path()).toBe('/benutzer/alle');
    });

    it('after two quick switches, in the language chosen last', async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
      });

      language.set('de');
      language.set('en'); // before the first re-spelling has landed
      await settled(router);

      expect(location.path()).toBe('/users/all');
      expect(router.url).toBe('/users/all');
    });

    it('after a switch made while a navigation is under way, which still lands', async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
      });

      const navigation = router.navigateByUrl('/users/detail/42');
      language.set('de'); // before that navigation has landed

      expect(await navigation).toBe(true);
      await settled(router);
      expect(location.path()).toBe('/benutzer/details/42');
      expect(router.url).toBe('/benutzer/details/42');
    });

    it("after a switch made from the app's own NavigationEnd handler", async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
      });
      // Subscribed after the library, so the library has already handled the event.
      router.events.subscribe((event) => {
        if (event instanceof NavigationEnd && event.url === '/users/detail/42') {
          language.set('de');
        }
      });

      await router.navigateByUrl('/users/detail/42');
      await settled(router);

      expect(location.path()).toBe('/benutzer/details/42');
      expect(router.url).toBe('/benutzer/details/42');
    });

    it('after a switch made during a navigation that a guard then rejects', async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
        routesFirst: [{ path: 'private', canActivate: [() => false], component: Page }],
      });

      const navigation = router.navigateByUrl('/private');
      language.set('de'); // before the guard has answered

      expect(await navigation).toBe(false);
      await settled(router);
      // The visitor stays where they were, and that page is re-spelled.
      expect(location.path()).toBe('/benutzer/alle');
      expect(router.url).toBe('/benutzer/alle');
    });

    it('after a switch made during a navigation that then fails', async () => {
      const failing = () => {
        throw new Error('resolver failed');
      };
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
        routesFirst: [{ path: 'broken', resolve: { data: failing }, component: Page }],
      });

      const navigation = router.navigateByUrl('/broken');
      language.set('de'); // before the resolver has run

      await expect(navigation).rejects.toThrow('resolver failed');
      await settled(router);
      expect(location.path()).toBe('/benutzer/alle');
      expect(router.url).toBe('/benutzer/alle');
    });

    it('and settle, even when the app redirects the re-spelled URL straight back', async () => {
      const { router, location } = await boot({
        startUrl: '/',
        stored: 'de',
        strategy: 'navigate',
        routesFirst: [{ path: 'benutzer/alle', redirectTo: '/users/all' }],
      });
      let navigationsEnded = 0;
      router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          navigationsEnded++;
        }
      });

      await router.navigateByUrl('/users/all');
      // Long enough for a runaway loop to show, without waiting on it forever.
      for (let turn = 0; turn < 25; turn++) {
        await new Promise((resolve) => setTimeout(resolve));
      }

      expect(navigationsEnded).toBe(2); // the navigation itself, and one attempt to re-spell it
      expect(router.url).toBe('/users/all');
      expect(location.path()).toBe('/users/all');
    });

    it('and settle, even when a guard rejects the re-spelled URL', async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
        // The app refuses the German spelling of this page.
        routesFirst: [
          {
            path: 'benutzer',
            canActivate: [() => false],
            children: [{ path: '**', component: Page }],
          },
        ],
      });
      let navigationsStarted = 0;
      router.events.subscribe((event) => {
        if (event instanceof NavigationStart) {
          navigationsStarted++;
        }
      });

      language.set('de');
      // Long enough for a runaway loop to show, without waiting on it forever.
      for (let turn = 0; turn < 25; turn++) {
        await new Promise((resolve) => setTimeout(resolve));
      }

      expect(navigationsStarted).toBe(1); // one attempt to re-spell, not repeated
      expect(router.url).toBe('/users/all');
      expect(location.path()).toBe('/users/all');
    });
  });

  // The app does not start the re-spelling navigation and holds no promise for
  // it, so the library has to deal with its failure.
  describe("under 'navigate', a re-spelling that fails with an error", () => {
    const failure = new Error('resolver failed');
    const failing = () => {
      throw failure;
    };

    it("goes to the app's ErrorHandler, not to an unhandled rejection, after a language switch", async () => {
      const { router, location, language } = await boot({
        startUrl: '/users/all',
        strategy: 'navigate',
        // A route of the app's own takes the German URL, and its resolver fails.
        routesFirst: [{ path: 'benutzer/alle', resolve: { data: failing }, component: Page }],
      });
      const handleError = vi
        .spyOn(TestBed.inject(ErrorHandler), 'handleError')
        .mockImplementation(() => undefined);
      const unhandled = watchUnhandledRejections();

      language.set('de');
      await settled(router);
      await nextTask();
      unhandled.stop();

      expect(unhandled.reasons).toEqual([]);
      expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
      // The visitor stays on the page, in its old spelling.
      expect(router.url).toBe('/users/all');
      expect(location.path()).toBe('/users/all');
    });

    it('goes there too when the re-spelling follows a navigation', async () => {
      const { router, location } = await boot({
        startUrl: '/',
        strategy: 'navigate',
        // English is active, so a German link is re-spelled to /users/all,
        // which a route of the app's own takes, and its resolver fails.
        routesFirst: [{ path: 'users/all', resolve: { data: failing }, component: Page }],
      });
      const handleError = vi
        .spyOn(TestBed.inject(ErrorHandler), 'handleError')
        .mockImplementation(() => undefined);
      const unhandled = watchUnhandledRejections();

      await router.navigateByUrl('/benutzer/alle');
      await settled(router);
      await nextTask();
      unhandled.stop();

      expect(unhandled.reasons).toEqual([]);
      expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
      expect(router.url).toBe('/benutzer/alle');
      expect(location.path()).toBe('/benutzer/alle');
    });
  });
});
