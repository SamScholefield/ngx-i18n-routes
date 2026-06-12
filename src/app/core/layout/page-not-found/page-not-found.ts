import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../../app.paths';

@Component({
  selector: 'app-page-not-found',
  imports: [TranslatePipe],
  template: `
    <section class="not-found">
      <h1>{{ 'pageNotFound.title' | translate }}</h1>
      <p>{{ 'pageNotFound.message' | translate: { url: attemptedUrl() } }}</p>
      <button type="button" (click)="navigateHome()">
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
    }
    .not-found {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      align-items: center;
      padding: 2rem;
    }
    h1 { margin: 0; }
    code { font-family: ui-monospace, SFMono-Regular, monospace; }
    button { padding: 0.5rem 1rem; font: inherit; cursor: pointer; }
  `,
})
export class PageNotFound {
  private readonly router = inject(Router);

  readonly attemptedUrl = signal(this.router.url);

  navigateHome(): void {
    this.router.navigateByUrl(APP_PATHS.ROOT, { replaceUrl: true });
  }
}
