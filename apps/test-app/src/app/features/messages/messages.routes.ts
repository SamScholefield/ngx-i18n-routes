import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { formDeactivateGuard } from '../../core/guards/form-deactivate.guard';
import { createLocalizedSegmentMatcher } from '../../localized-routing';
import { FormMode } from '../../shared/form-mode';

export const MESSAGES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./messages.outlet').then((m) => m.MessagesOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      {
        matcher: createLocalizedSegmentMatcher('list'),
        data: { i18nToken: 'list' },
        loadComponent: () => import('./messages-list/messages-list').then((m) => m.MessagesList),
      },
      {
        matcher: createLocalizedSegmentMatcher('create'),
        data: { i18nToken: 'create', formMode: FormMode.CREATE },
        loadComponent: () => import('./messages-form/messages-form').then((m) => m.MessagesForm),
        canDeactivate: [formDeactivateGuard],
      },
      {
        matcher: createLocalizedSegmentMatcher('edit'),
        data: { i18nToken: 'edit', formMode: FormMode.UPDATE },
        children: [
          {
            path: ':messageId',
            loadComponent: () =>
              import('./messages-form/messages-form').then((m) => m.MessagesForm),
            canDeactivate: [formDeactivateGuard],
          },
        ],
      },
    ],
  },
];
