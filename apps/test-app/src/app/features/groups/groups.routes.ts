import { APP_PATHS } from '../../app.paths';
import { featureRoutes } from '../../shared/feature/feature-routes';

export const GROUPS_ROUTES = featureRoutes(APP_PATHS.FEATURE.GROUPS, [
  { id: '1', label: 'Platform' },
  { id: '2', label: 'Design' },
  { id: '3', label: 'Operations' },
]);
