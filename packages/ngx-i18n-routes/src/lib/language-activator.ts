/**
 * language-activator.ts
 * ---------------------------------------------------------------------------
 * The entire consumer-written "adapter" surface: a one-line function that
 * pushes the active language into the consumer's i18n library.
 *
 * The library owns the active-language *value* (see {@link LocalizedLanguage});
 * the activator is the push-only bridge from that value to whatever actually
 * renders translated text (ngx-translate, Transloco, a custom store, ...).
 * Because it is provided as a factory that runs in an injection context, the
 * activator can `inject()` its i18n service:
 *
 *   routing.provide(() => {
 *     const translate = inject(TranslateService);
 *     return (lang) => translate.use(lang);   // <- the whole adapter
 *   });
 *
 * The library normalizes the language before calling the activator, so the
 * activator never needs the config or `normalizeLanguage`.
 * ---------------------------------------------------------------------------
 */

import { InjectionToken } from '@angular/core';

/**
 * Activates a language in the consumer's i18n library. Called once at startup
 * with the initial language and again on every {@link LocalizedLanguage.set}.
 * Fire-and-forget — any async loading the i18n library does is its own concern.
 */
export type LanguageActivator<TLanguage extends string = string> = (language: TLanguage) => void;

/**
 * DI token holding the consumer's {@link LanguageActivator}. Bound by
 * `createLocalizedRouting(...).provide(activatorFactory)` via `useFactory`, so
 * the factory runs in an injection context.
 */
export const LANGUAGE_ACTIVATOR = new InjectionToken<LanguageActivator>('LANGUAGE_ACTIVATOR');
