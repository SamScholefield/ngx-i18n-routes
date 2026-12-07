/**
 * localized-title.ts
 * ---------------------------------------------------------------------------
 * Keeps the page title in the active language.
 *
 * The router sets the title when a navigation ends. Under the default
 * `'replace'` strategy a language switch does not navigate, so nothing would
 * re-title the page; under `'navigate'` a page whose URL is spelled the same in
 * both languages does not navigate either. So on every language change the
 * application's `TitleStrategy` is asked to title the current page again.
 *
 * The library does not translate anything itself. The pattern this supports:
 * the route `title` holds a translation key, and the application's
 * `TitleStrategy` translates it.
 * ---------------------------------------------------------------------------
 */

import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, TitleStrategy } from '@angular/router';

import { LocalizedLanguage } from './localized-language';

/**
 * Re-runs the application's `TitleStrategy` for the current page each time the
 * language changes. Must be called in an injection context, once, at startup.
 */
export function refreshTitleOnLanguageChange(): void {
  const router = inject(Router);
  const titleStrategy = inject(TitleStrategy);

  inject(LocalizedLanguage)
    .changes.pipe(takeUntilDestroyed(inject(DestroyRef)))
    .subscribe(() => titleStrategy.updateTitle(router.routerState.snapshot));
}
