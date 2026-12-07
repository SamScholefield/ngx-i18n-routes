/**
 * Test support, not part of the package: boots a real Angular router on the
 * in-memory platform location, wired the way a consumer wires the library
 * (`routing.route` + `routing.provide`).
 */

import { Location } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { Component, EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, Routes } from '@angular/router';

import {
  createLocalizedRouting,
  LocalizedRouting,
  LocalizedRoutingSetup,
} from '../lib/create-localized-routing';
import { LanguageActivator } from '../lib/language-activator';
import { RouteSegmentDictionary } from '../lib/localized-routing-config';

export type TestLanguage = 'en' | 'de';

export const testDictionary = {
  users: { en: 'users', de: 'benutzer' },
  all: { en: 'all', de: 'alle' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<TestLanguage>;

export type TestRouting = LocalizedRouting<TestLanguage, typeof testDictionary>;

@Component({ template: '' })
export class TestPage {}

/** The route tree every test app uses: `/`, `/users/all` and `/users/detail/:id`. */
export function testRoutes(routing: TestRouting): Routes {
  return [
    routing.route('users', {
      children: [
        routing.route('all', { component: TestPage, title: 'title.users.all' }),
        routing.route('detail', {
          children: [{ path: ':id', component: TestPage, title: 'title.users.detail' }],
        }),
      ],
    }),
    { path: '', pathMatch: 'full', component: TestPage, title: 'title.home' },
  ];
}

/** Resolves once the router has no navigation in flight. */
export async function settled(router: Router): Promise<void> {
  do {
    await new Promise((resolve) => setTimeout(resolve));
  } while (router.currentNavigation() !== null);
}

export interface TestAppOptions {
  /** The URL in the address bar when the app starts. */
  readonly startUrl: string;
  /** Options for `createLocalizedRouting`, on top of the languages and the dictionary. */
  readonly setup?: Partial<
    Omit<
      LocalizedRoutingSetup<TestLanguage, typeof testDictionary>,
      'supportedLanguages' | 'dictionary'
    >
  >;
  /** The consumer's language activator. */
  readonly activator?: LanguageActivator<TestLanguage>;
  /** Extra application providers. */
  readonly providers?: readonly (Provider | EnvironmentProviders)[];
}

/** Starts the test app and waits for its initial navigation. */
export async function bootTestApp(options: TestAppOptions) {
  const routing: TestRouting = createLocalizedRouting({
    supportedLanguages: ['en', 'de'],
    dictionary: testDictionary,
    ...options.setup,
  });

  TestBed.configureTestingModule({
    providers: [
      provideRouter(testRoutes(routing)),
      routing.provide(() => options.activator ?? (() => undefined)),
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${options.startUrl}` },
      },
      ...(options.providers ?? []),
    ],
  });

  const router = TestBed.inject(Router);
  router.initialNavigation();
  await settled(router);

  return {
    routing,
    router,
    location: TestBed.inject(Location),
    language: TestBed.runInInjectionContext(() => routing.injectLanguage()),
  };
}
