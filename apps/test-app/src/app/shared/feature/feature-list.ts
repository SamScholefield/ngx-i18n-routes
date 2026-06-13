import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../app.paths';
import { PageComponent } from '../page/page';
import { FeatureRow } from './feature-row';

/**
 * feature-list.ts
 * ---------------------------------------------------------------------------
 * One static list page, shared by every feature. It is fully content-agnostic:
 * `feature` (the canonical route token / i18n namespace) and `rows` are bound
 * from route `data` via `withComponentInputBinding()`, so adding a feature
 * means adding a route file, not a component.
 *
 * Each row is a `routerLink` built from canonical tokens and piped through
 * `| localizedRoute`, so the hrefs re-spell live when the language switches
 * (e.g. `/users/detail/2` ↔ `/benutzer/details/2`).
 * ---------------------------------------------------------------------------
 */
@Component({
  selector: 'app-feature-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page
      [title]="feature() + '.list.title' | translate"
      [subtitle]="feature() + '.list.subtitle' | translate"
    >
      <ul class="rows card">
        @for (row of rows(); track row.id) {
          <li>
            <a
              class="row-link"
              [routerLink]="[feature(), section.DETAIL, row.id] | localizedRoute"
            >
              <span class="row-link__label">{{ row.label }}</span>
              <span class="row-link__meta">
                <span class="chip">#{{ row.id }}</span>
                <span class="row-link__arrow" aria-hidden="true">→</span>
              </span>
            </a>
          </li>
        }
      </ul>
    </app-page>
  `,
  styles: `
    .row-link__arrow {
      color: var(--accent);
    }
  `,
})
export class FeatureListComponent {
  /** Canonical feature token, also the i18n namespace (e.g. `users`). */
  readonly feature = input.required<string>();
  /** Static sample rows, supplied by the feature's route data. */
  readonly rows = input.required<FeatureRow[]>();

  protected readonly section = APP_PATHS.SECTION;
}
