import { Routes } from '@angular/router';

import { routing } from './core/i18n/localized-routing';

export const routes: Routes = [
  {
    // Single application shell — every feature is public static content.
    path: '',
    loadComponent: () => import('./core/layout/app-layout').then((m) => m.AppLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      routing.route('roles', {
        loadChildren: () => import('./features/roles/roles.routes').then((m) => m.ROLES_ROUTES),
      }),
      routing.route('users', {
        loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
      }),
      routing.route('groups', {
        loadChildren: () => import('./features/groups/groups.routes').then((m) => m.GROUPS_ROUTES),
      }),
      routing.route('licensing', {
        loadChildren: () =>
          import('./features/licensing/licensing.routes').then((m) => m.LICENSING_ROUTES),
      }),
      routing.route('audit', {
        loadChildren: () => import('./features/audit/audit.routes').then((m) => m.AUDIT_ROUTES),
      }),
      {
        path: '**',
        data: { titleKey: 'pageNotFound.title' },
        loadComponent: () =>
          import('./core/layout/page-not-found/page-not-found').then((m) => m.PageNotFound),
      },
    ],
  },
];
