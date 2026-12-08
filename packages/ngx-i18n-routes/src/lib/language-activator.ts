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
 *
 * What the activator returns tells the library whether texts are being loaded:
 * see {@link LanguageActivator}.
 * ---------------------------------------------------------------------------
 */

import { ErrorHandler, inject, Injectable, InjectionToken } from '@angular/core';
import { firstValueFrom, isObservable } from 'rxjs';

/**
 * Activates a language in the consumer's i18n library. Called once at startup
 * with the starting language and again on every {@link LocalizedLanguage.set}
 * that changes the language.
 *
 * It may return a promise or an observable that stands for "the texts of this
 * language are being loaded" (`translate.use(language)` of ngx-translate
 * returns one):
 *
 * - **For the starting language** the application does not start until the
 *   promise resolves, or the observable emits its first value or completes.
 *   The first paint then has its texts, in the browser and on the server.
 * - **On a switch** nothing waits: the address, the links and `<html lang>`
 *   change at once, and the texts follow when they arrive.
 * - **A failure** (a rejected promise, an observable that errors) is reported
 *   to the application's `ErrorHandler`. It never keeps the application from
 *   starting.
 *
 * Anything else it returns is ignored, and nothing waits.
 */
export type LanguageActivator<TLanguage extends string = string> = (language: TLanguage) => unknown;

/**
 * DI token holding the consumer's {@link LanguageActivator}. Bound by
 * `createLocalizedRouting(...).provide(activatorFactory)` via `useFactory`, so
 * the factory runs in an injection context.
 */
export const LANGUAGE_ACTIVATOR = new InjectionToken<LanguageActivator>('LANGUAGE_ACTIVATOR');

/**
 * Calls the consumer's activator and follows what it returns. Internal: the
 * language store activates through it, and the application's start waits on
 * {@link starting}.
 */
@Injectable({ providedIn: 'root' })
export class LanguageActivation {
  private readonly activator = inject(LANGUAGE_ACTIVATOR);
  private readonly errorHandler = inject(ErrorHandler);

  /**
   * The activation of the starting language, set by the language store when
   * it is created. `null` when the activator gave nothing to wait for.
   */
  starting: Promise<void> | null = null;

  /**
   * Activates `language` in the consumer's i18n library.
   *
   * @returns A promise that resolves once the texts the activator is loading
   *   are there, or `null` when it returned nothing to wait for. The promise
   *   never rejects: a failed load goes to the application's `ErrorHandler`.
   */
  activate(language: string): Promise<void> | null {
    const returned = this.activator(language);
    // Subscribing is what starts an observable that does its work on
    // subscription, so it is done for every activation, not only where the
    // result is waited for.
    const loading = isObservable(returned)
      ? firstValueFrom(returned, { defaultValue: undefined })
      : returned;
    if (!isPromiseLike(loading)) {
      return null;
    }
    return Promise.resolve(loading).then(
      () => undefined,
      (error: unknown) => this.errorHandler.handleError(error),
    );
  }
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}
