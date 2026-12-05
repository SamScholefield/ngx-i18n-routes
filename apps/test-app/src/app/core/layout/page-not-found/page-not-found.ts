import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../../app.paths';

@Component({
  selector: 'app-page-not-found',
  imports: [TranslatePipe],
  template: `
    <section class="not-found">
      <span class="not-found__code">404</span>
      <h1>{{ 'pageNotFound.title' | translate }}</h1>
      <p class="not-found__msg">
        {{ 'pageNotFound.message' | translate: { url: attemptedUrl() } }}
      </p>
      <button type="button" class="btn btn--primary" (click)="navigateHome()">
        {{ 'pageNotFound.goHome' | translate }}
      </button>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      padding: var(--space-8) var(--space-5);
    }
    .not-found {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      align-items: center;
      text-align: center;
      max-width: 38ch;
    }
    .not-found__code {
      font-family: var(--font-mono);
      font-size: 3rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      line-height: 1;
      color: var(--accent-deep);
    }
    h1 {
      font-size: clamp(1.5rem, 1.2rem + 1vw, 1.9rem);
    }
    .not-found__msg {
      margin: 0;
      color: var(--ink-soft);
      font-size: 0.95rem;
    }
  `,
})
export class PageNotFound {
  private readonly router = inject(Router);

  readonly attemptedUrl = signal(this.router.url);

  navigateHome(): void {
    this.router.navigateByUrl(APP_PATHS.ROOT, { replaceUrl: true });
  }
}
