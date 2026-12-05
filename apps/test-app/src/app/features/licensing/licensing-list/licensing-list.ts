import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-licensing-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  providers: [LocalizedRoutePipe],
  template: `
    <app-page
      [title]="'licensing.list.title' | translate"
      [subtitle]="'licensing.list.subtitle' | translate"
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
export class LicensingList {
  private readonly router = inject(Router);
  private readonly localizedRoute = inject(LocalizedRoutePipe);

  protected readonly feature = APP_PATHS.FEATURE.LICENSING;
  protected readonly section = APP_PATHS.SECTION;
  protected readonly rows = [
    { id: '1', label: 'Enterprise' },
    { id: '2', label: 'Team' },
    { id: '3', label: 'Trial' },
    { id: '4', label: 'Starter' },
    { id: '5', label: 'Professional' },
    { id: '6', label: 'Education' },
    { id: '7', label: 'Open Source' },
    { id: '8', label: 'Government' },
    { id: '9', label: 'Non-Profit' },
    { id: '10', label: 'Developer' },
    { id: '11', label: 'Site License' },
  ];

  protected goToDetail(id: string): void {
    this.router.navigate(
      this.localizedRoute.transform([this.feature, this.section.DETAIL, id]),
    );
  }
}
