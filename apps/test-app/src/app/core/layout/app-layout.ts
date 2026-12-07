import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../app.paths';
import { routing, SupportedLanguage } from '../i18n/localized-routing';

/**
 * The single application shell: a header with the localized feature nav and the
 * EN/DE language switch, plus the routed page. There is no auth — every feature
 * is public static content. The nav links go through `| localizedRoute`, so
 * their hrefs (and the address bar) re-spell live when the language changes.
 *
 * Accessibility: a skip link jumps past the header to the focusable <main>;
 * the active nav link carries `aria-current="page"`; and the language toggles
 * are labelled with their full language name in their own language. Page
 * changes and language switches are announced by the library's route announcer
 * (see app.config.ts), which adds its own live region to the page.
 *
 * The active nav link comes from `routeState.isActive(token)`, not from
 * `routerLinkActive`: a language switch rewrites the URL without navigating,
 * which leaves `Router.url` (and so `routerLinkActive`) on the old spelling,
 * while the matched route's tokens are the same in every language.
 */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, TranslatePipe, LocalizedRoutePipe],
  template: `
    <a class="skip-link" href="#main-content">{{ 'a11y.skipToContent' | translate }}</a>

    <header class="app-header">
      <a class="brand" [routerLink]="['/']">
        <span class="brand__mark" aria-hidden="true">{{ '{ }' }}</span>
        <span class="brand__text">
          <span class="brand__name">{{ 'app.name' | translate }}</span>
          <span class="brand__tag">{{ 'app.tagline' | translate }}</span>
        </span>
      </a>

      <nav class="primary-nav" [attr.aria-label]="'a11y.primaryNav' | translate">
        @for (item of navItems; track item.path) {
          <a
            [routerLink]="[item.path] | localizedRoute"
            [class.active]="routeState.isActive(item.path)"
            [attr.aria-current]="routeState.isActive(item.path) ? 'page' : null"
          >
            {{ item.labelKey | translate }}
          </a>
        }
      </nav>

      <div class="lang-switch" role="group" [attr.aria-label]="'common.language' | translate">
        @for (lang of language.supported; track lang) {
          <button
            type="button"
            [lang]="lang"
            [attr.aria-label]="langNames[lang]"
            [class.active]="language.current() === lang"
            [attr.aria-pressed]="language.current() === lang"
            (click)="onLanguageChange(lang)"
          >
            {{ lang.toUpperCase() }}
          </button>
        }
      </div>
    </header>

    <main id="main-content" class="main-content" tabindex="-1">
      <router-outlet />
    </main>

    <footer class="app-footer">
      <span>{{ 'app.name' | translate }}</span>
      <span class="app-footer__hint mono" aria-hidden="true">/{{ language.current() }}/…</span>
    </footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .app-header {
      display: flex;
      align-items: stretch;
      gap: var(--space-5);
      padding: 0 var(--space-5);
      height: 3.75rem;
      background: var(--paper-raised);
      border-bottom: 1px solid var(--line-strong);
      position: sticky;
      top: 0;
      z-index: var(--z-header);
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: var(--space-3);
      text-decoration: none;
      color: inherit;
    }
    .brand__mark {
      font-family: var(--font-mono);
      font-weight: 600;
      font-size: 0.95rem;
      line-height: 1;
      color: var(--accent-deep);
      border: 1px solid var(--accent);
      border-radius: var(--radius-sm);
      padding: 0.1rem 0.35rem;
    }
    .brand__text {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }
    .brand__name {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 0.95rem;
    }
    .brand__tag {
      font-family: var(--font-mono);
      font-size: 0.64rem;
      letter-spacing: 0.02em;
      color: var(--ink-faint);
    }
    .primary-nav {
      display: flex;
      align-self: stretch;
      gap: var(--space-2);
      margin-left: auto;
      flex-wrap: wrap;
    }
    .primary-nav a {
      display: inline-flex;
      align-items: center;
      text-decoration: none;
      color: var(--ink-soft);
      padding: 0 var(--space-2);
      font-size: 0.85rem;
      font-weight: 500;
      border-bottom: 2px solid transparent;
    }
    .primary-nav a:hover {
      color: var(--ink);
    }
    .primary-nav a.active {
      color: var(--ink);
      font-weight: 600;
      border-bottom-color: var(--accent);
    }
    .lang-switch {
      display: inline-flex;
      align-self: center;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-sm);
      overflow: hidden;
    }
    .lang-switch button {
      border: 0;
      background: var(--paper-raised);
      padding: var(--space-2) var(--space-3);
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 500;
      letter-spacing: 0.04em;
      cursor: pointer;
      color: var(--ink-soft);
    }
    .lang-switch button + button {
      border-left: 1px solid var(--line-strong);
    }
    .lang-switch button.active {
      background: var(--accent);
      color: #161616;
      font-weight: 600;
    }
    .lang-switch button:focus-visible {
      outline-offset: -2px;
    }
    .main-content {
      width: 100%;
      max-width: 1440px;
      margin-inline: auto;
      flex-grow: 1;
    }
    .main-content:focus {
      outline: none;
    }
    .app-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: var(--space-3) var(--space-5);
      border-top: 1px solid var(--line);
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--ink-faint);
    }
    .app-footer__hint {
      color: var(--ink-faint);
    }
    @media (max-width: 720px) {
      .app-header {
        height: auto;
        align-items: center;
        flex-wrap: wrap;
        padding: var(--space-3) var(--space-4);
      }
      .primary-nav {
        order: 3;
        width: 100%;
        margin-left: 0;
      }
      .primary-nav a {
        padding: var(--space-2) var(--space-2);
      }
    }
  `,
})
export class AppLayout {
  // Typed with the app's languages: `current()` is `'en' | 'de'`, and
  // `set('fr')` would not compile.
  protected readonly language = routing.injectLanguage();
  protected readonly routeState = routing.injectRouteState();
  protected readonly paths = APP_PATHS;

  /** Full language names, in their own language, for the switch's a11y labels. */
  protected readonly langNames: Record<SupportedLanguage, string> = {
    en: 'English',
    de: 'Deutsch',
  };

  protected readonly navItems = [
    { path: APP_PATHS.FEATURE.ROLES, labelKey: 'nav.roles' },
    { path: APP_PATHS.FEATURE.USERS, labelKey: 'nav.users' },
    { path: APP_PATHS.FEATURE.GROUPS, labelKey: 'nav.groups' },
    { path: APP_PATHS.FEATURE.LICENSING, labelKey: 'nav.licensing' },
    { path: APP_PATHS.FEATURE.AUDIT, labelKey: 'nav.audit' },
  ];

  onLanguageChange(language: SupportedLanguage): void {
    this.language.set(language);
  }
}
