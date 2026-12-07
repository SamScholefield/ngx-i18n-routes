import { Routes } from '@angular/router';

import { routing } from './localized-routing';
import { HomePage, UserPage, UsersPage } from './pages';

export const routes: Routes = [
  routing.route('users', {
    children: [
      routing.route('all', { component: UsersPage, title: 'Users' }),
      routing.route('detail', {
        children: [{ path: ':id', component: UserPage, title: 'User' }],
      }),
    ],
  }),
  { path: '', pathMatch: 'full', component: HomePage, title: 'Home' },
];
