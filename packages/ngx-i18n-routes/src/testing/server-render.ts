/**
 * Test support, not part of the package: renders a small app on Angular's
 * server platform, the way `@angular/ssr` does for one request.
 */

import {
  ApplicationConfig,
  Component,
  EnvironmentProviders,
  inject,
  Provider,
  REQUEST,
} from '@angular/core';
import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { provideRouter, RouterLink, RouterOutlet } from '@angular/router';

import { createLocalizedRouting, LocalizedRoutingSetup } from '../lib/create-localized-routing';
import { LanguageActivator } from '../lib/language-activator';
import { LocalizedLanguage } from '../lib/localized-language';
import { LocalizedRoutePipe } from '../lib/localized-route.pipe';
import { testDictionary, TestLanguage, testRoutes } from './localized-test-app';

/** A page shell with localized links, the way an application writes them. */
@Component({
  selector: 'lrt-test-shell',
  imports: [RouterLink, RouterOutlet, LocalizedRoutePipe],
  template: `
    <nav>
      <a id="all" [routerLink]="['users', 'all'] | localizedRoute">All users</a>
      <a id="detail" [routerLink]="['users', 'detail', 42] | localizedRoute">User 42</a>
    </nav>
    <p id="active-language">{{ language.current() }}</p>
    <router-outlet />
  `,
})
export class TestShell {
  protected readonly language = inject(LocalizedLanguage);
}

/** The `index.html` the server starts from. */
export const TEST_PAGE = `<!doctype html><html><head><title>App</title><base href="/"></head><body><lrt-test-shell></lrt-test-shell></body></html>`;

export type TestSetup = Partial<
  Omit<
    LocalizedRoutingSetup<TestLanguage, typeof testDictionary>,
    'supportedLanguages' | 'dictionary'
  >
>;

export interface TestShellOptions {
  /** Options for `createLocalizedRouting`, on top of the languages and the dictionary. */
  readonly setup?: TestSetup;
  /** What the consumer's activator does, on top of being recorded in `activated`. */
  readonly activator?: LanguageActivator<TestLanguage>;
  /** Extra application providers. */
  readonly providers?: readonly (Provider | EnvironmentProviders)[];
}

/**
 * The application config of the shell, the same on the server and in the
 * browser, plus the list the language activator records into.
 */
export function testShellConfig(options: TestShellOptions = {}) {
  const routing = createLocalizedRouting({
    supportedLanguages: ['en', 'de'],
    dictionary: testDictionary,
    ...options.setup,
  });
  const activated: TestLanguage[] = [];
  const config: ApplicationConfig = {
    providers: [
      provideRouter(testRoutes(routing)),
      routing.provide(() => (language) => {
        activated.push(language);
        return options.activator?.(language);
      }),
      ...(options.providers ?? []),
    ],
  };
  return { routing, config, activated };
}

export interface ServerRenderOptions extends TestShellOptions {
  /** Headers of the request being rendered, such as `cookie` or `accept-language`. */
  readonly headers?: Record<string, string>;
}

/** Renders the shell for a request to `path` and returns the HTML the server would send. */
export async function renderOnServer(path: string, options: ServerRenderOptions = {}) {
  const { config, activated } = testShellConfig(options);
  const url = `http://localhost${path}`;

  // Newer versions of Angular refuse to render for a host that is not listed in
  // `allowedHosts`. Angular 21.1 does not have the option: as a variable and not
  // an object literal, this compiles there too, and 21.1 ignores what it does not know.
  const renderOptions = {
    document: TEST_PAGE,
    url,
    allowedHosts: ['localhost'],
    // `@angular/ssr` provides the incoming request at the platform level.
    platformProviders: [
      { provide: REQUEST, useValue: new Request(url, { headers: options.headers }) },
    ],
  };

  const html = await puttingGlobalsBack(() =>
    renderApplication(
      (context: BootstrapContext) =>
        bootstrapApplication(
          TestShell,
          { providers: [provideServerRendering(), ...config.providers] },
          context,
        ),
      renderOptions,
    ),
  );

  return { html, activated };
}

/**
 * Runs `task`, then puts back every global it replaced.
 *
 * Angular's server platform expects to own the process: when it starts, it
 * swaps the global DOM classes (`Event`, `Node`, `HTMLElement` and some ninety
 * more) for those of its own DOM emulation. Here it runs inside the
 * browser-like environment that the test files of one worker share. Left in
 * place, those classes break every router test that runs later in that
 * worker: Angular's in-memory navigation creates an `Event` the environment's
 * own elements refuse to dispatch.
 */
async function puttingGlobalsBack<T>(task: () => Promise<T>): Promise<T> {
  const globals = globalThis as Record<string, unknown>;
  const before = new Map(Object.getOwnPropertyNames(globals).map((name) => [name, globals[name]]));
  try {
    return await task();
  } finally {
    for (const [name, value] of before) {
      if (!Object.is(globals[name], value)) {
        globals[name] = value;
      }
    }
  }
}
