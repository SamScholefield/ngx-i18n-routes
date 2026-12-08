import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UrlTree } from '@angular/router';
import { beforeEach, describe, expect, expectTypeOf, it } from 'vitest';

import { bootTestApp, settled } from '../testing/localized-test-app';
import { routeParam } from './localized-links';
import { LocalizedRoutePipe } from './localized-route.pipe';

describe('routing.injectLinks()', () => {
  beforeEach(() => localStorage.clear());

  async function boot(startUrl = '/users/all') {
    const app = await bootTestApp({ startUrl });
    const links = TestBed.runInInjectionContext(() => app.routing.injectLinks());
    return { ...app, links };
  }

  describe('commands()', () => {
    it('spells the tokens in the active language, as an absolute link', async () => {
      const { links } = await boot('/benutzer/alle');

      expect(links.commands('users', 'all')).toEqual(['/', 'benutzer', 'alle']);
    });

    it('follows a language switch', async () => {
      const { links, language } = await boot();
      expect(links.commands('users', 'all')).toEqual(['/', 'users', 'all']);

      language.set('de');

      expect(links.commands('users', 'all')).toEqual(['/', 'benutzer', 'alle']);
    });

    it('passes a number through untouched', async () => {
      const { links } = await boot('/benutzer/alle');

      expect(links.commands('users', 'detail', 42)).toEqual(['/', 'benutzer', 'details', 42]);
    });

    it('writes a routeParam() value as it is, even when it equals a token', async () => {
      const { links } = await boot('/benutzer/alle');

      expect(links.commands('users', 'detail', routeParam('all'))).toEqual([
        '/',
        'benutzer',
        'details',
        'all',
      ]);
    });

    it('passes a matrix-parameter object through', async () => {
      const { links } = await boot('/benutzer/alle');

      expect(links.commands('users', 'all', { sort: 'name' })).toEqual([
        '/',
        'benutzer',
        'alle',
        { sort: 'name' },
      ]);
    });

    it('produces commands the router navigates with', async () => {
      const { links, router, location } = await boot('/benutzer/alle');

      await router.navigate(links.commands('users', 'detail', 42));

      expect(location.path()).toBe('/benutzer/details/42');
    });

    it('gives the same URL for parts written with a leading slash, as routerLink is', async () => {
      const { router } = await boot('/benutzer/alle');
      const pipe = TestBed.runInInjectionContext(() => new LocalizedRoutePipe());
      const urlOf = (commands: readonly unknown[]) =>
        router.serializeUrl(router.createUrlTree(pipe.transform(commands)));

      expect(urlOf(['/', 'users', 'all'])).toBe('/benutzer/alle');
      expect(urlOf(['/users', 'detail', 7])).toBe('/benutzer/details/7');
    });

    it('accepts only dictionary tokens as bare strings', async () => {
      const { links } = await boot();
      const idFromSomewhere = '42' as string;

      // @ts-expect-error 'usres' is not a token of the dictionary
      links.commands('usres');
      // @ts-expect-error a string that is not a token must be wrapped in routeParam()
      links.commands('users', 'detail', idFromSomewhere);
      links.commands('users', 'detail', routeParam(idFromSomewhere));

      expectTypeOf(links.commands('users')).toEqualTypeOf<unknown[]>();
    });
  });

  describe('currentUrlIn()', () => {
    it('re-spells the current page, keeping parameters, query and fragment', async () => {
      const { links, router } = await boot('/users/detail/42?tab=orders#summary');

      expectTypeOf(links.currentUrlIn('de')).toEqualTypeOf<UrlTree>();
      expect(router.serializeUrl(links.currentUrlIn('de'))).toBe(
        '/benutzer/details/42?tab=orders#summary',
      );
      expect(router.serializeUrl(links.currentUrlIn('en'))).toBe(
        '/users/detail/42?tab=orders#summary',
      );
    });

    it('accepts only the configured languages', async () => {
      const { links } = await boot();

      // @ts-expect-error 'fr' is not one of the configured languages
      links.currentUrlIn('fr');
    });

    it('follows navigation when read in a computed', async () => {
      const { links, router } = await boot('/users/all');
      const germanUrl = computed(() => router.serializeUrl(links.currentUrlIn('de')));
      expect(germanUrl()).toBe('/benutzer/alle');

      await router.navigateByUrl('/users/detail/7');
      await settled(router);

      expect(germanUrl()).toBe('/benutzer/details/7');
    });
  });
});
