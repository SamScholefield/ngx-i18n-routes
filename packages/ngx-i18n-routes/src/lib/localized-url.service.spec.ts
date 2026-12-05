import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { LocalizedLanguage } from './localized-language';
import {
  LanguageChangeStrategy,
  LOCALIZED_ROUTING_CONFIG,
  LocalizedRoutingConfig,
} from './localized-routing-config';
import { LocalizedUrlService } from './localized-url.service';

type L = 'en' | 'de';

// Minimal Router stub: enough for buildLocalizedUrlTree + the two strategy paths.
function fakeRouter() {
  return {
    events: new Subject<unknown>(),
    routerState: { snapshot: { root: { url: [], firstChild: null } } },
    url: '/users',
    parseUrl: () => ({ queryParams: {}, fragment: null }),
    createUrlTree: () => ({ tree: true }),
    serializeUrl: () => '/benutzer',
    navigateByUrl: vi.fn(),
  };
}

function setup(strategy: LanguageChangeStrategy) {
  const router = fakeRouter();
  const location = { replaceState: vi.fn() };
  const changes = new Subject<string>();
  const config: LocalizedRoutingConfig<L> = {
    supportedLanguages: ['en', 'de'],
    defaultLanguage: 'en',
    dictionary: { users: { en: 'users', de: 'benutzer' } },
    languageChangeStrategy: strategy,
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: router },
      { provide: Location, useValue: location },
      { provide: LocalizedLanguage, useValue: { changes, current: () => 'de' } },
      { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
    ],
  });

  TestBed.inject(LocalizedUrlService).startSynchronizingUrlWithLanguage();
  return { router, location, changes };
}

describe('LocalizedUrlService — languageChangeStrategy', () => {
  it("'navigate' navigates to the re-spelled URL with replaceUrl, no replaceState", () => {
    const { router, location, changes } = setup('navigate');
    changes.next('de');
    expect(router.navigateByUrl).toHaveBeenCalledWith(expect.anything(), { replaceUrl: true });
    expect(location.replaceState).not.toHaveBeenCalled();
  });

  it("'replace' rewrites the bar in place, without navigating", () => {
    const { router, location, changes } = setup('replace');
    changes.next('de');
    expect(location.replaceState).toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
