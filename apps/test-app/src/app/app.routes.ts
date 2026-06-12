import { Routes } from '@angular/router';

import { APP_PATHS } from './app.paths';
import { authGuard } from './core/guards/auth.guard';
import { loginGuard } from './core/guards/login.guard';
import { createLocalizedSegmentMatcher } from './localized-routing';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: APP_PATHS.FEATURE.USERS,
  },
  {
    matcher: createLocalizedSegmentMatcher('login'),
    data: { i18nToken: 'login' },
    canActivate: [loginGuard],
    loadComponent: () => import('./core/layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      {
        path: '',
        loadComponent: () => import('./core/auth/login/login').then((m) => m.Login),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/app-layout').then((m) => m.AppLayout),
    children: [
      {
        matcher: createLocalizedSegmentMatcher('users'),
        data: { i18nToken: 'users' },
        loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
      },
      {
        matcher: createLocalizedSegmentMatcher('admin'),
        data: { i18nToken: 'admin' },
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
      {
        matcher: createLocalizedSegmentMatcher('settings'),
        data: { i18nToken: 'settings' },
        loadChildren: () =>
          import('./features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
      },
      {
        matcher: createLocalizedSegmentMatcher('messages'),
        data: { i18nToken: 'messages' },
        loadChildren: () =>
          import('./features/messages/messages.routes').then((m) => m.MESSAGES_ROUTES),
      },
      {
        path: '**',
        loadComponent: () =>
          import('./core/layout/page-not-found/page-not-found').then((m) => m.PageNotFound),
      },
    ],
  },
];
