import { APP_PATHS } from '../../app.paths';
import { featureRoutes } from '../../shared/feature/feature-routes';

export const LICENSING_ROUTES = featureRoutes(APP_PATHS.FEATURE.LICENSING, [
  { id: '1', label: 'Enterprise' },
  { id: '2', label: 'Team' },
  { id: '3', label: 'Trial' },
]);
