/**
 * localized-links.ts
 * ---------------------------------------------------------------------------
 * Building localized links in TypeScript.
 *
 * Because the localized routes use custom matchers (not `path` strings), the
 * router cannot spell a link in the active language by itself. Templates use
 * the `localizedRoute` pipe; code uses {@link LocalizedLinks}, which a consumer
 * gets from `routing.injectLinks()` with the token names checked against the
 * dictionary. Both share {@link localizeLinkParts}.
 *
 * Links are always absolute: a token names one level of the route tree, so a
 * list of tokens describes a path from the root.
 * ---------------------------------------------------------------------------
 */

import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, UrlTree } from '@angular/router';
import { filter } from 'rxjs';

import { LocalizedLanguage } from './localized-language';
import { LOCALIZED_ROUTING_CONFIG, RouteSegmentDictionary } from './localized-routing-config';
import { buildLocalizedUrlTree } from './localized-url-builder';
import { isRouteSegmentToken, translateSegment } from './route-segment-dictionary';

/**
 * A value that is written into a link exactly as it is, never translated.
 * Create one with {@link routeParam}; an object that merely looks like one is
 * not recognised.
 */
export interface RouteParam {
  readonly value: string | number;
}

/** What {@link routeParam} creates, and what the link code recognises. */
class MarkedRouteParam implements RouteParam {
  constructor(readonly value: string | number) {}
}

/**
 * Marks a value as a route parameter, so it is written into the link as it is.
 *
 * `routing.injectLinks().commands(...)` needs it for every string that is not
 * a dictionary token; that is what lets the compiler catch a misspelled token.
 * The `localizedRoute` pipe needs it only for a value that could equal a token
 * name (a record literally named "create", say), which it would otherwise
 * translate.
 *
 * @example
 * links.commands('users', 'detail', routeParam(user.slug));
 */
export function routeParam(value: string | number): RouteParam {
  return new MarkedRouteParam(value);
}

/**
 * One entry of a localized link:
 * - a dictionary token, spelled in the active language;
 * - a number, written as it is (an id);
 * - a {@link routeParam} value, written as it is;
 * - an object the router understands, such as matrix parameters
 *   (`{ sort: 'name' }`), passed through.
 *
 * A bare string that is not a token is a compile error: wrap it in
 * {@link routeParam}.
 */
export type LocalizedLinkPart<TToken extends string = string> =
  | TToken
  | number
  | RouteParam
  | object;

/**
 * Builds localized links in code. Get it from `routing.injectLinks()`.
 *
 * @typeParam TToken - the dictionary's token names.
 * @typeParam TLanguage - the configured languages.
 */
export interface LocalizedLinks<TToken extends string = string, TLanguage extends string = string> {
  /**
   * Router commands for an absolute link, spelled in the active language.
   * Pass the result to `router.navigate()` or bind it to `routerLink`.
   *
   * It reads the active-language signal, so a template binding or a `computed`
   * that calls it follows a language switch.
   *
   * @example
   * router.navigate(links.commands('users', 'detail', 42));
   * // en: /users/detail/42   de: /benutzer/details/42
   */
  commands(...parts: readonly LocalizedLinkPart<TToken>[]): unknown[];

  /**
   * The page the router is on, spelled in `language`: the same route, route
   * parameters, matrix parameters, query string and fragment. Use it for
   * language-switcher links and for `hreflang` alternates
   * (`router.serializeUrl(links.currentUrlIn('de'))`).
   *
   * A template binding or a `computed` that calls it follows navigation.
   */
  currentUrlIn(language: TLanguage): UrlTree;
}

/**
 * Turns link parts into an absolute router command list in `language`: tokens
 * are translated, {@link RouteParam} values are unwrapped, everything else is
 * passed through.
 */
export function localizeLinkParts(
  parts: readonly unknown[],
  language: string,
  dictionary: RouteSegmentDictionary,
): unknown[] {
  const commands = withFirstEntrySplit(parts).map((part) => {
    if (typeof part === 'string' && isRouteSegmentToken(part, dictionary)) {
      return translateSegment(part, language, dictionary);
    }
    return part instanceof MarkedRouteParam ? part.value : part;
  });
  return ['/', ...commands];
}

/**
 * `routerLink` is usually written with a leading slash, and Angular reads one
 * on the first entry only: `['/users', id]`, `['/', 'users']` and
 * `['/users/detail', id]` all name a path from the root. The first entry is
 * read the same way here: split at its slashes, so that each piece is a part
 * like any other. Without this the slash would be taken for a value and
 * escaped into the URL (`/%2F/users`).
 */
function withFirstEntrySplit(parts: readonly unknown[]): readonly unknown[] {
  const [first, ...rest] = parts;
  if (typeof first !== 'string' || !first.startsWith('/')) {
    return parts;
  }
  return [...first.split('/').filter((piece) => piece !== ''), ...rest];
}

/** The one implementation behind every `routing.injectLinks()`. */
@Injectable({ providedIn: 'root' })
export class LocalizedLinksService implements LocalizedLinks {
  private readonly config = inject(LOCALIZED_ROUTING_CONFIG);
  private readonly language = inject(LocalizedLanguage);
  private readonly router = inject(Router);

  /** Read by {@link currentUrlIn} so its callers are notified of a navigation. */
  private readonly lastNavigation = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)),
    { initialValue: null },
  );

  commands(...parts: readonly LocalizedLinkPart[]): unknown[] {
    return localizeLinkParts(parts, this.language.current(), this.config.dictionary);
  }

  currentUrlIn(language: string): UrlTree {
    this.lastNavigation();
    return buildLocalizedUrlTree(this.router, language, this.config.dictionary);
  }
}
