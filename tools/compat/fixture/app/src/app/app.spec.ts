/**
 * The consumer's view of the package: every import of the library here and in
 * the app comes from the installed tarball, never from the library's source.
 *
 * Every test runs twice: in an app without zone.js, which is how the library's
 * own tests and its demo run, and in an app that keeps zone.js for change
 * detection, as many existing applications do. The run without it comes first,
 * while zone.js is not loaded at all.
 */

import { Location } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import {
  EnvironmentProviders,
  NgZone,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { App } from './app';
import { appConfig } from './app.config';

interface RunningApp {
  readonly fixture: ComponentFixture<App>;
  readonly location: Location;
  readonly page: HTMLElement;
  settle(): Promise<void>;
}

/** Starts the whole app at a URL, as if it had been typed into the address bar. */
async function startAppAt(
  startUrl: string,
  changeDetection: EnvironmentProviders,
): Promise<RunningApp> {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      changeDetection,
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${startUrl}` },
      },
    ],
  });

  const fixture = TestBed.createComponent(App);
  // The page follows change detection by itself, as in a running application.
  fixture.autoDetectChanges();
  const router = TestBed.inject(Router);

  const settle = async () => {
    do {
      await new Promise((resolve) => setTimeout(resolve));
    } while (router.currentNavigation() !== null);
    await fixture.whenStable();
  };

  // Inside Angular's zone, where an application's own code runs. Without
  // zone.js this simply calls the function.
  TestBed.inject(NgZone).run(() => router.initialNavigation());
  await settle();

  return { fixture, location: TestBed.inject(Location), page: fixture.nativeElement, settle };
}

/** zone.js announces itself with a global of this name. */
function zoneJsIsLoaded(): boolean {
  return 'Zone' in globalThis;
}

function hrefOf(page: HTMLElement, selector: string): string | null | undefined {
  return page.querySelector(selector)?.getAttribute('href');
}

describe.each([
  ['without zone.js', provideZonelessChangeDetection],
  ['with zone.js', provideZoneChangeDetection],
])('an app that installed the package, %s', (_, provideChangeDetection) => {
  const usesZoneJs = provideChangeDetection === provideZoneChangeDetection;
  const startAt = (startUrl: string) => startAppAt(startUrl, provideChangeDetection());

  // zone.js changes the page it is loaded into for good, so it is loaded only
  // here, after the tests without it have run.
  beforeAll(async () => {
    if (usesZoneJs) {
      await import('zone.js');
    }
  });

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('runs with the change detection it was asked for', async () => {
    await startAt('/users/all');

    expect(zoneJsIsLoaded()).toBe(usesZoneJs);
    expect(TestBed.inject(NgZone) instanceof NgZone).toBe(usesZoneJs);
  });

  it('opens a German deep link in German', async () => {
    const { location, page } = await startAt('/benutzer/alle');

    expect(location.path()).toBe('/benutzer/alle');
    expect(page.querySelector('h1')?.textContent).toBe('Users');
    expect(document.documentElement.lang).toBe('de');
    expect(hrefOf(page, '#users-link')).toBe('/benutzer/alle');
    expect(hrefOf(page, '#first-user')).toBe('/benutzer/details/7');
  });

  it('opens an English deep link in English', async () => {
    const { location, page } = await startAt('/users/all');

    expect(location.path()).toBe('/users/all');
    expect(document.documentElement.lang).toBe('en');
    expect(hrefOf(page, '#first-user')).toBe('/users/detail/7');
  });

  it('re-spells the address and the links when the language is switched', async () => {
    const { location, page, settle } = await startAt('/users/detail/7');
    expect(page.querySelector('h1')?.textContent).toBe('User 7');

    page.querySelector<HTMLButtonElement>('button[data-language="de"]')?.click();
    await settle();

    expect(location.path()).toBe('/benutzer/details/7');
    expect(page.querySelector('h1')?.textContent).toBe('User 7');
    expect(document.documentElement.lang).toBe('de');
    expect(hrefOf(page, '#users-link')).toBe('/benutzer/alle');
  });

  it('follows a localized link to the page it names', async () => {
    const { location, page, settle } = await startAt('/benutzer/alle');

    page.querySelector<HTMLAnchorElement>('#first-user')?.click();
    await settle();

    expect(location.path()).toBe('/benutzer/details/7');
    expect(page.querySelector('h1')?.textContent).toBe('User 7');
  });
});
