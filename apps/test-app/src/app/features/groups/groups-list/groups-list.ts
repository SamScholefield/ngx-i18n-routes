import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe, routeParam } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { routing } from '../../../core/i18n/localized-routing';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-groups-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page
      [title]="'groups.list.title' | translate"
      [subtitle]="'groups.list.subtitle' | translate"
    >
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col" class="data-table__id">{{ 'common.id' | translate }}</th>
              <th scope="col">{{ 'common.name' | translate }}</th>
              <th scope="col">{{ 'common.path' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows; track row.id) {
              <tr (click)="goToDetail(row.id)">
                <td class="data-table__id">{{ row.id }}</td>
                <td>
                  <a [routerLink]="[feature, section.DETAIL, row.id] | localizedRoute">{{ row.label }}</a>
                </td>
                <td class="data-table__path">/{{ ([feature, section.DETAIL, row.id] | localizedRoute).slice(1).join('/') }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-page>
  `,
})
export class GroupsList {
  private readonly router = inject(Router);
  private readonly links = routing.injectLinks();

  protected readonly feature = APP_PATHS.FEATURE.GROUPS;
  protected readonly section = APP_PATHS.SECTION;
  protected readonly rows = [
    { id: '1', label: 'Platform' },
    { id: '2', label: 'Design' },
    { id: '3', label: 'Operations' },
    { id: '4', label: 'Engineering' },
    { id: '5', label: 'Security' },
    { id: '6', label: 'Data Science' },
    { id: '7', label: 'Product' },
    { id: '8', label: 'Marketing' },
    { id: '9', label: 'Finance' },
    { id: '10', label: 'Legal' },
    { id: '11', label: 'Customer Success' },
  ];

  protected goToDetail(id: string): void {
    // The token names are checked against the dictionary; a string that is not
    // a token is marked as a parameter value.
    this.router.navigate(this.links.commands(this.feature, this.section.DETAIL, routeParam(id)));
  }
}
