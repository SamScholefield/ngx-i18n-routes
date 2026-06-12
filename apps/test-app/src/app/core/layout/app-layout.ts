import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../app.paths';
import { LocalizedRoutePipe } from '../../localized-routing';
import { AuthState } from '../auth/auth-state';
import { Language, LanguageService } from '../i18n/language.service';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe, LocalizedRoutePipe],
  template: `
    <header class="app-header">
      <nav class="primary-nav">
        <a [routerLink]="[paths.FEATURE.USERS] | localizedRoute" routerLinkActive="active">
          {{ 'nav.users' | translate }}
        </a>
        <a [routerLink]="[paths.FEATURE.ADMIN] | localizedRoute" routerLinkActive="active">
          {{ 'nav.admin' | translate }}
        </a>
        <a [routerLink]="[paths.FEATURE.SETTINGS] | localizedRoute" routerLinkActive="active">
          {{ 'nav.settings' | translate }}
        </a>
        <a [routerLink]="[paths.FEATURE.MESSAGES] | localizedRoute" routerLinkActive="active">
          {{ 'nav.messages' | translate }}
        </a>
      </nav>
      <div class="user-area">
        <div class="lang-switch" role="group" aria-label="Language">
          @for (lang of languageService.available; track lang) {
            <button
              type="button"
              [class.active]="languageService.current() === lang"
              [attr.aria-pressed]="languageService.current() === lang"
              (click)="onLanguageChange(lang)"
            >
              {{ lang.toUpperCase() }}
            </button>
          }
        </div>
        @if (authState.user(); as user) {
          <span class="user-name">{{ user.name }}</span>
          <button type="button" (click)="onSignOut()">{{ 'header.signOut' | translate }}</button>
        }
      </div>
    </header>
    <main class="main-content">
      <router-outlet />
    </main>
    <footer class="app-footer">{{ 'app.name' | translate }}</footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .main-content {
      max-width: 1440px;
      margin: 0 auto;
      width: 100%;
      flex-grow: 1;
    }
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0 1.5rem;
      height: 4rem;
      border-bottom: 1px solid #ddd;
      background: #fafafa;
    }
    .primary-nav {
      display: flex;
      gap: 1rem;
    }
    .primary-nav a {
      text-decoration: none;
      color: inherit;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
    }
    .primary-nav a.active {
      background: #e6e6ff;
      font-weight: 600;
    }
    .user-area {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .lang-switch {
      display: inline-flex;
      border: 1px solid #ccc;
      border-radius: 4px;
      overflow: hidden;
    }
    .lang-switch button {
      border: 0;
      background: transparent;
      padding: 0.25rem 0.5rem;
      font: inherit;
      cursor: pointer;
      color: inherit;
    }
    .lang-switch button.active {
      background: #4040c0;
      color: #fff;
    }
    .lang-switch button + button {
      border-left: 1px solid #ccc;
    }

    .app-footer {
      padding: 0.5rem 1.5rem;
      border-top: 1px solid #ddd;
      background: #fafafa;
      font-size: 0.85rem;
      color: #555;
    }
  `,
})
export class AppLayout {
  protected readonly authState = inject(AuthState);
  protected readonly languageService = inject(LanguageService);
  private readonly router = inject(Router);
  protected readonly paths = APP_PATHS;

  onSignOut(): void {
    this.authState.signOut();
    this.router.navigateByUrl(APP_PATHS.LOGIN);
  }

  onLanguageChange(language: Language): void {
    this.languageService.use(language);
  }
}
