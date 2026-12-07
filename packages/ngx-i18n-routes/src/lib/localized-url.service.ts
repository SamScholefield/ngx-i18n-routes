/**
 * localized-url.service.ts
 * ---------------------------------------------------------------------------
 * Keeps the browser address bar spelled in the active language.
 *
 * Two triggers:
 *   1. After every navigation (`NavigationEnd`) — normalises the URL so that
 *      deep links, Back/Forward into a stale-language entry and navigations
 *      written with canonical tokens end up in the current language.
 *   2. On language change (the `LocalizedLanguage.changes` stream).
 *
 * Both apply the re-spelled URL using the configured `languageChangeStrategy`:
 *   - `'replace'` (default): hot-swaps the bar in place via
 *     `Location.replaceState` — no navigation, no component reload, no new
 *     history entry. `Router.url` keeps the old spelling until the next real
 *     navigation.
 *   - `'navigate'`: navigates to the re-spelled URL (`replaceUrl: true`) so the
 *     router re-runs and `Router.url` / `ActivatedRoute` stay consistent
 *     (`routerLinkActive`, etc.). Nothing is ever written past the router, so
 *     `Router.url` equals the displayed URL once navigation settles. A switch
 *     made while another navigation is under way waits for it: starting a
 *     re-spelling at that moment would cancel the navigation. It is applied
 *     where that navigation lands, or to the page the visitor stays on if it
 *     is rejected or fails.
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
import { DestroyRef, ErrorHandler, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  Router,
} from '@angular/router';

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
  private readonly errorHandler = inject(ErrorHandler);
  private readonly runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * This service's own re-spelling navigation while one is in flight
   * (`'navigate'` strategy only), with the language it is heading for;
   * otherwise `null`.
   */
  private respelling: { readonly language: string } | null = null;

  /** Set once the application is torn down; late callbacks then do nothing. */
  private destroyed = false;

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
    this.destroyRef.onDestroy(() => (this.destroyed = true));

    // Trigger 1: normalise after each navigation (covers deep links + history).
    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.normalizeAfterNavigation(this.language.current());
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        this.normalizeAfterFailedNavigation(event);
      }
    });

    // Trigger 2: apply the new language to the URL (strategy-dependent).
    this.language.changes
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((language) => this.applyLanguageSwitch(language));
  }

  /**
   * Re-spells the URL a navigation has just landed on, if it is not already in
   * the active language.
   *
   * Under `'navigate'` the navigation that just ended may be this service's own
   * re-spelling. Then wherever it landed is final: if the app sent it somewhere
   * else (a redirect back to the original spelling, say), trying again could
   * only repeat that forever.
   *
   * @param activeLanguage - The language that is active now.
   */
  private normalizeAfterNavigation(activeLanguage: string): void {
    if (this.respelling?.language === activeLanguage) {
      return;
    }
    this.applyLanguageToUrl(activeLanguage);
  }

  /**
   * Re-spells the page the visitor stays on when a navigation did not land
   * (a guard rejected it, a resolver failed). Only `'navigate'` needs this: a
   * language switch made during that navigation was held back for it, and no
   * `NavigationEnd` will come to apply it.
   *
   * @param event - The event that reported the navigation as over.
   */
  private normalizeAfterFailedNavigation(event: NavigationCancel | NavigationError): void {
    if (this.config.languageChangeStrategy !== 'navigate') {
      return;
    }
    // Another navigation is taking over, because it replaced this one or this
    // one redirected. That navigation is normalised when it ends.
    if (
      event instanceof NavigationCancel &&
      (event.code === NavigationCancellationCode.SupersededByNewNavigation ||
        event.code === NavigationCancellationCode.Redirect)
    ) {
      return;
    }
    // This service's own re-spelling was turned down. Asking again would get
    // the same answer, forever.
    if (this.respelling?.language === this.language.current()) {
      return;
    }
    // Not from inside the event: the router is still unwinding the navigation.
    this.respellWhenIdle();
  }

  /**
   * Re-spells the URL after a language switch.
   *
   * Under `'navigate'` a switch can arrive while a navigation is still under
   * way. Re-spelling at that moment would start from the page being left and
   * cancel the navigation, so it is left to land first: the normalisation that
   * follows every navigation then re-spells wherever it ends up.
   *
   * @param language - The language just switched to.
   */
  private applyLanguageSwitch(language: string): void {
    if (
      this.config.languageChangeStrategy === 'navigate' &&
      this.router.currentNavigation() !== null
    ) {
      // The router also counts a navigation as current while it is announcing
      // that it has ended, and by then this service has already normalised it.
      // So look again once the router is done with the event.
      this.respellWhenIdle();
      return;
    }
    this.applyLanguageToUrl(language);
  }

  /**
   * Under `'navigate'`: re-spells the URL once the router has finished what it
   * is doing right now, unless another navigation is under way by then (that
   * navigation is normalised when it ends).
   */
  private respellWhenIdle(): void {
    queueMicrotask(() => {
      if (this.destroyed || this.router.currentNavigation() !== null) {
        return;
      }
      this.navigateToLocalizedUrl(this.language.current());
    });
  }

  /**
   * Re-spells the URL in `targetLanguage` per the configured strategy:
   * `'navigate'` re-runs the router (consistent `ActivatedRoute` / `Router.url`),
   * `'replace'` (default) does a cosmetic in-place rewrite.
   *
   * @param targetLanguage - The language to spell the URL in.
   */
  private applyLanguageToUrl(targetLanguage: string): void {
    if (this.config.languageChangeStrategy === 'navigate') {
      this.navigateToLocalizedUrl(targetLanguage);
      return;
    }

    this.rewriteAddressBar(targetLanguage);
  }

  /**
   * Navigates to the current URL re-spelled in `targetLanguage`, replacing the
   * current history entry. Used by the `'navigate'` strategy, where every URL
   * change goes through the router so `Router.url` never goes stale.
   *
   * Does nothing when the router is already on that URL.
   *
   * If the navigation fails with an error, the error goes to the application's
   * `ErrorHandler`, the way the router reports a failed `routerLink`
   * navigation: the application did not start this one and holds no promise
   * it could catch. The URL then stays as it was.
   *
   * @param targetLanguage - The language to spell the URL in.
   */
  private navigateToLocalizedUrl(targetLanguage: string): void {
    const localizedTree = buildLocalizedUrlTree(
      this.router,
      targetLanguage,
      this.config.dictionary,
    );
    if (this.router.serializeUrl(localizedTree) === this.router.url) {
      return;
    }

    // replaceUrl keeps it in place: Back does not undo the re-spelling.
    const attempt = { language: targetLanguage };
    this.respelling = attempt;
    void this.router
      .navigateByUrl(localizedTree, { replaceUrl: true })
      .finally(() => {
        // Unless a newer re-spelling has taken over in the meantime.
        if (this.respelling === attempt) {
          this.respelling = null;
        }
      })
      .catch((error: unknown) => this.errorHandler.handleError(error));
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
