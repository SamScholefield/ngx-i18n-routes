import { APP_PATHS } from '../../app.paths';
import { featureRoutes } from '../../shared/feature/feature-routes';

export const USERS_ROUTES = featureRoutes(APP_PATHS.FEATURE.USERS, [
  { id: '1', label: 'Ada Lovelace' },
  { id: '2', label: 'Grace Hopper' },
  { id: '3', label: 'Alan Turing' },
]);
