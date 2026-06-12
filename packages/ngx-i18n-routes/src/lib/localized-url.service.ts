/**
 * localized-url.service.ts
 * ---------------------------------------------------------------------------
 * Keeps the browser address bar spelled in the active language.
 *
 * Two triggers:
 *   1. After every navigation (`NavigationEnd`) — normalises the bar so that
 *      deep links and Back/Forward into a stale-language entry are rewritten
 *      to the current language.
 *   2. On language change (the `LanguageProvider.languageChanges` stream) —
 *      hot-swaps the bar in place, WITHOUT navigating, so no component reloads
 *      and no new history entry is created.
 *
 * The rewrite uses `Location.replaceState`, not `Router.navigate`:
 *   - `navigate` would re-run guards and resolvers and tear down/rebuild
 *     components — wrong for a pure cosmetic re-spelling.
 *   - `replaceState` only edits the current history entry's URL.
 *
 * Critical detail: `replaceState` is called with the existing `history.state`
 * so Angular's stored navigation id and any custom state survive. Dropping it
 * would break scroll restoration and Back/Forward state.
 *
 * This service is i18n-library-agnostic: it depends only on the
 * {@link LANGUAGE_PROVIDER} port and the {@link LOCALIZED_ROUTING_CONFIG}
 * token, never on a concrete translation library.
 * ---------------------------------------------------------------------------
 */

import { isPlatformBrowser, Location } from '@angular/common';
import { DestroyRef, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { LANGUAGE_PROVIDER } from './language-provider';
import { LOCALIZED_ROUTING_CONFIG } from './localized-routing-config';
import { buildLocalizedUrlTree } from './localized-url-builder';

/**
 * Synchronises the displayed URL with the active language. Provided in root;
 * start it once from an app initializer via
 * {@link startSynchronizingUrlWithLanguage}.
 */
@Injectable({ providedIn: 'root' })
export class LocalizedUrlService {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly languageProvider = inject(LANGUAGE_PROVIDER);
  private readonly config = inject(LOCALIZED_ROUTING_CONFIG);
  private readonly destroyRef = inject(DestroyRef);
  private readonly runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * Begins synchronising the address bar with the active language. Safe to call
   * on the server (it becomes a no-op, since there is no address bar to edit).
   *
   * Call exactly once during application start.
   *
   * @example
   * // In an app initializer:
   * inject(LocalizedUrlService).startSynchronizingUrlWithLanguage();
   */
  startSynchronizingUrlWithLanguage(): void {
    if (!this.runningInBrowser) {
      return;
    }

    // Trigger 1: normalise after each navigation (covers deep links + history).
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.rewriteAddressBar(this.languageProvider.getCurrentLanguage()));

    // Trigger 2: hot-swap when the language changes, without navigating.
    this.languageProvider.languageChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((language) => this.rewriteAddressBar(language));
  }

  /**
   * Rewrites the current address-bar URL in `targetLanguage`, in place.
   *
   * Does nothing when the URL is already correct, which also prevents any
   * feedback loop (the rewrite does not emit a router navigation).
   *
   * @param targetLanguage - The language to spell the URL in.
   */
  private rewriteAddressBar(targetLanguage: string): void {
    const localizedUrl = this.router.serializeUrl(
      buildLocalizedUrlTree(this.router, targetLanguage, this.config.dictionary),
    );

    // Compare against the displayed URL, not Router.url. Router.url tracks the
    // last router navigation; Location.replaceState (which this very method
    // uses) bypasses the router, so Router.url goes stale after the first swap.
    const displayedUrl =
      window.location.pathname + window.location.search + window.location.hash;
    if (localizedUrl === displayedUrl) {
      return;
    }

    const [pathPortion, queryPortion = ''] = localizedUrl.split('?');

    // Preserve history.state so navigation id / scroll restoration survive.
    this.location.replaceState(pathPortion, queryPortion, history.state);
  }
}
