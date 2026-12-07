/**
 * preferred-languages.ts
 * ---------------------------------------------------------------------------
 * The visitor's preferred languages, as their browser reports them: the last
 * source the starting language is taken from before the default, used when
 * neither a stored choice nor the entry URL names a language.
 *
 * In the browser that is `navigator.languages`; on the server it is the
 * `Accept-Language` header of the request being rendered.
 * ---------------------------------------------------------------------------
 */

import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, REQUEST } from '@angular/core';

/**
 * The visitor's preferred languages, most preferred first. Must run in an
 * injection context.
 */
export function injectPreferredLanguages(): readonly string[] {
  const document = inject(DOCUMENT);
  if (isPlatformBrowser(inject(PLATFORM_ID))) {
    const navigator = document.defaultView?.navigator;
    if (navigator?.languages?.length) {
      return navigator.languages;
    }
    return navigator?.language ? [navigator.language] : [];
  }
  // `@angular/ssr` provides the request; without it there is nothing to read.
  const request = inject(REQUEST, { optional: true });
  return parseAcceptLanguage(request?.headers.get('accept-language'));
}

/**
 * Picks the supported language the visitor prefers most.
 *
 * The preferences are tried in the visitor's order. For each one: an exact
 * match first (`pt-BR` = `pt-BR`), then the base language (`de-AT` matches
 * `de`, and `de` matches a supported `de-DE`). Case is ignored.
 *
 * @param preferences - Language tags, most preferred first.
 * @param supported - The application's languages.
 * @returns The first supported language a preference matches, or `null`.
 */
export function matchPreferredLanguage<TLanguage extends string>(
  preferences: readonly string[],
  supported: readonly TLanguage[],
): TLanguage | null {
  for (const preference of preferences) {
    const wanted = preference.trim().toLowerCase();
    if (wanted === '') {
      continue;
    }
    const wantedBase = baseLanguageOf(wanted);
    const match =
      supported.find((language) => language.toLowerCase() === wanted) ??
      supported.find((language) => language.toLowerCase() === wantedBase) ??
      supported.find((language) => baseLanguageOf(language.toLowerCase()) === wantedBase);
    if (match !== undefined) {
      return match;
    }
  }
  return null;
}

/** `de-at` → `de`. */
function baseLanguageOf(tag: string): string {
  return tag.split('-')[0];
}

/**
 * Reads an `Accept-Language` header into a list of language tags, most
 * preferred first: ordered by quality (`;q=`), in written order among equals,
 * without the `*` wildcard and without entries of quality 0.
 *
 * @example
 * parseAcceptLanguage('de-AT,de;q=0.9,en;q=0.8'); // -> ['de-AT', 'de', 'en']
 */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) {
    return [];
  }
  return header
    .split(',')
    .map((entry, position) => {
      const [tag, ...parameters] = entry.split(';').map((part) => part.trim());
      const quality = parameters.find((parameter) => parameter.toLowerCase().startsWith('q='));
      const weight = quality === undefined ? 1 : Number(quality.slice(2));
      // An unreadable quality is treated as not given.
      return { tag, weight: Number.isNaN(weight) ? 1 : weight, position };
    })
    .filter(({ tag, weight }) => tag !== '' && tag !== '*' && weight > 0)
    .sort((a, b) => b.weight - a.weight || a.position - b.position)
    .map(({ tag }) => tag);
}
