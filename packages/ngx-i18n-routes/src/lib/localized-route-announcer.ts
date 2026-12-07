/**
 * localized-route-announcer.ts
 * ---------------------------------------------------------------------------
 * Tells screen-reader users that the page changed.
 *
 * A single-page app swaps content without a page load, so a navigation is
 * silent to assistive tech; and a language switch under the default
 * `'replace'` strategy is not even a navigation. This opt-in provider adds a
 * polite live region and writes the page title into it after each of the two.
 *
 * It is a separate provider function so an app that does not use it does not
 * ship it. Browser only; it needs nothing beyond `@angular/core`,
 * `@angular/common` and `@angular/router`.
 * ---------------------------------------------------------------------------
 */

import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  DestroyRef,
  EnvironmentInjector,
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideAppInitializer,
  runInInjectionContext,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { LocalizedLanguage } from './localized-language';
import { LOCALIZED_ROUTING_CONFIG } from './localized-routing-config';
import { buildLocalizedUrlTree } from './localized-url-builder';

/** What is about to be announced, handed to a custom `message` function. */
export interface LocalizedRouteAnnouncement {
  /** The document title at the moment of the announcement. */
  readonly title: string;
  /** The active language. */
  readonly language: string;
  /** What happened: the router went to another page, or the language was switched. */
  readonly reason: 'navigation' | 'language';
}

/** Options for {@link provideLocalizedRouteAnnouncer}. */
export interface LocalizedRouteAnnouncerOptions {
  /**
   * Words the announcement. By default the document title is announced as it
   * is. Return an empty string, `null` or `undefined` to say nothing.
   *
   * It runs in an injection context, so it can `inject()` your i18n service.
   */
  readonly message?: (announcement: LocalizedRouteAnnouncement) => string | null | undefined;
}

/**
 * How long an announcement waits for the application to become stable. The
 * wait lets a title that is translated asynchronously arrive first; the limit
 * keeps an application that never becomes stable from staying silent.
 */
const STABILITY_TIMEOUT_MS = 3000;

/**
 * Announces page changes to assistive tech: after each navigation to another
 * page, and after each language switch, the document title is written into a
 * polite live region.
 *
 * - The page the visitor arrives on is not announced; the browser's own page
 *   load is. Neither is a re-spelling of the current page, nor a jump to an
 *   anchor on it.
 * - The announcement waits until the application is stable, so a title that
 *   your `TitleStrategy` translates after the translation file has loaded is
 *   announced in the new language.
 * - Nothing is rendered on the server.
 *
 * @example
 * providers: [
 *   routing.provide(...),
 *   provideLocalizedRouteAnnouncer(),
 * ]
 */
export function provideLocalizedRouteAnnouncer(
  options: LocalizedRouteAnnouncerOptions = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([provideAppInitializer(() => startAnnouncing(options))]);
}

function startAnnouncing(options: LocalizedRouteAnnouncerOptions): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return;
  }
  const document = inject(DOCUMENT);
  const router = inject(Router);
  const language = inject(LocalizedLanguage);
  const config = inject(LOCALIZED_ROUTING_CONFIG);
  const applicationRef = inject(ApplicationRef);
  const injector = inject(EnvironmentInjector);
  const destroyRef = inject(DestroyRef);

  const region = createLiveRegion(document);
  let latestRequest = 0;
  destroyRef.onDestroy(() => {
    latestRequest = -1;
    region.remove();
  });

  const announce = (reason: LocalizedRouteAnnouncement['reason']) => {
    // A switch under 'navigate' is both a language change and a navigation:
    // only the latest request speaks, so it is announced once.
    const request = ++latestRequest;
    // Emptied first, so the same text is announced again when it comes back.
    region.textContent = '';
    void whenStableOrTimedOut(applicationRef).then(() => {
      if (request !== latestRequest) {
        return;
      }
      const announcement = { title: document.title, language: language.current(), reason };
      const text =
        options.message === undefined
          ? announcement.title
          : runInInjectionContext(injector, () => options.message?.(announcement));
      region.textContent = text ?? '';
    });
  };

  // The page, whatever language its URL is spelled in and wherever on it the
  // fragment points: a navigation that ends on the same page is not a change
  // worth announcing.
  const currentPage = () => {
    const tree = buildLocalizedUrlTree(router, config.defaultLanguage, config.dictionary);
    tree.fragment = null;
    return router.serializeUrl(tree);
  };
  let lastPage: string | null = null;

  router.events
    .pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(destroyRef),
    )
    .subscribe(() => {
      const page = currentPage();
      const arrived = lastPage === null;
      const samePage = page === lastPage;
      lastPage = page;
      if (!arrived && !samePage) {
        announce('navigation');
      }
    });

  language.changes.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => announce('language'));
}

/** Adds a visually hidden, polite live region to the end of the page. */
function createLiveRegion(document: Document): HTMLElement {
  const region = document.createElement('div');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  region.setAttribute('data-ngx-i18n-routes-announcer', '');
  // Hidden from sight, still read by assistive tech. Set through the style
  // object rather than a style attribute, which a strict CSP would block.
  Object.assign(region.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: '0',
    border: '0',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  });
  document.body.appendChild(region);
  return region;
}

/** Resolves when the application is stable, or after the time limit. */
function whenStableOrTimedOut(applicationRef: ApplicationRef): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, STABILITY_TIMEOUT_MS);
    void applicationRef.whenStable().then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}
