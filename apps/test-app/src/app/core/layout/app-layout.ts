import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedLanguage, LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../app.paths';
import { LocalizedRouteAnnouncer } from '../a11y/localized-route-announcer';

/**
 * The single application shell: a header with the localized feature nav and the
 * EN/DE language switch, plus the routed page. There is no auth — every feature
 * is public static content. The nav links go through `| localizedRoute`, so
 * their hrefs (and the address bar) re-spell live when the language changes.
 *
 * Accessibility: a skip link jumps past the header to the focusable <main>;
 * the active nav link carries `aria-current="page"`; the language toggles are
 * labelled with their full language name in their own language; and a polite
 * live region announces page/title changes (driven by LocalizedRouteAnnouncer).
 */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, TranslatePipe, LocalizedRoutePipe],
  template: `
    <a class="skip-link" href="#main-content">{{ 'a11y.skipToContent' | translate }}</a>

    <header class="app-header">
      <a class="brand" [routerLink]="[paths.FEATURE.ROLES] | localizedRoute">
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
            [class.active]="item.path === announcer.activeFeature()"
            [attr.aria-current]="item.path === announcer.activeFeature() ? 'page' : null"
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

    <!-- Politely announces the active page title on navigation + language swap. -->
    <div class="visually-hidden" role="status" aria-live="polite">{{ announcer.message() }}</div>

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
      align-items: center;
      gap: var(--space-5);
      padding: 0 var(--space-6);
      height: 4.5rem;
      border-bottom: 1px solid var(--line);
      background: color-mix(in srgb, var(--paper-raised) 80%, transparent);
      backdrop-filter: blur(8px);
      position: sticky;
      top: 0;
      z-index: 10;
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
      color: var(--accent-deep);
      background: var(--accent-wash);
      border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
      border-radius: var(--radius-sm);
      padding: 0.1rem 0.4rem;
      letter-spacing: -0.05em;
    }
    .brand__text {
      display: flex;
      flex-direction: column;
      line-height: 1.1;
    }
    .brand__name {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1.05rem;
    }
    .brand__tag {
      font-size: 0.72rem;
      color: var(--ink-faint);
    }
    .primary-nav {
      display: flex;
      gap: var(--space-1);
      margin-left: auto;
      flex-wrap: wrap;
    }
    .primary-nav a {
      text-decoration: none;
      color: var(--ink-soft);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-sm);
      font-weight: 500;
    }
    .primary-nav a:hover {
      color: var(--ink);
      background: color-mix(in srgb, var(--accent-wash) 60%, transparent);
    }
    .primary-nav a.active {
      color: var(--accent-deep);
      background: var(--accent-wash);
    }
    .lang-switch {
      display: inline-flex;
      border: 1px solid var(--line-strong);
      border-radius: 999px;
      overflow: hidden;
      background: var(--paper-raised);
    }
    .lang-switch button {
      border: 0;
      background: transparent;
      padding: var(--space-2) var(--space-4);
      font: inherit;
      font-weight: 600;
      font-size: 0.8rem;
      letter-spacing: 0.02em;
      cursor: pointer;
      color: var(--ink-soft);
    }
    .lang-switch button.active {
      background: var(--accent);
      color: #fbf9f3;
    }
    .lang-switch button:focus-visible {
      outline-offset: -2px;
    }
    .main-content {
      width: 100%;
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
      padding: var(--space-3) var(--space-6);
      border-top: 1px solid var(--line);
      font-size: 0.82rem;
      color: var(--ink-faint);
    }
    .app-footer__hint {
      color: var(--ink-faint);
    }
    @media (max-width: 720px) {
      .app-header {
        height: auto;
        flex-wrap: wrap;
        padding: var(--space-3) var(--space-4);
      }
      .primary-nav {
        order: 3;
        width: 100%;
        margin-left: 0;
      }
    }
  `,
})
export class AppLayout {
  protected readonly language = inject(LocalizedLanguage);
  protected readonly announcer = inject(LocalizedRouteAnnouncer);
  protected readonly paths = APP_PATHS;

  /** Full language names, in their own language, for the switch's a11y labels. */
  protected readonly langNames: Record<string, string> = {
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

  onLanguageChange(language: string): void {
    this.language.set(language);
  }
}
