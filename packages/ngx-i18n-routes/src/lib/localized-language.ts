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
 *   3. calls the consumer's {@link LanguageActivator} to load/activate the text
 *      (a switch never waits for the texts; the start of the application does,
 *      when the activator returns a promise or an observable),
 *   4. emits on `changes` (only for a switch, never for the starting language).
 *
 * The store works out the starting language itself when it is created (a
 * stored choice first, then the language the entry URL is written in, then the
 * browser's preferred languages, then the default) and activates it, so it is
 * right from the first read: there is no separate "initialise" step to call or
 * to forget.
 *
 * `set()` is the single entry point; route every language change through it.
 * It is also the only writer of the stored choice: startup reads storage but
 * never writes it, so a language that merely came from the entry URL is not
 * remembered as if the visitor had chosen it.
 * ---------------------------------------------------------------------------
 */

import { DOCUMENT, Location } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { LanguageActivation } from './language-activator';
import { identifyLanguageFromUrl } from './language-detection';
import { resolveLanguagePersistence } from './language-persistence';
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';
import { injectPreferredLanguages, matchPreferredLanguage } from './preferred-languages';
import { normalizeLanguage } from './route-segment-dictionary';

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
  private readonly activation = inject(LanguageActivation);
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);

  /** Where the choice is remembered, or `null` when persistence is disabled. */
  private readonly persistence = resolveLanguagePersistence(this.config.persistence);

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
    // Tell the consumer's i18n library which language the app starts in. The
    // application's start waits for the texts it loads, if it says it loads any.
    this.activation.starting = this.activation.activate(startingLanguage);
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
    this.activation.activate(normalized);
    this._changes.next(normalized);
  }

  /**
   * The language the app starts in, from the first source that names one:
   *   1. the stored choice,
   *   2. the entry URL, when its spelling points to one language,
   *   3. the browser's preferred languages (unless turned off),
   *   4. the default language.
   * Nothing is stored here, since only {@link set} records a choice.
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
    const fromUrl = identifyLanguageFromUrl(this.location.path(), this.config);
    if (fromUrl !== null) {
      return fromUrl;
    }
    if (this.config.browserLanguageFallback !== false) {
      const preferred = matchPreferredLanguage(
        injectPreferredLanguages(),
        this.config.supportedLanguages,
      );
      if (preferred !== null) {
        return preferred;
      }
    }
    return this.config.defaultLanguage;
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
   * be missing, blocked by policy or throw on access, and a custom persistence
   * can fail in its own ways; all of those read as "nothing stored".
   */
  private readStored(): TLanguage | null {
    let value: string | null;
    try {
      value = this.persistence?.read() ?? null;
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
    try {
      this.persistence?.write(language);
    } catch {
      // Not stored; nothing else to do.
    }
  }
}
