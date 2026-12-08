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

import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { Route } from '@angular/router';

import { assertUsableRoutingConfig, findRoutingConfigWarnings } from './config-validation';
import { LANGUAGE_ACTIVATOR, LanguageActivation, LanguageActivator } from './language-activator';
import { PersistenceConfig } from './language-persistence';
import { LocalizedLanguage } from './localized-language';
import { LocalizedLinks, LocalizedLinksService } from './localized-links';
import { createLocalizedSegmentMatcher } from './localized-route-matcher';
import { LocalizedRouteState, LocalizedRouteStateService } from './localized-route-state';
import {
  LanguageChangeStrategy,
  LOCALIZED_ROUTING_CONFIG,
  LocalizedRoutingConfig,
  RouteSegmentDictionary,
} from './localized-routing-config';
import { refreshTitleOnLanguageChange } from './localized-title';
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
  /**
   * Where the visitor's choice is remembered: `{ key }` for `localStorage`
   * (default `{ key: 'ngx-i18n-routes:lang' }`), `cookiePersistence()` for a
   * cookie the server can read, a factory for your own, or `false` for none.
   */
  readonly persistence?: PersistenceConfig;
  /**
   * On a first visit to a URL that names no language (`/`, say), start in the
   * language the visitor's browser prefers: `navigator.languages` in the
   * browser, the `Accept-Language` header on the server. Default `true`; pass
   * `false` to always start such a visit in `defaultLanguage`.
   */
  readonly browserLanguageFallback?: boolean;
  /** Keep `<html lang>` synced (default `true`). */
  readonly syncDocumentLang?: boolean;
  /** How a language switch is applied to the URL (default `'replace'`). */
  readonly languageChangeStrategy?: LanguageChangeStrategy;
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
   *
   * The route-data key `i18nToken` is reserved: the library writes the token
   * there and reads it back to re-spell URLs, so a value of your own under that
   * key is overwritten.
   */
  route(token: Extract<keyof TDictionary, string>, route?: Route): Route;
  /**
   * Build the providers for `ApplicationConfig`. Pass an activator factory —
   * a function (run in an injection context) that returns the one-line
   * {@link LanguageActivator} bridging your i18n library.
   *
   * When the activator returns a promise or an observable for the starting
   * language (the texts being loaded), the application does not start until
   * it has settled, so the first paint has its texts.
   */
  provide(activatorFactory: () => LanguageActivator<TLanguage>): EnvironmentProviders;
  /**
   * Injects the active-language store, typed with the configured languages:
   * `current()` is the language union and `set('fr')` does not compile when
   * `'fr'` is not one of `supportedLanguages`. Call it where `inject()` is
   * allowed (a field initializer, a constructor, a provider factory).
   *
   * It is the same instance `inject(LocalizedLanguage)` returns; only the type
   * is narrower.
   */
  injectLanguage(): LocalizedLanguage<TLanguage>;
  /**
   * Injects the link builder for code: `commands('users', 'detail', 42)` gives
   * router commands in the active language, with the token names checked
   * against the dictionary, and `currentUrlIn('de')` gives the current page in
   * another language. Call it where `inject()` is allowed.
   */
  injectLinks(): LocalizedLinks<Extract<keyof TDictionary, string>, TLanguage>;
  /**
   * Injects the active route, in canonical tokens: `activeTokens()` is
   * `['users', 'detail']` on that page in any language, and
   * `isActive('users')` drives navigation highlighting that survives a
   * language switch. Call it where `inject()` is allowed.
   */
  injectRouteState(): LocalizedRouteState<Extract<keyof TDictionary, string>>;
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
    browserLanguageFallback: setup.browserLanguageFallback ?? true,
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

  function provide(activatorFactory: () => LanguageActivator<TLanguage>): EnvironmentProviders {
    return makeEnvironmentProviders([
      { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
      { provide: LANGUAGE_ACTIVATOR, useFactory: activatorFactory },
      provideAppInitializer(() => {
        // Creating the store resolves and activates the starting language, so
        // it is in place before the first paint. Then start keeping the address
        // bar and the page title in step with it.
        inject(LocalizedLanguage);
        inject(LocalizedUrlService).startSynchronizingUrlWithLanguage();
        refreshTitleOnLanguageChange();
        // Angular holds the first component back while an initializer's promise
        // is pending: here, while the starting language's texts are loading.
        // With nothing to wait for the start stays synchronous.
        return inject(LanguageActivation).starting ?? undefined;
      }),
    ]);
  }

  function injectLanguage(): LocalizedLanguage<TLanguage> {
    return inject<LocalizedLanguage<TLanguage>>(LocalizedLanguage);
  }

  function injectLinks(): LocalizedLinks<Extract<keyof TDictionary, string>, TLanguage> {
    return inject(LocalizedLinksService);
  }

  function injectRouteState(): LocalizedRouteState<Extract<keyof TDictionary, string>> {
    return inject<LocalizedRouteStateService<Extract<keyof TDictionary, string>>>(
      LocalizedRouteStateService,
    );
  }

  return { config, route, provide, injectLanguage, injectLinks, injectRouteState };
}
