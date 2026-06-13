import { inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { LocalizedLanguage } from 'ngx-i18n-routes';
import { filter } from 'rxjs';

/**
 * localized-route-announcer.ts
 * ---------------------------------------------------------------------------
 * Accessibility for a single-page localized app. Two silent moments need a
 * spoken signal for assistive tech:
 *
 *   1. Route changes — an SPA navigation swaps content without a page load, so
 *      screen readers say nothing by default.
 *   2. Language hot-swap — the library rewrites the URL in place (no
 *      navigation), and the visible content changes language. Equally silent.
 *
 * This service handles both: on each `NavigationEnd` and on each language
 * change it resolves the active page's localized title, sets `document.title`,
 * and pushes the title into a polite live region (rendered by the shell). The
 * leaf route supplies a `titleKey` via route `data`; detail routes also carry
 * the `:id` param so the announcement matches the visible heading.
 * ---------------------------------------------------------------------------
 */
@Injectable({ providedIn: 'root' })
export class LocalizedRouteAnnouncer {
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly title = inject(Title);
  private readonly language = inject(LocalizedLanguage);

  /** Polite live-region text; the shell binds this to an `aria-live` element. */
  readonly message = signal('');

  /**
   * The canonical feature token of the active route (e.g. `users`), or
   * undefined off-feature (404). Derived from the matched route rather than the
   * URL string, so the nav's active state survives a language hot-swap — the
   * library rewrites the URL via `replaceState`, which leaves `Router.url` (and
   * therefore `routerLinkActive`) stale, but the matched route is unchanged.
   */
  readonly activeFeature = signal<string | undefined>(undefined);

  private started = false;

  /** Begin announcing. Call once from the app root. */
  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.refresh());

    // Language switch changes the page language without navigating — re-announce
    // the now-retranslated title so the change isn't silent.
    this.language.changes.subscribe(() => this.refresh());
  }

  private refresh(): void {
    let leaf = this.router.routerState.snapshot.root;
    while (leaf.firstChild) {
      leaf = leaf.firstChild;
    }

    this.activeFeature.set(leaf.data['feature'] as string | undefined);

    const titleKey = leaf.data['titleKey'] as string | undefined;
    const id = leaf.params['id'] as string | undefined;

    if (titleKey === undefined) {
      this.translate.get('app.name').subscribe((name: string) => this.title.setTitle(name));
      return;
    }

    this.translate.get([titleKey, 'app.name']).subscribe((translations: Record<string, string>) => {
      const pageTitle = id ? `${translations[titleKey]} #${id}` : translations[titleKey];
      this.title.setTitle(`${pageTitle} · ${translations['app.name']}`);
      this.message.set(pageTitle);
    });
  }
}
