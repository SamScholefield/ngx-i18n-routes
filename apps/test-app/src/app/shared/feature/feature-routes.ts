import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { routing } from '../../core/i18n/localized-routing';
import { FeatureRow } from './feature-row';

/**
 * feature-routes.ts
 * ---------------------------------------------------------------------------
 * The shared routing shape every feature uses, so each feature's own
 * `*.routes.ts` is just configuration (its token + sample rows):
 *
 *   /<feature>            → redirect to the localized list
 *   /<feature>/list       → static list      (matcher 'list',   token translated)
 *   /<feature>/detail/:id → static detail    (matcher 'detail', token translated;
 *                                              :id passes through verbatim)
 *
 * The `feature` token is the i18n namespace and the canonical first URL segment;
 * `rows` and `feature` reach the shared components through route `data` +
 * `withComponentInputBinding()`.
 * ---------------------------------------------------------------------------
 */
export function featureRoutes(feature: string, rows: FeatureRow[]): Routes {
  return [
    { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
    routing.route('list', {
      data: { feature, rows, titleKey: `${feature}.list.title` },
      loadComponent: () => import('./feature-list').then((m) => m.FeatureListComponent),
    }),
    routing.route('detail', {
      children: [
        {
          path: ':id',
          data: { feature, titleKey: `${feature}.detail.title` },
          loadComponent: () => import('./feature-detail').then((m) => m.FeatureDetailComponent),
        },
      ],
    }),
  ];
}
