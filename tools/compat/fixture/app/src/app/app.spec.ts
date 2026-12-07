/**
 * The consumer's view of the package: every import of the library here and in
 * the app comes from the installed tarball, never from the library's source.
 */

import { Location } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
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
async function startAt(startUrl: string): Promise<RunningApp> {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${startUrl}` },
      },
    ],
  });

  const fixture = TestBed.createComponent(App);
  const router = TestBed.inject(Router);

  const settle = async () => {
    do {
      await new Promise((resolve) => setTimeout(resolve));
    } while (router.currentNavigation() !== null);
    await fixture.whenStable();
  };

  router.initialNavigation();
  await settle();

  return { fixture, location: TestBed.inject(Location), page: fixture.nativeElement, settle };
}

function hrefOf(page: HTMLElement, selector: string): string | null | undefined {
  return page.querySelector(selector)?.getAttribute('href');
}

describe('an app that installed the package', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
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
