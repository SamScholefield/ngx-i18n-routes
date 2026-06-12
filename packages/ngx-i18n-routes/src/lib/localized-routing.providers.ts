/**
 * localized-routing.providers.ts
 * ---------------------------------------------------------------------------
 * One-call wiring for the whole feature. Add
 * `provideLocalizedRouting(adapter, config)` to the application providers
 * (alongside `provideRouter(routes, ...)` and your i18n library's providers).
 *
 * The `adapter` argument is YOUR {@link LanguageProvider} implementation for
 * your i18n library (ngx-translate, Transloco, ...). It is bound to
 * {@link LANGUAGE_PROVIDER}, so the service and pipe never reference a concrete
 * library. The `config` argument carries your route dictionary, supported
 * languages, and default language; it is bound to
 * {@link LOCALIZED_ROUTING_CONFIG}.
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
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';
import { LocalizedUrlService } from './localized-url.service';

/**
 * Returns the environment providers that initialise localized routing.
 *
 * @param languageProviderType - Your adapter class for your i18n library. It is
 *                               instantiated by DI and bound to
 *                               {@link LANGUAGE_PROVIDER}.
 * @param config - Your route dictionary, supported languages, and default
 *                 language. Bound to {@link LOCALIZED_ROUTING_CONFIG}.
 * @returns Providers to spread into the application `providers` array.
 *
 * @example
 * // app.config.ts
 * import { provideLocalizedRouting } from 'ngx-i18n-routes';
 * import { MyTranslateLanguageProvider } from './core/i18n/my-translate-language.provider';
 * import { LOCALIZED_ROUTING_APP_CONFIG } from './core/i18n/route-dictionary';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideRouter(routes, withComponentInputBinding()), // input binding ON
 *     provideHttpClient(),
 *     // ...your i18n library's providers...
 *     provideLocalizedRouting(MyTranslateLanguageProvider, LOCALIZED_ROUTING_APP_CONFIG),
 *   ],
 * };
 */
export function provideLocalizedRouting<TLanguage extends string>(
  languageProviderType: Type<LanguageProvider<TLanguage>>,
  config: LocalizedRoutingConfig<TLanguage>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    // Bind the consumer's config and chosen adapter to the library's tokens.
    { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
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
      const initialLanguage = detectLanguageFromUrl(entryPath, config);

      // 2. Register the languages and activate the detected one (before paint).
      languageProvider.registerAndActivate(config.supportedLanguages, initialLanguage);

      // 3. Keep the address bar in sync from now on.
      localizedUrlService.startSynchronizingUrlWithLanguage();
    }),
  ]);
}
