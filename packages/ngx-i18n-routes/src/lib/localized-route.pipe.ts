/**
 * localized-route.pipe.ts
 * ---------------------------------------------------------------------------
 * Generates a `routerLink` command array spelled in the active language.
 *
 * Because the localized routes use custom matchers (not `path` strings), the
 * router cannot generate localized links by itself. This pipe fills that gap:
 * it translates the canonical tokens you pass and leaves any non-token entries
 * (dynamic parameter values) untouched.
 *
 * It is intentionally IMPURE (`pure: false`) so links re-render when the
 * language changes. This is required for correctness: a PURE pipe memoizes on
 * input-argument identity and would NOT re-run when the language changes (the
 * input array `['user','create']` keeps the same reference), so the link would
 * go stale. The work per call is tiny (a short array map), so the impure cost
 * is negligible.
 *
 * This pipe is i18n-library-agnostic: it reads the active language only through
 * the {@link LANGUAGE_PROVIDER} port and the dictionary only through the
 * {@link LOCALIZED_ROUTING_CONFIG} token.
 * ---------------------------------------------------------------------------
 */

import { inject, Pipe, PipeTransform } from '@angular/core';

import { LANGUAGE_PROVIDER } from './language-provider';
import { LOCALIZED_ROUTING_CONFIG } from './localized-routing-config';
import { isRouteSegmentToken, translateSegment } from './route-segment-dictionary';

/**
 * Transforms an array of route commands into an absolute, language-correct
 * `routerLink` array.
 *
 * Each entry is handled independently:
 *   - if it is a known canonical token, it is translated to the active
 *     language;
 *   - otherwise it is passed through unchanged (this is how dynamic parameter
 *     values such as ids flow through).
 *
 * Edge case: if a parameter value happens to equal a token spelling (for
 * example a record literally named "create"), it would be translated. If that
 * is possible in your data, build such links manually instead of via the pipe.
 *
 * @example
 * <!-- Static localized link -->
 * <a [routerLink]="['user', 'create'] | localizedRoute">New user</a>
 * <!-- English: /user/create   German: /benutzer/erstellen -->
 *
 * <!-- Localized link with a dynamic id (the id passes through untouched) -->
 * <a [routerLink]="['user', userId()] | localizedRoute">View</a>
 * <!-- English: /user/123      German: /benutzer/123 -->
 */
@Pipe({ name: 'localizedRoute', pure: false })
export class LocalizedRoutePipe implements PipeTransform {
  private readonly languageProvider = inject(LANGUAGE_PROVIDER);
  private readonly config = inject(LOCALIZED_ROUTING_CONFIG);

  /**
   * @param commands - Route commands: canonical tokens to translate and/or
   *                   literal parameter values to keep as-is.
   * @returns An absolute command array beginning with `'/'`, ready for
   *          `routerLink`.
   */
  transform(commands: readonly string[]): string[] {
    const language = this.languageProvider.getCurrentLanguage();
    const dictionary = this.config.dictionary;

    const localizedCommands = commands.map((command) =>
      isRouteSegmentToken(command, dictionary)
        ? translateSegment(command, language, dictionary)
        : command,
    );

    return ['/', ...localizedCommands];
  }
}
