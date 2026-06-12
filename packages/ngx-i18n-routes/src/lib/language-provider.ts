/**
 * language-provider.ts
 * ---------------------------------------------------------------------------
 * The seam that decouples this library from any specific i18n library.
 *
 * Everything in the library talks to a `LanguageProvider` instead of to
 * ngx-translate (or Transloco, or anything else). To wire in your i18n library
 * you write one small adapter — IN YOUR APPLICATION — that implements this
 * interface and pass it to `provideLocalizedRouting(...)`. The package itself
 * ships no adapter and depends on no i18n library.
 *
 * The interface deliberately exposes only the three things the library needs:
 *   - read the active language
 *   - observe language changes
 *   - register + activate languages at startup
 * ---------------------------------------------------------------------------
 */

import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/**
 * The contract an i18n library adapter must fulfil for localized routing.
 *
 * Implementations are expected to return values already coerced to a supported
 * language (use `normalizeLanguage` with your config). Declare your app's
 * narrow language union as `TLanguage` (for example
 * `implements LanguageProvider<'en' | 'de'>`) to keep that guarantee typed.
 */
export interface LanguageProvider<TLanguage extends string = string> {
  /**
   * The language currently active in the application.
   *
   * @returns The active supported language (never an unsupported value).
   */
  getCurrentLanguage(): TLanguage;

  /**
   * Emits the new language every time the active language changes.
   *
   * Must emit values already normalized to a supported language. Should not
   * replay the current language on subscribe (the library reads the current
   * value separately via {@link getCurrentLanguage}).
   */
  readonly languageChanges: Observable<TLanguage>;

  /**
   * Registers the supported languages with the underlying library and activates
   * the initial one. Called once, during application start.
   *
   * @param supportedLanguages - Every language the app supports (from the
   *                             consumer's `LocalizedRoutingConfig`).
   * @param initialLanguage - The language to activate first (detected from the
   *                           entry URL).
   */
  registerAndActivate(
    supportedLanguages: readonly TLanguage[],
    initialLanguage: TLanguage,
  ): void;
}

/**
 * DI token for the active {@link LanguageProvider}. The service, pipe, and
 * initializer all inject this token; `provideLocalizedRouting(adapter, config)`
 * binds a concrete adapter to it.
 *
 * @example
 * private readonly languageProvider = inject(LANGUAGE_PROVIDER);
 */
export const LANGUAGE_PROVIDER = new InjectionToken<LanguageProvider>('LANGUAGE_PROVIDER');
