import { ApplicationRef, inject, Injectable, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { bootTestApp, settled, TestAppOptions } from '../testing/localized-test-app';
import { renderOnServer } from '../testing/server-render';
import { LocalizedLanguage } from './localized-language';
import {
  LocalizedRouteAnnouncement,
  LocalizedRouteAnnouncerOptions,
  provideLocalizedRouteAnnouncer,
} from './localized-route-announcer';

const STORAGE_KEY = 'ngx-i18n-routes:lang';

/** Titles a page with its route's title key and the active language. */
@Injectable()
class TranslatedTitleStrategy extends TitleStrategy {
  private readonly language = inject(LocalizedLanguage);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const key = this.buildTitle(snapshot);
    document.title = key === undefined ? '' : `${key} [${this.language.current()}]`;
  }
}

const liveRegion = () => document.querySelector('[data-ngx-i18n-routes-announcer]');

describe('provideLocalizedRouteAnnouncer()', () => {
  let originalTitle: string;

  beforeEach(() => {
    localStorage.clear();
    originalTitle = document.title;
  });
  afterEach(() => {
    document.title = originalTitle;
    vi.restoreAllMocks();
  });

  async function boot(
    startUrl: string,
    options: LocalizedRouteAnnouncerOptions = {},
    setup: TestAppOptions['setup'] = {},
  ) {
    const app = await bootTestApp({
      startUrl,
      setup,
      providers: [
        { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
        provideLocalizedRouteAnnouncer(options),
      ],
    });
    return { ...app, announced: () => announced(app.router) };
  }

  /** What the live region says once the router and the app have settled. */
  async function announced(router: Router): Promise<string | null | undefined> {
    await settled(router);
    await TestBed.inject(ApplicationRef).whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    return liveRegion()?.textContent;
  }

  it('adds one polite, atomic live region to the page', async () => {
    await boot('/users/all');

    const regions = document.querySelectorAll('[data-ngx-i18n-routes-announcer]');
    expect(regions).toHaveLength(1);
    expect(regions[0].parentElement).toBe(document.body);
    expect(regions[0].getAttribute('aria-live')).toBe('polite');
    expect(regions[0].getAttribute('aria-atomic')).toBe('true');
  });

  it('says nothing for the page the visitor arrives on', async () => {
    const { announced } = await boot('/users/all');

    expect(await announced()).toBe('');
  });

  it('announces the document title after a navigation', async () => {
    const { announced, router } = await boot('/users/all');

    await router.navigateByUrl('/users/detail/42');

    expect(await announced()).toBe('title.users.detail [en]');
  });

  it('announces the re-translated title after a language switch', async () => {
    const { announced, language } = await boot('/users/all');

    language.set('de');

    expect(await announced()).toBe('title.users.all [de]');
  });

  it("announces a switch once under 'navigate', where it also navigates", async () => {
    const texts: string[] = [];
    const { announced, language } = await boot(
      '/users/all',
      { message: ({ title }) => (texts.push(title), title) },
      { languageChangeStrategy: 'navigate' },
    );

    language.set('de');

    expect(await announced()).toBe('title.users.all [de]');
    expect(texts).toEqual(['title.users.all [de]']);
  });

  it('does not announce the re-spelling of the page the visitor arrived on', async () => {
    // A German link opened while English is stored: under 'navigate' the
    // library follows the first navigation with a second, re-spelling one.
    localStorage.setItem(STORAGE_KEY, 'en');

    const { announced, router } = await boot(
      '/benutzer/alle',
      {},
      {
        languageChangeStrategy: 'navigate',
      },
    );

    expect(await announced()).toBe('');
    expect(router.url).toBe('/users/all');
  });

  it('does not announce a jump to an anchor on the same page', async () => {
    const { announced, router } = await boot('/users/all');

    await router.navigateByUrl('/users/all#section');

    expect(await announced()).toBe('');
  });

  it('lets the application word the announcement', async () => {
    const seen: LocalizedRouteAnnouncement[] = [];
    const { announced, router, language } = await boot('/users/all', {
      message: (announcement) => {
        seen.push(announcement);
        return `Now on ${announcement.title}`;
      },
    });

    await router.navigateByUrl('/users/detail/42');
    expect(await announced()).toBe('Now on title.users.detail [en]');

    language.set('de');
    expect(await announced()).toBe('Now on title.users.detail [de]');

    expect(seen).toEqual([
      { title: 'title.users.detail [en]', language: 'en', reason: 'navigation' },
      { title: 'title.users.detail [de]', language: 'de', reason: 'language' },
    ]);
  });

  it('runs the message function in an injection context', async () => {
    const PREFIX = new InjectionToken<string>('PREFIX', {
      providedIn: 'root',
      factory: () => 'Page:',
    });
    const { announced, router } = await boot('/users/all', {
      message: ({ title }) => `${inject(PREFIX)} ${title}`,
    });

    await router.navigateByUrl('/users/detail/42');

    expect(await announced()).toBe('Page: title.users.detail [en]');
  });

  it('stays silent when the message function returns nothing', async () => {
    const { announced, router } = await boot('/users/all', { message: () => null });

    await router.navigateByUrl('/users/detail/42');

    expect(await announced()).toBe('');
  });

  it('removes its live region when the application is destroyed', async () => {
    await boot('/users/all');
    expect(liveRegion()).not.toBeNull();

    TestBed.resetTestingModule();

    expect(liveRegion()).toBeNull();
  });

  it('adds nothing to the page unless it is provided', async () => {
    await bootTestApp({ startUrl: '/users/all' });

    expect(liveRegion()).toBeNull();
  });

  it('adds nothing on the server', async () => {
    const { html } = await renderOnServer('/benutzer/alle', {
      providers: [provideLocalizedRouteAnnouncer()],
    });

    expect(html).toContain('<html lang="de">');
    expect(html).not.toContain('aria-live');
  });
});
