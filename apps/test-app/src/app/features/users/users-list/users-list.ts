import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { routing } from '../../../core/i18n/localized-routing';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-users-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page
      [title]="'users.list.title' | translate"
      [subtitle]="'users.list.subtitle' | translate"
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
export class UsersList {
  private readonly router = inject(Router);
  private readonly links = routing.injectLinks();

  protected readonly feature = APP_PATHS.FEATURE.USERS;
  protected readonly section = APP_PATHS.SECTION;
  protected readonly rows = [
    { id: 1, label: 'Ada Lovelace' },
    { id: 2, label: 'Grace Hopper' },
    { id: 3, label: 'Alan Turing' },
    { id: 4, label: 'Margaret Hamilton' },
    { id: 5, label: 'Dennis Ritchie' },
    { id: 6, label: 'Linus Torvalds' },
    { id: 7, label: 'Barbara Liskov' },
    { id: 8, label: 'Donald Knuth' },
    { id: 9, label: 'Frances Allen' },
    { id: 10, label: 'Tim Berners-Lee' },
    { id: 11, label: 'Vint Cerf' },
    { id: 12, label: 'Shafi Goldwasser' },
  ];

  protected goToDetail(id: number): void {
    // A number is written into the link as it is.
    this.router.navigate(this.links.commands(this.feature, this.section.DETAIL, id));
  }
}
