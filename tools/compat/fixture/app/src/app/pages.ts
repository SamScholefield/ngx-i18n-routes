import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

@Component({
  template: `<h1>Home</h1>`,
})
export class HomePage {}

@Component({
  imports: [RouterLink, LocalizedRoutePipe],
  template: `
    <h1>Users</h1>
    <a id="first-user" [routerLink]="['users', 'detail', 7] | localizedRoute">User 7</a>
  `,
})
export class UsersPage {}

@Component({
  template: `<h1>User {{ id() }}</h1>`,
})
export class UserPage {
  /** Bound from the `:id` route parameter. */
  readonly id = input.required<string>();
}
