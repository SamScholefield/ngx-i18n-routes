import { inject, Injectable, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, Subject } from 'rxjs';

import { SupportedLanguage, SUPPORTED_LANGUAGES } from '../../localized-routing';

export type Language = SupportedLanguage;

const STORAGE_KEY = 'ngx-i18n-routes:lang';

function isLanguage(candidate: string | null): candidate is Language {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(candidate as Language);
}

function readStored(): Language | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const value = window.localStorage.getItem(STORAGE_KEY);
  return isLanguage(value) ? value : null;
}

function persist(language: Language): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, language);
}

/**
 * The application's canonical "selected language" state.
 *
 * Source of truth for which language the user has chosen — independent of
 * `TranslateService.currentLang`, which is only a render-time concern and
 * which lags behind any switch because `translate.use(lang)` waits for the
 * translation JSON to load before updating `currentLang`.
 *
 * Persistence rule (matches the user's spec):
 *   - Deep link / first paint with no prior selection → use URL-detected
 *     language (passed in via `bootstrap`).
 *   - Otherwise → the user's persisted selection wins, even if the URL
 *     happens to be in another language.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);

  readonly available: readonly Language[] = SUPPORTED_LANGUAGES;

  private readonly _current = signal<Language>(readStored() ?? 'en');
  readonly current = this._current.asReadonly();

  private readonly _changes = new Subject<Language>();
  /** Emits whenever {@link use} is called with a different language. */
  readonly changes: Observable<Language> = this._changes.asObservable();

  /** User-initiated language switch. Updates state synchronously. */
  use(language: Language): void {
    if (language === this._current()) {
      return;
    }
    this._current.set(language);
    persist(language);
    this.translate.use(language);
    this._changes.next(language);
  }

  /**
   * Called once by the localized-routing initializer with the URL-detected
   * language. Honours an existing persisted selection if present.
   */
  bootstrap(initialFromUrl: Language): void {
    const stored = readStored();
    const resolved = stored ?? initialFromUrl;
    if (resolved !== this._current()) {
      this._current.set(resolved);
    }
    this.translate.use(resolved);
    // Intentionally do NOT emit on `changes` — boot is not a user-driven change
    // and emitting here would make the URL service rewrite the bar before the
    // first navigation completes.
  }
}
