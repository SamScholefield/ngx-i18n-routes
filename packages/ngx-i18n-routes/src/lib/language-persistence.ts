/**
 * language-persistence.ts
 * ---------------------------------------------------------------------------
 * Where the visitor's language choice is remembered between visits.
 *
 * The language store only needs two operations, {@link LanguagePersistence}:
 * read what is stored, and write a choice. The library ships two
 * implementations (`localStorage`, the default, and a cookie) and accepts a
 * custom one.
 *
 * The two built-ins differ in one important way: the server cannot see the
 * browser's `localStorage`, but a cookie is sent with every request. With
 * {@link cookiePersistence} the server renders the language the visitor chose
 * on the first response.
 * ---------------------------------------------------------------------------
 */

import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, REQUEST } from '@angular/core';

/**
 * Reads and writes the visitor's language choice.
 *
 * The library calls {@link read} once, at startup, and {@link write} each time
 * the visitor switches language (`LocalizedLanguage.set()`); it never writes
 * on its own. Either method may throw: a failed read counts as "nothing
 * stored" and a failed write is dropped, so persistence can never break
 * startup or a switch.
 */
export interface LanguagePersistence {
  /**
   * The stored language, or `null` when nothing is stored. A value that is not
   * one of the supported languages is ignored.
   */
  read(): string | null;
  /** Remembers the language the visitor chose. */
  write(language: string): void;
}

/**
 * How the active language is remembered between visits:
 * - `false`: it is not;
 * - `{ key }`: in `localStorage` under `key` (the default, with the key
 *   `'ngx-i18n-routes:lang'`);
 * - a factory returning a {@link LanguagePersistence}: anywhere else. Use
 *   {@link cookiePersistence}, or write your own. The factory runs in an
 *   injection context, so it can `inject()` what it needs.
 */
export type PersistenceConfig = false | { readonly key?: string } | (() => LanguagePersistence);

/** The `localStorage` key used when none is configured. */
export const DEFAULT_STORAGE_KEY = 'ngx-i18n-routes:lang';

/**
 * Turns the configured persistence into the object the store reads and writes
 * through, or `null` when persistence is off. Must run in an injection context.
 */
export function resolveLanguagePersistence(
  config: PersistenceConfig | undefined,
): LanguagePersistence | null {
  if (config === false) {
    return null;
  }
  if (typeof config === 'function') {
    return config();
  }
  return localStoragePersistence(config?.key ?? DEFAULT_STORAGE_KEY);
}

/**
 * Persistence in the browser's `localStorage`. On the server there is none, so
 * nothing is read or written there.
 */
function localStoragePersistence(key: string): LanguagePersistence {
  const document = inject(DOCUMENT);
  const runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  // Looked up on every use: merely touching `localStorage` can throw when
  // storage is blocked, and that must surface inside read()/write().
  const storage = () => (runningInBrowser ? document.defaultView?.localStorage : undefined);

  return {
    read: () => storage()?.getItem(key) ?? null,
    write: (language) => storage()?.setItem(key, language),
  };
}

/** Options for {@link cookiePersistence}. Every one is optional. */
export interface CookiePersistenceOptions {
  /** The cookie's name. Default `'ngx-i18n-routes-lang'`. */
  readonly name?: string;
  /** The `Path` attribute. Default `'/'`, the whole site. */
  readonly path?: string;
  /** The `Max-Age` attribute, in seconds. Default one year. */
  readonly maxAge?: number;
  /** The `SameSite` attribute. Default `'Lax'`. */
  readonly sameSite?: 'Lax' | 'Strict' | 'None';
  /**
   * The `Secure` attribute. By default it is set when the page is served over
   * HTTPS, and always with `sameSite: 'None'` (browsers require it).
   */
  readonly secure?: boolean;
  /** The `Domain` attribute, to share the choice across subdomains. Not set by default. */
  readonly domain?: string;
}

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/**
 * Remembers the language in a cookie instead of `localStorage`.
 *
 * A cookie travels with the request, so with server-side rendering the server
 * sees the visitor's choice and renders it on the first response: a returning
 * visitor gets their language straight away, with no switch after hydration.
 * In the browser it is read from and written to `document.cookie`; on the
 * server it is read from the request's `Cookie` header (Angular's `REQUEST`
 * token, provided by `@angular/ssr`) and never written.
 *
 * A language preference is a functional cookie; whether it needs consent where
 * your visitors are is for your application to decide.
 *
 * @example
 * createLocalizedRouting({
 *   supportedLanguages: ['en', 'de'],
 *   dictionary,
 *   persistence: cookiePersistence(),
 * });
 */
export function cookiePersistence(
  options: CookiePersistenceOptions = {},
): () => LanguagePersistence {
  const name = options.name ?? 'ngx-i18n-routes-lang';
  const path = options.path ?? '/';
  const maxAge = options.maxAge ?? ONE_YEAR_IN_SECONDS;
  const sameSite = options.sameSite ?? 'Lax';

  return () => {
    const document = inject(DOCUMENT);
    const runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    const request = inject(REQUEST, { optional: true });

    return {
      read: () => {
        const cookies = runningInBrowser ? document.cookie : (request?.headers.get('cookie') ?? '');
        return readCookie(cookies, name);
      },
      write: (language) => {
        if (!runningInBrowser) {
          return;
        }
        const secure =
          options.secure ?? (sameSite === 'None' || document.location?.protocol === 'https:');
        document.cookie = [
          `${name}=${encodeURIComponent(language)}`,
          `Path=${path}`,
          `Max-Age=${maxAge}`,
          `SameSite=${sameSite}`,
          ...(options.domain === undefined ? [] : [`Domain=${options.domain}`]),
          ...(secure ? ['Secure'] : []),
        ].join('; ');
      },
    };
  };
}

/**
 * Finds one cookie in a `Cookie` header or a `document.cookie` string.
 *
 * @returns The cookie's decoded value, or `null` when it is not there.
 */
function readCookie(cookies: string, name: string): string | null {
  for (const pair of cookies.split(';')) {
    const separator = pair.indexOf('=');
    if (separator === -1 || pair.slice(0, separator).trim() !== name) {
      continue;
    }
    const value = pair.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}
