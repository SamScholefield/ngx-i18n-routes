/**
 * Whole-router scenarios: a real router, a rendered outlet and Angular's
 * in-memory platform location, wired the way a consumer wires the library.
 * The per-feature specs cover each part; these cover the route shapes an
 * application brings along.
 */

import { Location } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { settled } from '../testing/localized-test-app';
import { createLocalizedRouting, LocalizedRouting } from './create-localized-routing';
import { LocalizedLanguage } from './localized-language';
import { LanguageChangeStrategy, RouteSegmentDictionary } from './localized-routing-config';

type L = 'en' | 'de';

const dictionary = {
  users: { en: 'users', de: 'benutzer' },
  all: { en: 'all', de: 'alle' },
  detail: { en: 'detail', de: 'details' },
  // A spelling outside ASCII.
  overview: { en: 'overview', de: 'übersicht' },
  // A token that is not a spelling in any language.
  helpCentre: { en: 'help', de: 'hilfe' },
} satisfies RouteSegmentDictionary<L>;

type Routing = LocalizedRouting<L, typeof dictionary>;

@Component({ template: 'list' })
class ListPage {}

@Component({ template: 'detail' })
class DetailPage {}

@Component({ template: 'overview' })
class OverviewPage {}

@Component({ template: 'help' })
class HelpPage {}

@Component({ template: 'not found' })
class NotFoundPage {}

/** `/users/all` and `/users/detail/:id`, as children of the `users` level. */
function userRoutes(routing: Routing): Routes {
  return [
    routing.route('all', { component: ListPage }),
    routing.route('detail', { children: [{ path: ':id', component: DetailPage }] }),
  ];
}

interface BootOptions {
  /** The URL in the address bar when the app starts, exactly as the browser shows it. */
  readonly startUrl: string;
  readonly routes: (routing: Routing) => Routes;
  readonly strategy?: LanguageChangeStrategy;
  /** A language choice left in storage by an earlier visit. */
  readonly stored?: L;
}

/** Starts the app on `startUrl` with a rendered outlet and waits for the initial navigation. */
async function boot(options: BootOptions) {
  const routing: Routing = createLocalizedRouting({
    supportedLanguages: ['en', 'de'],
    dictionary,
    languageChangeStrategy: options.strategy,
  });
  if (options.stored !== undefined) {
    localStorage.setItem('ngx-i18n-routes:lang', options.stored);
  }

  TestBed.configureTestingModule({
    providers: [
      provideRouter(options.routes(routing)),
      routing.provide(() => () => undefined),
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${options.startUrl}` },
      },
    ],
  });

  const harness = await RouterTestingHarness.create();
  const router = TestBed.inject(Router);
  router.initialNavigation();
  await settled(router);

  const language = TestBed.inject(LocalizedLanguage);
  const location = TestBed.inject(Location);
  return {
    router,
    location,
    language,
    /** The component the primary outlet shows. */
    page: (): Type<unknown> | undefined => {
      harness.detectChanges();
      return harness.routeDebugElement?.componentInstance?.constructor;
    },
    /** Switches language and waits for the router to come to rest. */
    switchTo: async (target: L) => {
      language.set(target);
      await settled(router);
    },
  };
}

/** The innermost activated route of the primary outlet. */
function leaf(router: Router): ActivatedRouteSnapshot {
  let route = router.routerState.snapshot.root;
  while (route.firstChild !== null) {
    route = route.firstChild;
  }
  return route;
}

const strategies: readonly LanguageChangeStrategy[] = ['replace', 'navigate'];

describe('localized routing with a real router', () => {
  beforeEach(() => localStorage.clear());

  describe('a deep link', () => {
    const routes = (routing: Routing) => [
      routing.route('users', { children: userRoutes(routing) }),
    ];

    it.each([
      ['/users/detail/42', 'en'],
      ['/benutzer/details/42', 'de'],
    ] as const)(
      'to %s renders the same page, in the language it is written in',
      async (link, expected) => {
        const { router, location, language, page } = await boot({ startUrl: link, routes });

        expect(page()).toBe(DetailPage);
        expect(leaf(router).params).toEqual({ id: '42' });
        expect(language.current()).toBe(expected);
        expect(location.path()).toBe(link);
      },
    );

    it('that mixes the spellings of two languages still renders the page', async () => {
      const { location, language, page } = await boot({ startUrl: '/users/details/42', routes });

      expect(page()).toBe(DetailPage);
      // One vote each: the URL names no language, so the browser's is used and the URL follows.
      expect(language.current()).toBe('en');
      expect(location.path()).toBe('/users/detail/42');
    });
  });

  describe.each(strategies)('lazy-loaded children, under %s', (strategy) => {
    const routes = (routing: Routing) => [
      routing.route('users', { loadChildren: () => Promise.resolve(userRoutes(routing)) }),
    ];

    it('are matched by a deep link in another language than the default', async () => {
      const { location, language, page } = await boot({
        startUrl: '/benutzer/details/42',
        routes,
        strategy,
      });

      expect(page()).toBe(DetailPage);
      expect(language.current()).toBe('de');
      expect(location.path()).toBe('/benutzer/details/42');
    });

    it('are re-spelled on a language switch, like any other level', async () => {
      const { location, page, switchTo } = await boot({
        startUrl: '/benutzer/details/42?tab=a#top',
        routes,
        strategy,
      });

      await switchTo('en');

      expect(location.path(true)).toBe('/users/detail/42?tab=a#top');
      expect(page()).toBe(DetailPage);
    });
  });

  describe('a redirect written with canonical tokens', () => {
    // `helpCentre` is the token; no language spells it that way.
    const routes = (routing: Routing) => [
      { path: '', pathMatch: 'full' as const, redirectTo: 'helpCentre' },
      routing.route('helpCentre', { component: HelpPage }),
    ];

    it.each([
      ['en', '/help'],
      ['de', '/hilfe'],
    ] as const)('lands on the page and shows the %s spelling', async (stored, expected) => {
      const { location, page } = await boot({ startUrl: '/', routes, stored });

      expect(page()).toBe(HelpPage);
      expect(location.path()).toBe(expected);
    });

    it("leaves the router on the spelled URL too under 'navigate'", async () => {
      const { router, location, page } = await boot({
        startUrl: '/',
        routes,
        stored: 'de',
        strategy: 'navigate',
      });

      expect(page()).toBe(HelpPage);
      expect(router.url).toBe('/hilfe');
      expect(location.path()).toBe('/hilfe');
    });
  });

  describe.each(strategies)('a URL that only the wildcard route matches, under %s', (strategy) => {
    const routes = (routing: Routing) => [
      routing.route('users', { children: userRoutes(routing) }),
      { path: '**', component: NotFoundPage },
    ];

    it('shows that route and is left as written', async () => {
      const { location, page } = await boot({
        startUrl: '/nowhere/at-all?x=1#y',
        routes,
        strategy,
      });

      expect(page()).toBe(NotFoundPage);
      expect(location.path(true)).toBe('/nowhere/at-all?x=1#y');
    });

    it('is left as written on a language switch', async () => {
      const { location, page, switchTo } = await boot({
        startUrl: '/nowhere/at-all?x=1#y',
        routes,
        strategy,
      });

      await switchTo('de');

      expect(location.path(true)).toBe('/nowhere/at-all?x=1#y');
      expect(page()).toBe(NotFoundPage);
    });

    it('takes a URL that differs from a spelling only in case: matching is case-sensitive', async () => {
      const { location, page } = await boot({ startUrl: '/Users/all', routes, strategy });

      expect(page()).toBe(NotFoundPage);
      expect(location.path()).toBe('/Users/all');
    });

    it('is left as written even where a segment is a known spelling', async () => {
      // `benutzer` matches the users level, but nothing below it matches, so
      // the wildcard takes the whole URL and no level of it is translatable.
      const { location, language, page, switchTo } = await boot({
        startUrl: '/benutzer/unbekannt',
        routes,
        strategy,
      });
      expect(language.current()).toBe('de');

      await switchTo('en');

      expect(page()).toBe(NotFoundPage);
      expect(location.path()).toBe('/benutzer/unbekannt');
    });
  });

  describe.each(strategies)('a spelling outside ASCII, under %s', (strategy) => {
    const routes = (routing: Routing) => [routing.route('overview', { component: OverviewPage })];
    // `/übersicht` as a browser sends it and as Angular writes it.
    const encoded = '/%C3%BCbersicht';

    it('is matched in its percent-encoded form, and names its language', async () => {
      const { location, language, page } = await boot({ startUrl: encoded, routes, strategy });

      expect(page()).toBe(OverviewPage);
      expect(language.current()).toBe('de');
      expect(location.path()).toBe(encoded);
    });

    it('survives a round trip through another language', async () => {
      const { location, page, switchTo } = await boot({ startUrl: encoded, routes, strategy });

      await switchTo('en');
      expect(location.path()).toBe('/overview');

      await switchTo('de');
      expect(location.path()).toBe(encoded);
      expect(decodeURIComponent(location.path())).toBe('/übersicht');
      expect(page()).toBe(OverviewPage);
    });
  });

  describe.each(strategies)('a parameter value that equals a spelling, under %s', (strategy) => {
    const routes = (routing: Routing) => [
      routing.route('users', { children: userRoutes(routing) }),
    ];

    it.each([
      ['a spelling of the other language', 'benutzer'],
      ['a spelling of the same language', 'users'],
      ['a token name', 'detail'],
    ])('is passed through when it is %s', async (_, id) => {
      const { router, location, page, switchTo } = await boot({
        startUrl: `/users/detail/${id}`,
        routes,
        strategy,
      });
      expect(page()).toBe(DetailPage);

      await switchTo('de');
      expect(location.path()).toBe(`/benutzer/details/${id}`);
      expect(leaf(router).params).toEqual({ id });

      await switchTo('en');
      expect(location.path()).toBe(`/users/detail/${id}`);
    });
  });

  // Decided for 1.0: a named outlet's own segments are carried along as they
  // were written. Only the primary outlet is re-spelled. The outlet's route
  // still matches every spelling of its token, as any localized route does.
  describe.each(strategies)('a named outlet, under %s', (strategy) => {
    const routes = (routing: Routing) => [
      routing.route('users', { children: userRoutes(routing) }),
      routing.route('helpCentre', { outlet: 'side', component: HelpPage }),
    ];

    /** The component the `side` outlet's route resolves to. */
    const sideComponent = (router: Router) =>
      router.routerState.snapshot.root.children.find((child) => child.outlet === 'side')?.component;

    it('survives a re-spelling of the primary outlet, with its own segment left as written', async () => {
      const { router, location, page, switchTo } = await boot({
        startUrl: '/users/all(side:help)',
        routes,
        strategy,
      });
      expect(sideComponent(router)).toBe(HelpPage);

      await switchTo('de');

      expect(location.path()).toBe('/benutzer/alle(side:help)');
      expect(page()).toBe(ListPage);
      expect(sideComponent(router)).toBe(HelpPage);
    });

    it('is matched in any spelling of its token, and that spelling is kept too', async () => {
      const { router, location, switchTo } = await boot({
        startUrl: '/benutzer/alle(side:hilfe)',
        routes,
        strategy,
      });
      expect(sideComponent(router)).toBe(HelpPage);

      await switchTo('en');

      expect(location.path()).toBe('/users/all(side:hilfe)');
      expect(sideComponent(router)).toBe(HelpPage);
    });
  });
});
