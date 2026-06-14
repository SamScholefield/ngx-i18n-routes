import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-groups-detail',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page [title]="'groups.detail.title' | translate" [subtitle]="id()">
      <div class="stack">
        <p class="detail__lead card">
          {{ 'groups.detail.lead' | translate: { id: id() } }}
        </p>
        <a class="btn" [routerLink]="[feature, section.LIST] | localizedRoute">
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
export class GroupsDetail {
  readonly id = input.required<string>();
  protected readonly feature = APP_PATHS.FEATURE.GROUPS;
  protected readonly section = APP_PATHS.SECTION;
}
