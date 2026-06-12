/**
 * localized-routing.providers.ts
 * ---------------------------------------------------------------------------
 * One-call wiring for the whole feature. Add `provideLocalizedRouting(adapter)`
 * to the application providers (alongside `provideRouter(routes, ...)` and your
 * i18n library's providers).
 *
 * The `adapter` argument is the {@link LanguageProvider} implementation for your
 * i18n library (for example `NgxTranslateLanguageProvider` or
 * `TranslocoLanguageProvider`). It is bound to {@link LANGUAGE_PROVIDER}, so the
 * service and pipe never reference a concrete library.
 *
 * At startup it:
 *   1. detects the language of the ENTRY url;
 *   2. registers the supported languages and activates the detected one before
 *      first paint (so a deep link renders in its own language with no flash);
 *   3. starts {@link LocalizedUrlService} so the address bar stays in sync.
 * ---------------------------------------------------------------------------
 */

import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideAppInitializer,
  Type,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import { detectLanguageFromUrl } from './language-detection';
import { LANGUAGE_PROVIDER, LanguageProvider } from './language-provider';
import { LocalizedUrlService } from './localized-url.service';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from './route-segment-dictionary';

/**
 * Returns the environment providers that initialise localized routing.
 *
 * @param languageProviderType - The adapter class for your i18n library. It is
 *                               instantiated by DI and bound to
 *                               {@link LANGUAGE_PROVIDER}.
 * @returns Providers to spread into the application `providers` array.
 *
 * @example
 * // app.config.ts (ngx-translate)
 * import { NgxTranslateLanguageProvider }
 *   from './localized-routing/adapters/ngx-translate-language-provider';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideRouter(routes, withComponentInputBinding()), // input binding ON
 *     provideHttpClient(),
 *     // ...ngx-translate providers...
 *     provideLocalizedRouting(NgxTranslateLanguageProvider),
 *   ],
 * };
 *
 * @example
 * // app.config.ts (Transloco) — identical except for the adapter:
 * import { TranslocoLanguageProvider }
 *   from './localized-routing/adapters/transloco-language-provider';
 * // ...
 * provideLocalizedRouting(TranslocoLanguageProvider),
 */
export function provideLocalizedRouting(
  languageProviderType: Type<LanguageProvider>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    // Bind the chosen adapter to the port token.
    { provide: LANGUAGE_PROVIDER, useClass: languageProviderType },

    provideAppInitializer(() => {
      const languageProvider = inject(LANGUAGE_PROVIDER);
      const localizedUrlService = inject(LocalizedUrlService);
      const runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

      // 1. Detect the entry URL's language.
      //    In the browser the entry path is read from window.location. On the
      //    server, default is used; override here by reading the request path
      //    from your SSR context if you need server-side language detection.
      const entryPath = runningInBrowser ? window.location.pathname : '/';
      const initialLanguage = detectLanguageFromUrl(entryPath, DEFAULT_LANGUAGE);

      // 2. Register the languages and activate the detected one (before paint).
      languageProvider.registerAndActivate(SUPPORTED_LANGUAGES, initialLanguage);

      // 3. Keep the address bar in sync from now on.
      localizedUrlService.startSynchronizingUrlWithLanguage();
    }),
  ]);
}
