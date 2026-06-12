/**
 * language-provider.ts
 * ---------------------------------------------------------------------------
 * The seam that decouples this module from any specific i18n library.
 *
 * Everything in the module talks to a `LanguageProvider` instead of to
 * ngx-translate (or Transloco, or anything else). To support a new library you
 * write one small adapter that implements this interface and pass it to
 * `provideLocalizedRouting(...)`. No other file changes.
 *
 * The interface deliberately exposes only the three things the module needs:
 *   - read the active language
 *   - observe language changes
 *   - register + activate languages at startup
 * ---------------------------------------------------------------------------
 */

import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

import { SupportedLanguage } from './route-segment-dictionary';

/**
 * The contract an i18n library adapter must fulfil for localized routing.
 *
 * Implementations are expected to return values already coerced to
 * {@link SupportedLanguage} (use `normalizeLanguage` from the dictionary file).
 */
export interface LanguageProvider {
  /**
   * The language currently active in the application.
   *
   * @returns The active supported language (never an unsupported value).
   */
  getCurrentLanguage(): SupportedLanguage;

  /**
   * Emits the new language every time the active language changes.
   *
   * Must emit values already normalized to {@link SupportedLanguage}. Should
   * not replay the current language on subscribe (the module reads the current
   * value separately via {@link getCurrentLanguage}).
   */
  readonly languageChanges: Observable<SupportedLanguage>;

  /**
   * Registers the supported languages with the underlying library and activates
   * the initial one. Called once, during application start.
   *
   * @param supportedLanguages - Every language the app supports.
   * @param initialLanguage - The language to activate first (detected from the
   *                           entry URL).
   */
  registerAndActivate(
    supportedLanguages: readonly SupportedLanguage[],
    initialLanguage: SupportedLanguage,
  ): void;
}

/**
 * DI token for the active {@link LanguageProvider}. The service, pipe, and
 * initializer all inject this token; `provideLocalizedRouting(adapter)` binds a
 * concrete adapter to it.
 *
 * @example
 * private readonly languageProvider = inject(LANGUAGE_PROVIDER);
 */
export const LANGUAGE_PROVIDER = new InjectionToken<LanguageProvider>('LANGUAGE_PROVIDER');
