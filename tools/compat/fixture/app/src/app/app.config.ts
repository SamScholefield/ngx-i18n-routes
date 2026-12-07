import { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideLocalizedRouteAnnouncer } from 'ngx-i18n-routes';

import { routes } from './app.routes';
import { routing } from './localized-routing';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    // A real app activates its translations here. This one has no text to translate.
    routing.provide(() => () => undefined),
    provideLocalizedRouteAnnouncer(),
  ],
};
