/**
 * localized-language.ts
 * ---------------------------------------------------------------------------
 * The library-owned active-language store — the single source of truth for
 * "which language is active right now".
 *
 * It deliberately owns only the language *value*, never the consumer's i18n
 * setup (loaders, fallback, available languages, translation files stay theirs).
 * The flow is push-only: the user (or a deep link) sets the language here, which
 *   1. updates a SIGNAL synchronously — so the impure pipe and the URL hot-swap
 *      re-spell with zero lag (this is why the library is the source of truth
 *      rather than reading e.g. ngx-translate's `currentLang`, which only
 *      updates after the translation JSON loads),
 *   2. persists it (unless disabled),
 *   3. calls the consumer's {@link LanguageActivator} to load/activate the text,
 *   4. emits on `changes` (only for user-driven changes — never on boot seed).
 *
 * `set()` is the single entry point; route every language change through it.
 * It is also the only writer of the stored choice: the boot-time `seed()` reads
 * storage but never writes it, so a language that merely came from the entry
 * URL is not remembered as if the visitor had chosen it.
 * ---------------------------------------------------------------------------
 */

import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { effect, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { LANGUAGE_ACTIVATOR } from './language-activator';
import { LOCALIZED_ROUTING_CONFIG } from './localized-routing-config';
import { normalizeLanguage } from './route-segment-dictionary';

const DEFAULT_STORAGE_KEY = 'ngx-i18n-routes:lang';

@Injectable({ providedIn: 'root' })
export class LocalizedLanguage {
  private readonly config = inject(LOCALIZED_ROUTING_CONFIG);
  private readonly activate = inject(LANGUAGE_ACTIVATOR);
  private readonly document = inject(DOCUMENT);
  private readonly runningInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Resolved storage key, or `null` when persistence is disabled. */
  private readonly storageKey =
    this.config.persistence === false
      ? null
      : (this.config.persistence?.key ?? DEFAULT_STORAGE_KEY);

  /** Every language the app supports (from config). */
  readonly supported: readonly string[] = this.config.supportedLanguages;

  private readonly _current = signal<string>(this.readStored() ?? this.config.defaultLanguage);
  /** The active language, synchronous source of truth. Read this anywhere. */
  readonly current = this._current.asReadonly();

  private readonly _changes = new Subject<string>();
  /** Emits on every user-driven {@link set} (never on the boot-time seed). */
  readonly changes: Observable<string> = this._changes.asObservable();

  // Accessibility: keep <html lang> in step with the active language so
  // assistive tech pronounces translated content correctly.
  private readonly _syncDocumentLang = effect(() => {
    const language = this._current();
    if (this.runningInBrowser && this.config.syncDocumentLang !== false) {
      this.document.documentElement.lang = language;
    }
  });

  /**
   * Switch the active language. The single entry point for language changes.
   * Updates the signal synchronously (lag-free URL/links), persists, activates
   * the consumer's i18n library, then emits on {@link changes}.
   *
   * Calling it with the language that is already active is still an explicit
   * choice, so it is stored, but nothing is re-activated or emitted.
   */
  set(language: string): void {
    const normalized = normalizeLanguage(language, this.config);
    this.persist(normalized);
    if (normalized === this._current()) {
      return;
    }
    this._current.set(normalized);
    this.activate(normalized);
    this._changes.next(normalized);
  }

  /**
   * Seed the initial language at startup (called once by the app initializer
   * with the URL-detected language). A persisted choice wins over the URL, and
   * the URL wins over the default. Nothing is stored here: only {@link set}
   * records a choice. Deliberately does NOT emit on {@link changes} — boot is
   * not a user change, and emitting would make the URL service rewrite the
   * address bar before the first navigation completes.
   */
  seed(initialFromUrl: string): void {
    const resolved = normalizeLanguage(this.readStored() ?? initialFromUrl, this.config);
    if (resolved !== this._current()) {
      this._current.set(resolved);
    }
    this.activate(resolved);
  }

  /**
   * The stored language, or `null` when nothing usable is stored. Storage can
   * be missing, blocked by policy or throw on access; all of those read as
   * "nothing stored".
   */
  private readStored(): string | null {
    if (!this.runningInBrowser || this.storageKey === null) {
      return null;
    }
    let value: string | null;
    try {
      value = this.document.defaultView?.localStorage?.getItem(this.storageKey) ?? null;
    } catch {
      return null;
    }
    const supported = this.config.supportedLanguages as readonly string[];
    return value !== null && supported.includes(value) ? value : null;
  }

  /**
   * Stores the language. A storage that is full, blocked or missing must never
   * break a language switch, so a failed write is dropped: the choice then
   * simply lasts for this page load only.
   */
  private persist(language: string): void {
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
