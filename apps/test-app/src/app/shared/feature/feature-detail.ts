import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../app.paths';
import { PageComponent } from '../page/page';

/**
 * feature-detail.ts
 * ---------------------------------------------------------------------------
 * One static detail page, shared by every feature. This is the param
 * pass-through demo: `id` is bound from the `:id` route param and `feature`
 * from route `data` (both via `withComponentInputBinding()`). The id is shown
 * verbatim — the localized matcher translates the word segments around it
 * (`/users/detail/2` ↔ `/benutzer/details/2`) while the id is copied through
 * untouched. No forms, no state.
 * ---------------------------------------------------------------------------
 */
@Component({
  selector: 'app-feature-detail',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page [title]="(feature() + '.detail.title' | translate) + ' #' + id()">
      <div class="stack">
        <p class="detail__lead card">
          {{ feature() + '.detail.lead' | translate: { id: id() } }}
        </p>
        <a class="btn" [routerLink]="[feature(), section.LIST] | localizedRoute">
          ← {{ 'common.back' | translate }}
        </a>
      </div>
    </app-page>
  `,
  styles: `
    .detail__lead {
      margin: 0;
      padding: var(--space-5);
      color: var(--ink-soft);
      border-left: 3px solid var(--accent);
    }
    .stack {
      align-items: flex-start;
    }
  `,
})
export class FeatureDetailComponent {
  /** Canonical feature token, also the i18n namespace (e.g. `users`). */
  readonly feature = input.required<string>();
  /** The `:id` path param — demonstrates pass-through through the localized URL. */
  readonly id = input.required<string>();

  protected readonly section = APP_PATHS.SECTION;
}
