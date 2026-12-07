/**
 * localized-url.service.ts
 * ---------------------------------------------------------------------------
 * Keeps the browser address bar spelled in the active language.
 *
 * Two triggers:
 *   1. After every navigation (`NavigationEnd`) — normalises the bar so that
 *      deep links and Back/Forward into a stale-language entry are rewritten
 *      to the current language.
 *   2. On language change (the `LocalizedLanguage.changes` stream) — applies the
 *      re-spelled URL using the configured `languageChangeStrategy`:
 *        - `'replace'` (default): hot-swaps the bar in place via
 *          `Location.replaceState` — no navigation, no component reload, no new
 *          history entry.
 *        - `'navigate'`: navigates to the re-spelled URL (`replaceUrl: true`) so
 *          the router re-runs and `Router.url` / `ActivatedRoute` stay
 *          consistent (`routerLinkActive`, etc.).
 *
 * The default rewrite uses `Location.replaceState`, not `Router.navigate`:
 *   - `navigate` re-runs guards/resolvers and may rebuild components — more than
 *     a cosmetic re-spelling needs (opt in with `languageChangeStrategy:
 *     'navigate'` when you want it).
 *   - `replaceState` only edits the current history entry's URL.
 *
 * Critical detail: `replaceState` is called with the entry's existing history
 * state so Angular's stored navigation id and any custom state survive.
 * Dropping it would break scroll restoration and Back/Forward state.
 *
 * The displayed URL is always read and written through Angular's `Location`,
 * never `window.location` or `history`. That keeps the service correct under
 * hash routing and behind a base href, where the browser's own URL is not the
 * URL the router works with.
 *
 * This service is i18n-library-agnostic: it depends only on the library-owned
 * {@link LocalizedLanguage} store and the {@link LOCALIZED_ROUTING_CONFIG}
 * token, never on a concrete translation library.
 * ---------------------------------------------------------------------------
 */

import { isPlatformBrowser, Location } from '@angular/common';
import { DestroyRef, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { LocalizedLanguage } from './localized-language';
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
  private readonly language = inject(LocalizedLanguage);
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
      .subscribe(() => this.rewriteAddressBar(this.language.current()));

    // Trigger 2: apply the new language to the URL (strategy-dependent).
    this.language.changes
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((language) => this.applyLanguageToUrl(language));
  }

  /**
   * Applies a language switch to the URL per the configured strategy:
   * `'navigate'` re-runs the router (consistent `ActivatedRoute` / `Router.url`),
   * `'replace'` (default) does a cosmetic in-place rewrite.
   *
   * @param targetLanguage - The language to spell the URL in.
   */
  private applyLanguageToUrl(targetLanguage: string): void {
    if (this.config.languageChangeStrategy === 'navigate') {
      const localizedTree = buildLocalizedUrlTree(
        this.router,
        targetLanguage,
        this.config.dictionary,
      );
      // replaceUrl keeps it in-place (Back doesn't undo the switch). The router
      // ignores a same-URL navigation, so an unchanged spelling is a no-op.
      void this.router.navigateByUrl(localizedTree, { replaceUrl: true });
      return;
    }

    this.rewriteAddressBar(targetLanguage);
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
    // Parsing and re-serialising gives both sides the router's own encoding, so
    // a URL that only differs in how a character is escaped counts as equal.
    const displayedUrl = this.router.serializeUrl(this.router.parseUrl(this.location.path(true)));
    if (localizedUrl === displayedUrl) {
      return;
    }

    // Preserve the entry's history state so the navigation id and scroll
    // restoration survive. The URL goes in whole: Location adds the base href
    // or the hash prefix itself.
    this.location.replaceState(localizedUrl, '', this.location.getState());
  }
}
