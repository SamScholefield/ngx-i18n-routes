/**
 * localized-routing-config.ts
 * ---------------------------------------------------------------------------
 * The resolved configuration the library runs on, plus its DI token.
 *
 * The library ships NO route dictionary, language list, or default language of
 * its own — those are application data. A consumer declares them once via
 * {@link createLocalizedRouting}, which resolves them (filling defaults) into a
 * {@link LocalizedRoutingConfig} and binds it to {@link LOCALIZED_ROUTING_CONFIG}.
 * Every DI-based piece of the library (the language store, pipe, URL service,
 * initializer) reads config through that token. The non-DI route matcher takes
 * the dictionary as an explicit argument instead (it is built at route-eval
 * time, outside any injection context).
 *
 * The generic `TLanguage` parameter lets a consumer keep a narrow language
 * union (for example `'en' | 'de'`) end to end.
 * ---------------------------------------------------------------------------
 */

import { InjectionToken } from '@angular/core';

/**
 * Token → per-language spelling map.
 *
 * Each key is a canonical token (a stable internal name you already keep as a
 * route const); each value is its spelling per language.
 *
 * Keep one token per path level. If a level needs two words (for example
 * "user-settings"), give it its own single token whose spellings contain the
 * hyphenated word, or nest it as two levels — do not put a slash inside a
 * spelling, because each token represents exactly one consumed URL segment.
 *
 * @example
 * const dictionary = {
 *   users:  { en: 'users',  de: 'benutzer' },
 *   create: { en: 'create', de: 'erstellen' },
 * } satisfies RouteSegmentDictionary<'en' | 'de'>;
 */
export type RouteSegmentDictionary<TLanguage extends string = string> = Record<
  string,
  Record<TLanguage, string>
>;

/**
 * How the active language is persisted between visits. `false` disables it;
 * otherwise the language is stored in `localStorage` under `key`.
 */
export type PersistenceConfig = false | { readonly key?: string };

/**
 * How a language switch is applied to the URL.
 *
 * - `'replace'` (default): rewrite the address bar in place via
 *   `Location.replaceState` — cosmetic, fastest, no navigation. Guards,
 *   resolvers, and `ActivatedRoute` do NOT re-run, and `Router.url` /
 *   `routerLinkActive` go stale until the next real navigation.
 * - `'navigate'`: navigate to the re-spelled URL (with `replaceUrl`), so the
 *   router re-runs and `Router.url` / `ActivatedRoute.url` / `routerLinkActive`
 *   stay consistent. Resolver refetch / component rebuild still follow your
 *   `runGuardsAndResolvers` and `RouteReuseStrategy` (add
 *   `runGuardsAndResolvers: 'always'` for resolver refetch).
 */
export type LanguageChangeStrategy = 'replace' | 'navigate';

/**
 * The resolved configuration bound to {@link LOCALIZED_ROUTING_CONFIG}.
 *
 * Consumers don't build this by hand — {@link createLocalizedRouting} produces
 * it from the simpler setup object (filling `defaultLanguage`, `persistence`
 * and `syncDocumentLang` defaults). It is exported for advanced/manual wiring
 * and for the DI token's type.
 */
export interface LocalizedRoutingConfig<TLanguage extends string = string> {
  /** Every language the application can render routes in. */
  readonly supportedLanguages: readonly TLanguage[];

  /** The language used when none can be detected from the entry URL. */
  readonly defaultLanguage: TLanguage;

  /** The single source of truth for how each route segment is spelled. */
  readonly dictionary: RouteSegmentDictionary<TLanguage>;

  /** Persistence of the active language. Defaults to `{ key: 'ngx-i18n-routes:lang' }`. */
  readonly persistence?: PersistenceConfig;

  /** Whether the library keeps `<html lang>` in sync with the active language. Defaults to `true`. */
  readonly syncDocumentLang?: boolean;

  /** How a language switch is applied to the URL. Defaults to `'replace'`. */
  readonly languageChangeStrategy?: LanguageChangeStrategy;
}

/**
 * DI token for the resolved {@link LocalizedRoutingConfig}.
 * `createLocalizedRouting(...).provide(...)` binds the consumer's config to it.
 *
 * @example
 * private readonly config = inject(LOCALIZED_ROUTING_CONFIG);
 */
export const LOCALIZED_ROUTING_CONFIG = new InjectionToken<LocalizedRoutingConfig>(
  'LOCALIZED_ROUTING_CONFIG',
);
