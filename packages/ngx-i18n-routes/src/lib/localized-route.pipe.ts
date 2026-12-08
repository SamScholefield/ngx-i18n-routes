/**
 * localized-route.pipe.ts
 * ---------------------------------------------------------------------------
 * Generates a `routerLink` command array spelled in the active language.
 *
 * Because the localized routes use custom matchers (not `path` strings), the
 * router cannot generate localized links by itself. This pipe fills that gap:
 * it translates the canonical tokens you pass and leaves every other entry
 * (dynamic parameter values, matrix-parameter objects) untouched.
 *
 * It is intentionally IMPURE (`pure: false`) so links re-render when the
 * language changes. This is required for correctness: a PURE pipe memoizes on
 * input-argument identity and would NOT re-run when the language changes (the
 * input array `['user','create']` keeps the same reference), so the link would
 * go stale. The work per call is tiny (a short array map), so the impure cost
 * is negligible.
 *
 * This pipe is i18n-library-agnostic: it reads the active language from the
 * library-owned {@link LocalizedLanguage} store and the dictionary from the
 * {@link LOCALIZED_ROUTING_CONFIG} token.
 * ---------------------------------------------------------------------------
 */

import { inject, Pipe, PipeTransform } from '@angular/core';

import { LocalizedLanguage } from './localized-language';
import { localizeLinkParts } from './localized-links';
import { LOCALIZED_ROUTING_CONFIG } from './localized-routing-config';

/**
 * Transforms an array of route commands into an absolute, language-correct
 * `routerLink` array.
 *
 * Each entry is handled independently:
 *   - a string that is a known canonical token is translated to the active
 *     language;
 *   - anything else is passed through unchanged: a parameter value (a string
 *     or a number), or an object the router understands, such as matrix
 *     parameters.
 *
 * Edge case: a string parameter value that equals a token name (a record
 * literally named "create", say) would be translated. Wrap such a value in
 * `routeParam()` and it is written as it is.
 *
 * The link is always absolute, so a leading slash is not needed. One on the
 * first entry is accepted, the way `routerLink` is usually written:
 * `['/users', id]`, `['/', 'users', id]` and `['users', id]` give the same link.
 *
 * For links built in code, with the token names checked by the compiler, use
 * `routing.injectLinks()`.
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
  private readonly language = inject(LocalizedLanguage);
  private readonly config = inject(LOCALIZED_ROUTING_CONFIG);

  /**
   * @param commands - Route commands: canonical tokens to translate, and
   *                   parameter values or router objects to keep as they are.
   *                   `null` and `undefined` give `null`, which `routerLink`
   *                   renders as no link.
   * @returns An absolute command array beginning with `'/'`, ready for
   *          `routerLink`.
   */
  transform(commands: readonly unknown[]): unknown[];
  transform(commands: readonly unknown[] | null | undefined): unknown[] | null;
  transform(commands: readonly unknown[] | null | undefined): unknown[] | null {
    if (commands === null || commands === undefined) {
      return null;
    }
    return localizeLinkParts(commands, this.language.current(), this.config.dictionary);
  }
}
