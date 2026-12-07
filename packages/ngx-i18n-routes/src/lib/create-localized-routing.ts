/**
 * create-localized-routing.ts
 * ---------------------------------------------------------------------------
 * The front door of the library. Call it once with a small config object and it
 * returns a bundle that drives everything else with minimal consumer code:
 *
 *   export const routing = createLocalizedRouting({
 *     supportedLanguages: ['en', 'de'],
 *     dictionary: { users: { en: 'users', de: 'benutzer' }, ... },
 *   });
 *
 *   // routes — token named ONCE (matcher + i18nToken data are derived):
 *   routing.route('users', { loadChildren: () => import('...') })
 *
 *   // app.config.ts — the whole adapter is a one-liner:
 *   routing.provide(() => { const t = inject(TranslateService); return (l) => t.use(l); })
 * ---------------------------------------------------------------------------
 */

import { isPlatformBrowser, Location } from '@angular/common';
import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideAppInitializer,
} from '@angular/core';
import { Route } from '@angular/router';

import { assertUsableRoutingConfig, findRoutingConfigWarnings } from './config-validation';
import { detectLanguageFromUrl } from './language-detection';
import { LANGUAGE_ACTIVATOR, LanguageActivator } from './language-activator';
import { LocalizedLanguage } from './localized-language';
import { createLocalizedSegmentMatcher } from './localized-route-matcher';
import {
  LOCALIZED_ROUTING_CONFIG,
  LocalizedRoutingConfig,
  RouteSegmentDictionary,
} from './localized-routing-config';
import { I18N_TOKEN_DATA_KEY } from './localized-url-builder';
import { LocalizedUrlService } from './localized-url.service';

/**
 * The consumer-facing setup object — the minimal surface. Only
 * `supportedLanguages` and `dictionary` are required.
 */
export interface LocalizedRoutingSetup<
  TLanguage extends string,
  TDictionary extends RouteSegmentDictionary<TLanguage>,
> {
  /** Every language the application can render routes in. */
  readonly supportedLanguages: readonly TLanguage[];
  /** Token → per-language spelling. Pass it inline (or `satisfies`-typed) so
   *  route() can infer the token names. */
  readonly dictionary: TDictionary;
  /** Fallback language. Defaults to `supportedLanguages[0]`. */
  readonly defaultLanguage?: TLanguage;
  /** Persist the active language (default `{ key: 'ngx-i18n-routes:lang' }`). */
  readonly persistence?: LocalizedRoutingConfig<TLanguage>['persistence'];
  /** Keep `<html lang>` synced (default `true`). */
  readonly syncDocumentLang?: boolean;
  /** How a language switch is applied to the URL (default `'replace'`). */
  readonly languageChangeStrategy?: LocalizedRoutingConfig<TLanguage>['languageChangeStrategy'];
}

/** The bundle returned by {@link createLocalizedRouting}. */
export interface LocalizedRouting<
  TLanguage extends string,
  TDictionary extends RouteSegmentDictionary<TLanguage>,
> {
  /** The resolved config (defaults filled). */
  readonly config: LocalizedRoutingConfig<TLanguage>;
  /**
   * Wrap a route so its level matches the token's spelling in any supported
   * language. The token is written ONCE; the matcher and the `i18nToken` data
   * tag are derived. Any `data`/`children`/`loadComponent`/`loadChildren` you
   * pass are preserved.
   */
  route(token: Extract<keyof TDictionary, string>, route?: Route): Route;
  /**
   * Build the providers for `ApplicationConfig`. Pass an activator factory —
   * a function (run in an injection context) that returns the one-line
   * {@link LanguageActivator} bridging your i18n library.
   */
  provide(activatorFactory: () => LanguageActivator<TLanguage>): EnvironmentProviders;
}

/**
 * Create the localized-routing bundle from a minimal config object.
 *
 * @typeParam TLanguage - the supported-language union (inferred).
 * @typeParam TDictionary - the dictionary literal type (inferred), which gives
 *   {@link LocalizedRouting.route} its type-safe token names.
 * @throws Error when `supportedLanguages` is empty or `defaultLanguage` is not
 *   one of them. Other likely mistakes (a token with a missing, empty or
 *   multi-segment spelling, an empty persistence key) are logged as warnings in
 *   development builds.
 */
export function createLocalizedRouting<
  TLanguage extends string,
  TDictionary extends RouteSegmentDictionary<TLanguage>,
>(setup: LocalizedRoutingSetup<TLanguage, TDictionary>): LocalizedRouting<TLanguage, TDictionary> {
  const config: LocalizedRoutingConfig<TLanguage> = {
    supportedLanguages: setup.supportedLanguages,
    defaultLanguage: setup.defaultLanguage ?? setup.supportedLanguages[0],
    dictionary: setup.dictionary,
    persistence: setup.persistence ?? { key: 'ngx-i18n-routes:lang' },
    syncDocumentLang: setup.syncDocumentLang ?? true,
    languageChangeStrategy: setup.languageChangeStrategy ?? 'replace',
  };

  // Report mistakes here, where the config is written, rather than later as a
  // URL that does not match. The warnings are stripped from production builds.
  assertUsableRoutingConfig(config);
  if (typeof ngDevMode === 'undefined' || ngDevMode) {
    for (const warning of findRoutingConfigWarnings(config)) {
      console.warn(warning);
    }
  }

  // The matcher runs outside DI (at route-eval time), so it takes the
  // dictionary explicitly. Captured here once, in the closure.
  const dictionary = config.dictionary as RouteSegmentDictionary;

  function route(token: Extract<keyof TDictionary, string>, route: Route = {}): Route {
    return {
      ...route,
      matcher: createLocalizedSegmentMatcher(token, dictionary),
      data: { ...route.data, [I18N_TOKEN_DATA_KEY]: token },
    };
  }

  function provide(
    activatorFactory: () => LanguageActivator<TLanguage>,
  ): EnvironmentProviders {
    return makeEnvironmentProviders([
      { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
      { provide: LANGUAGE_ACTIVATOR, useFactory: activatorFactory },
      provideAppInitializer(() => {
        const language = inject(LocalizedLanguage);
        const urlService = inject(LocalizedUrlService);
        const runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

        // Detect the entry URL's language (server falls back to the default).
        // Read it through Angular's Location, not `window.location`: that is
        // the path as the router sees it, with the base href removed and, under
        // hash routing, taken from the hash.
        const entryPath = runningInBrowser ? inject(Location).path() : '/';
        const initial = detectLanguageFromUrl(entryPath, config);

        // Seed (persisted wins over URL) + activate before first paint, then
        // start keeping the address bar in sync.
        language.seed(initial);
        urlService.startSynchronizingUrlWithLanguage();
      }),
    ]);
  }

  return { config, route, provide };
}
