import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-licensing-detail',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page [title]="'licensing.detail.title' | translate" [subtitle]="id()">
      <dl class="props">
        <dt>{{ 'common.id' | translate }}</dt>
        <dd class="mono">{{ id() }}</dd>

        <dt>{{ 'props.type' | translate }}</dt>
        <dd>{{ feature + '.detail.title' | translate }}</dd>

        <dt>{{ 'props.status' | translate }}</dt>
        <dd>{{ 'props.active' | translate }}</dd>

        <dt>{{ 'props.created' | translate }}</dt>
        <dd class="mono">2026-02-04</dd>

        <dt>{{ 'common.path' | translate }}</dt>
        <dd class="mono">/{{ ([feature, section.DETAIL, id()] | localizedRoute).slice(1).join('/') }}</dd>
      </dl>

      <a class="btn" [routerLink]="[feature, section.LIST] | localizedRoute">
        ← {{ 'common.back' | translate }}
      </a>
    </app-page>
  `,
  styles: `
    .props {
      width: 100%;
      margin: 0 0 var(--space-6);
      display: grid;
      grid-template-columns: max-content 1fr;
      border-top: 1px solid var(--line);
    }
    .props dt,
    .props dd {
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--line);
    }
    .props dt {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-faint);
      padding-right: var(--space-6);
    }
    .props dd {
      margin: 0;
      color: var(--ink);
    }
  `,
})
export class LicensingDetail {
  readonly id = input.required<string>();
  protected readonly feature = APP_PATHS.FEATURE.LICENSING;
  protected readonly section = APP_PATHS.SECTION;
}
