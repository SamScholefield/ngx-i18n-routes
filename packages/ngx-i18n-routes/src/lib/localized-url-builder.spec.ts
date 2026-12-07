import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { createLocalizedRouting } from './create-localized-routing';
import { RouteSegmentDictionary } from './localized-routing-config';
import { buildLocalizedUrlTree } from './localized-url-builder';

type L = 'en' | 'de';

const dictionary = {
  users: { en: 'users', de: 'benutzer' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<L>;

const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
  persistence: false,
});

@Component({ template: '' })
class Page {}

/** Navigates the real router to `url`, then rebuilds that URL in `language`. */
async function respell(url: string, language: L): Promise<string> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        routing.route('users', {
          children: [
            { path: '', pathMatch: 'full', component: Page },
            routing.route('detail', { children: [{ path: ':id', component: Page }] }),
          ],
        }),
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  expect(await router.navigateByUrl(url)).toBe(true);
  return router.serializeUrl(buildLocalizedUrlTree(router, language, dictionary));
}

describe('buildLocalizedUrlTree', () => {
  it('re-spells translatable levels and passes parameter values through', async () => {
    expect(await respell('/users/detail/42', 'de')).toBe('/benutzer/details/42');
  });

  it('keeps the query parameters and the fragment', async () => {
    expect(await respell('/users/detail/42?tab=a#top', 'de')).toBe(
      '/benutzer/details/42?tab=a#top',
    );
  });

  it('keeps matrix parameters on a parameter segment', async () => {
    expect(await respell('/users/detail/42;v=1', 'de')).toBe('/benutzer/details/42;v=1');
  });

  it('keeps matrix parameters on a translated segment', async () => {
    expect(await respell('/users;f=x/detail/42', 'de')).toBe('/benutzer;f=x/details/42');
  });

  it('round-trips matrix parameters back to the other language', async () => {
    expect(await respell('/benutzer;f=x/details/42;v=1', 'en')).toBe('/users;f=x/detail/42;v=1');
  });
});
