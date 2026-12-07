import { inject, Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { bootTestApp, settled, TestAppOptions } from '../testing/localized-test-app';
import { LocalizedLanguage } from './localized-language';

/**
 * The pattern the library supports: the route `title` holds a translation key
 * and the application's title strategy translates it. Here "translating" is
 * tagging the key with the active language.
 */
@Injectable()
class TranslatedTitleStrategy extends TitleStrategy {
  private readonly language = inject(LocalizedLanguage);
  readonly snapshots: RouterStateSnapshot[] = [];

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.snapshots.push(snapshot);
    const key = this.buildTitle(snapshot);
    document.title = key === undefined ? '' : `${key} [${this.language.current()}]`;
  }
}

describe('the page title on a language switch', () => {
  let originalTitle: string;

  beforeEach(() => {
    localStorage.clear();
    originalTitle = document.title;
  });
  afterEach(() => (document.title = originalTitle));

  async function boot(startUrl: string, setup: TestAppOptions['setup'] = {}) {
    const app = await bootTestApp({
      startUrl,
      setup,
      providers: [{ provide: TitleStrategy, useClass: TranslatedTitleStrategy }],
    });
    const strategy = TestBed.inject(TitleStrategy) as TranslatedTitleStrategy;
    return { ...app, strategy };
  }

  it("is refreshed through the app's TitleStrategy under 'replace', where nothing navigates", async () => {
    const { language } = await boot('/users/all');
    expect(document.title).toBe('title.users.all [en]');

    language.set('de');

    expect(document.title).toBe('title.users.all [de]');
  });

  it('hands the strategy the snapshot of the page the router is on', async () => {
    const { language, router, strategy } = await boot('/users/detail/42');
    const callsBefore = strategy.snapshots.length;

    language.set('de');

    expect(strategy.snapshots.length).toBe(callsBefore + 1);
    expect(strategy.snapshots.at(-1)).toBe(router.routerState.snapshot);
  });

  it("is refreshed under 'navigate' too, also on a page whose URL does not change", async () => {
    const { language, router } = await boot('/', { languageChangeStrategy: 'navigate' });
    expect(document.title).toBe('title.home [en]');

    language.set('de');
    await settled(router);

    expect(document.title).toBe('title.home [de]');
  });

  it('is left alone when the language does not change', async () => {
    const { language, strategy } = await boot('/users/all');
    const callsBefore = strategy.snapshots.length;

    language.set('en');

    expect(strategy.snapshots.length).toBe(callsBefore);
  });
});
