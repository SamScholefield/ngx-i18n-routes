/**
 * localized-language.ts
 * ---------------------------------------------------------------------------
 * The library-owned active-language store — the single source of truth for
 * "which language is active right now".
 *
 * It deliberately owns only the language *value*, never the consumer's i18n
 * setup (loaders, fallback, available languages, translation files stay theirs).
 * The flow is push-only: the user sets the language here, which
 *   1. updates a SIGNAL synchronously — so the impure pipe and the URL hot-swap
 *      re-spell with zero lag (this is why the library is the source of truth
 *      rather than reading e.g. ngx-translate's `currentLang`, which only
 *      updates after the translation JSON loads),
 *   2. persists it (unless disabled),
 *   3. calls the consumer's {@link LanguageActivator} to load/activate the text,
 *   4. emits on `changes` (only for a switch, never for the starting language).
 *
 * The store works out the starting language itself when it is created (a
 * stored choice first, then the language the entry URL is written in, then the
 * default) and activates it, so it is right from the first read: there is no
 * separate "initialise" step to call or to forget.
 *
 * `set()` is the single entry point; route every language change through it.
 * It is also the only writer of the stored choice: startup reads storage but
 * never writes it, so a language that merely came from the entry URL is not
 * remembered as if the visitor had chosen it.
 * ---------------------------------------------------------------------------
 */

import { DOCUMENT, isPlatformBrowser, Location } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { LANGUAGE_ACTIVATOR, LanguageActivator } from './language-activator';
import { detectLanguageFromUrl } from './language-detection';
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';
import { normalizeLanguage } from './route-segment-dictionary';

const DEFAULT_STORAGE_KEY = 'ngx-i18n-routes:lang';

/**
 * The active-language store.
 *
 * `TLanguage` is the union of the configured languages. A plain
 * `inject(LocalizedLanguage)` needs no type argument and works with `string`;
 * `routing.injectLanguage()` returns the same store typed with the languages
 * passed to `createLocalizedRouting`, so `set('fr')` is a compile error in an
 * app configured for `'en' | 'de'`.
 */
@Injectable({ providedIn: 'root' })
export class LocalizedLanguage<TLanguage extends string = string> {
  // The tokens are untyped (one store serves the whole app); the config bound
  // to them is the one `TLanguage` was inferred from.
  private readonly config = inject(LOCALIZED_ROUTING_CONFIG) as LocalizedRoutingConfig<TLanguage>;
  private readonly activate = inject(LANGUAGE_ACTIVATOR) as LanguageActivator<TLanguage>;
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Resolved storage key, or `null` when persistence is disabled. */
  private readonly storageKey =
    this.config.persistence === false
      ? null
      : (this.config.persistence?.key ?? DEFAULT_STORAGE_KEY);

  /** Every language the app supports (from config). */
  readonly supported: readonly TLanguage[] = this.config.supportedLanguages;

  private readonly _current = signal<TLanguage>(this.resolveStartingLanguage());
  /** The active language, synchronous source of truth. Read this anywhere. */
  readonly current = this._current.asReadonly();

  private readonly _changes = new Subject<TLanguage>();
  /**
   * Emits on every {@link set} that changes the language. The starting
   * language is not a change and is never emitted.
   */
  readonly changes: Observable<TLanguage> = this._changes.asObservable();

  constructor() {
    const startingLanguage = this._current();
    this.reflectOnDocument(startingLanguage);
    // Tell the consumer's i18n library which language the app starts in.
    this.activate(startingLanguage);
  }

  /**
   * Switch the active language. The single entry point for language changes.
   * Updates the signal synchronously (lag-free URL/links), persists, activates
   * the consumer's i18n library, then emits on {@link changes}.
   *
   * Calling it with the language that is already active is still an explicit
   * choice, so it is stored, but nothing is re-activated or emitted.
   */
  set(language: TLanguage): void {
    const normalized = normalizeLanguage(language, this.config);
    this.persist(normalized);
    if (normalized === this._current()) {
      return;
    }
    this._current.set(normalized);
    this.reflectOnDocument(normalized);
    this.activate(normalized);
    this._changes.next(normalized);
  }

  /**
   * The language the app starts in: a stored choice wins over the entry URL,
   * and the entry URL wins over the default. Nothing is stored here, since only
   * {@link set} records a choice.
   *
   * The entry URL is read through Angular's `Location`, not `window.location`:
   * that is the path as the router sees it, with the base href removed and,
   * under hash routing, taken from the hash. On the server it is the URL of
   * the request being rendered, so the server renders the language of the URL
   * it was asked for.
   */
  private resolveStartingLanguage(): TLanguage {
    const stored = this.readStored();
    if (stored !== null) {
      return stored;
    }
    return detectLanguageFromUrl(this.location.path(), this.config);
  }

  /**
   * Accessibility: keeps `<html lang>` in step with the active language, so
   * assistive tech pronounces translated content correctly. Written directly
   * rather than from an effect, so it is in place as soon as the language is:
   * in the browser before the first paint, and on the server in the HTML that
   * is sent (`DOCUMENT` is the server's document there).
   */
  private reflectOnDocument(language: TLanguage): void {
    if (this.config.syncDocumentLang !== false) {
      this.document.documentElement.lang = language;
    }
  }

  /**
   * The stored language, or `null` when nothing usable is stored. Storage can
   * be missing, blocked by policy or throw on access; all of those read as
   * "nothing stored".
   */
  private readStored(): TLanguage | null {
    if (!this.runningInBrowser || this.storageKey === null) {
      return null;
    }
    let value: string | null;
    try {
      value = this.document.defaultView?.localStorage?.getItem(this.storageKey) ?? null;
    } catch {
      return null;
    }
    return this.config.supportedLanguages.find((language) => language === value) ?? null;
  }

  /**
   * Stores the language. A storage that is full, blocked or missing must never
   * break a language switch, so a failed write is dropped: the choice then
   * simply lasts for this page load only.
   */
  private persist(language: TLanguage): void {
    if (!this.runningInBrowser || this.storageKey === null) {
      return;
    }
    try {
      this.document.defaultView?.localStorage?.setItem(this.storageKey, language);
    } catch {
      // Not stored; nothing else to do.
    }
  }
}
