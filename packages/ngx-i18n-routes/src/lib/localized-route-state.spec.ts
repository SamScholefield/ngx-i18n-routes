import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, expectTypeOf, it } from 'vitest';

import { bootTestApp, settled, TestAppOptions } from '../testing/localized-test-app';

describe('routing.injectRouteState()', () => {
  beforeEach(() => localStorage.clear());

  async function boot(startUrl: string, setup: TestAppOptions['setup'] = {}) {
    const app = await bootTestApp({ startUrl, setup });
    const routeState = TestBed.runInInjectionContext(() => app.routing.injectRouteState());
    return { ...app, routeState };
  }

  describe('activeTokens()', () => {
    it('lists the tokens of the matched route, outermost first, whatever the spelling', async () => {
      const { routeState } = await boot('/benutzer/details/42');

      expect(routeState.activeTokens()).toEqual(['users', 'detail']);
    });

    it('is empty on a page with no localized level', async () => {
      const { routeState } = await boot('/');

      expect(routeState.activeTokens()).toEqual([]);
    });

    it('follows navigation', async () => {
      const { routeState, router } = await boot('/users/all');
      expect(routeState.activeTokens()).toEqual(['users', 'all']);

      await router.navigateByUrl('/users/detail/7');
      await settled(router);

      expect(routeState.activeTokens()).toEqual(['users', 'detail']);
    });

    it('is right when first read after the app has navigated', async () => {
      const app = await bootTestApp({ startUrl: '/users/all' });
      await app.router.navigateByUrl('/users/detail/7');
      await settled(app.router);

      const routeState = TestBed.runInInjectionContext(() => app.routing.injectRouteState());

      expect(routeState.activeTokens()).toEqual(['users', 'detail']);
    });

    it("does not change on a language switch under 'replace'", async () => {
      const { routeState, language, location } = await boot('/users/all');
      const before = routeState.activeTokens();

      language.set('de');

      expect(location.path()).toBe('/benutzer/alle');
      expect(routeState.activeTokens()).toBe(before);
    });

    it("does not change on a language switch under 'navigate', though the router navigates", async () => {
      const { routeState, language, router } = await boot('/users/all', {
        languageChangeStrategy: 'navigate',
      });
      const before = routeState.activeTokens();

      language.set('de');
      await settled(router);

      expect(router.url).toBe('/benutzer/alle');
      expect(routeState.activeTokens()).toBe(before);
    });

    it('is typed with the token names of the dictionary', async () => {
      const { routeState } = await boot('/');

      expectTypeOf(routeState.activeTokens()).toEqualTypeOf<
        readonly ('users' | 'all' | 'detail')[]
      >();
    });
  });

  describe('isActive()', () => {
    it('is true for the tokens the matched route starts with', async () => {
      const { routeState } = await boot('/benutzer/details/42');

      expect(routeState.isActive('users')).toBe(true);
      expect(routeState.isActive('users', 'detail')).toBe(true);
    });

    it('is false for another branch, a deeper path, or tokens out of order', async () => {
      const { routeState } = await boot('/benutzer/details/42');

      expect(routeState.isActive('users', 'all')).toBe(false);
      expect(routeState.isActive('detail')).toBe(false);
      expect(routeState.isActive('users', 'detail', 'all')).toBe(false);
    });

    it('stays true across a language switch, where routerLinkActive goes stale', async () => {
      const { routeState, language, router, location } = await boot('/users/all');

      language.set('de');

      expect(location.path()).toBe('/benutzer/alle');
      expect(router.url).toBe('/users/all'); // what routerLinkActive compares against
      expect(routeState.isActive('users')).toBe(true);
    });

    it('accepts only token names of the dictionary', async () => {
      const { routeState } = await boot('/');

      // @ts-expect-error 'usres' is not a token of the dictionary
      expect(routeState.isActive('usres')).toBe(false);
    });
  });
});
