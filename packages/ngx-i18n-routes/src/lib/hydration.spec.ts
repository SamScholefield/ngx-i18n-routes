import { ApplicationRef } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderOnServer, TestSetup, TestShell, testShellConfig } from '../testing/server-render';
import { cookiePersistence } from './language-persistence';

const STORAGE_KEY = 'ngx-i18n-routes:lang';

describe('hydrating a server render', () => {
  let saved: { head: string; body: string; lang: string; url: string };
  let app: ApplicationRef | undefined;

  beforeEach(() => {
    localStorage.clear();
    saved = {
      head: document.head.innerHTML,
      body: document.body.innerHTML,
      lang: document.documentElement.lang,
      url: location.href,
    };
    vi.spyOn(console, 'error');
  });

  afterEach(() => {
    app?.destroy();
    app = undefined;
    document.head.innerHTML = saved.head;
    document.body.innerHTML = saved.body;
    document.documentElement.lang = saved.lang;
    history.replaceState(null, '', saved.url);
    vi.restoreAllMocks();
  });

  /**
   * Renders `path` on the server, hands the HTML to this browser document at
   * the same URL, and starts the client app on top of it.
   */
  async function serveAndHydrate(path: string, setup: TestSetup = {}) {
    const providers = [provideClientHydration()];
    // The browser sends its cookies with the request.
    const headers = { cookie: document.cookie };
    const { html } = await renderOnServer(path, { setup, providers, headers });

    const received = new DOMParser().parseFromString(html, 'text/html');
    document.head.innerHTML = received.head.innerHTML;
    document.body.innerHTML = received.body.innerHTML;
    document.documentElement.lang = received.documentElement.lang;
    history.replaceState(null, '', path);
    const serverLink = document.getElementById('all');

    const client = testShellConfig({ setup, providers });
    app = await bootstrapApplication(TestShell, client.config);
    await app.whenStable();

    return { serverLink, activated: client.activated };
  }

  it('reuses the server markup and stays in the language the server rendered', async () => {
    const { serverLink, activated } = await serveAndHydrate('/benutzer/alle');

    // The very element the server sent is still in the page: Angular hydrated
    // it rather than throwing the server render away.
    expect(document.getElementById('all')).toBe(serverLink);
    expect(serverLink?.getAttribute('href')).toBe('/benutzer/alle');
    expect(document.documentElement.lang).toBe('de');
    expect(document.getElementById('active-language')?.textContent).toBe('de');
    // One activation, of the same language: nothing switched after hydration.
    expect(activated).toEqual(['de']);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('applies a stored choice the server could not see, after hydration and without an error', async () => {
    // The known gap of localStorage persistence: the server rendered the URL's
    // language, the browser remembers another one.
    localStorage.setItem(STORAGE_KEY, 'en');

    const { serverLink, activated } = await serveAndHydrate('/benutzer/alle');

    expect(document.getElementById('all')).toBe(serverLink);
    expect(serverLink?.getAttribute('href')).toBe('/users/all');
    expect(document.documentElement.lang).toBe('en');
    expect(activated).toEqual(['en']);
    expect(location.pathname).toBe('/users/all');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('with cookie persistence, a returning visitor gets the stored language from the server', async () => {
    document.cookie = 'ngx-i18n-routes-lang=de; Path=/';
    try {
      // The stored choice is German; the link they open is spelled in English.
      const { serverLink, activated } = await serveAndHydrate('/users/all', {
        persistence: cookiePersistence(),
      });

      expect(document.getElementById('all')).toBe(serverLink);
      expect(document.documentElement.lang).toBe('de');
      // One activation on the client, of the language the server already
      // rendered: nothing switched after hydration.
      expect(activated).toEqual(['de']);
      // The address bar is re-spelled into the stored language, as always.
      expect(location.pathname).toBe('/benutzer/alle');
      expect(console.error).not.toHaveBeenCalled();
    } finally {
      document.cookie = 'ngx-i18n-routes-lang=; Path=/; Max-Age=0';
    }
  });
});
