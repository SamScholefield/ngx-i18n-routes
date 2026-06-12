/**
 * index.ts
 * ---------------------------------------------------------------------------
 * Public surface of ngx-i18n-routes. Import everything from the package root:
 *
 *   import {
 *     provideLocalizedRouting,
 *     createLocalizedSegmentMatcher,
 *     LocalizedRoutePipe,
 *     LanguageProvider,
 *     LANGUAGE_PROVIDER,
 *     LocalizedRoutingConfig,
 *     RouteSegmentDictionary,
 *   } from 'ngx-i18n-routes';
 *
 * The package is fully i18n-library-agnostic and intentionally ships NO
 * adapter: it exposes only the `LanguageProvider` port. Write a small adapter
 * in YOUR application that implements the port for your i18n library
 * (ngx-translate, Transloco, ...) and pass it to `provideLocalizedRouting`
 * together with your `LocalizedRoutingConfig` (route dictionary, supported
 * languages, default language).
 * ---------------------------------------------------------------------------
 */

export * from './lib/localized-routing-config';
export * from './lib/route-segment-dictionary';
export * from './lib/language-provider';
export * from './lib/localized-route-matcher';
export * from './lib/localized-url-builder';
export * from './lib/language-detection';
export * from './lib/localized-url.service';
export * from './lib/localized-route.pipe';
export * from './lib/localized-routing.providers';
