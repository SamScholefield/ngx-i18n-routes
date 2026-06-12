/**
 * index.ts
 * ---------------------------------------------------------------------------
 * Public surface of the localized routing module. Import the library-agnostic
 * pieces from here:
 *
 *   import {
 *     provideLocalizedRouting,
 *     createLocalizedSegmentMatcher,
 *     LocalizedRoutePipe,
 *     LANGUAGE_PROVIDER,
 *   } from './localized-routing';
 *
 * The i18n adapters are intentionally NOT re-exported here. Each adapter imports
 * its translation library, so re-exporting them would force every consumer to
 * have BOTH libraries installed. Import the one you use directly instead:
 *
 *   import { NgxTranslateLanguageProvider }
 *     from './localized-routing/adapters/ngx-translate-language-provider';
 *   // or
 *   import { TranslocoLanguageProvider }
 *     from './localized-routing/adapters/transloco-language-provider';
 * ---------------------------------------------------------------------------
 */

export * from './route-segment-dictionary';
export * from './language-provider';
export * from './localized-route-matcher';
export * from './localized-url-builder';
export * from './language-detection';
export * from './localized-url.service';
export * from './localized-route.pipe';
export * from './localized-routing.providers';
