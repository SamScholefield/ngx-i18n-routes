import { APP_BOOTSTRAP_LISTENER } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderOnServer } from '../testing/server-render';
import { cookiePersistence } from './language-persistence';

describe('server rendering', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'error');
  });
  afterEach(() => vi.restoreAllMocks());

  it('renders the links and <html lang> in the language of the requested URL', async () => {
    const { html } = await renderOnServer('/benutzer/alle');

    expect(html).toContain('<html lang="de">');
    expect(html).toContain('<a id="all" href="http://localhost/benutzer/alle">');
    expect(html).toContain('<a id="detail" href="http://localhost/benutzer/details/42">');
    expect(html).toContain('<p id="active-language">de</p>');
  });

  it('activates the requested language once, so the server renders its text', async () => {
    const { activated } = await renderOnServer('/benutzer/alle');

    expect(activated).toEqual(['de']);
  });

  it('renders nothing before the texts the activator is loading are there', async () => {
    const order: string[] = [];

    await renderOnServer('/benutzer/alle', {
      activator: () =>
        new Promise<void>((resolve) =>
          setTimeout(() => {
            order.push('texts loaded');
            resolve();
          }),
        ),
      providers: [
        {
          provide: APP_BOOTSTRAP_LISTENER,
          multi: true,
          useValue: () => order.push('first component created'),
        },
      ],
    });

    expect(order).toEqual(['texts loaded', 'first component created']);
  });

  it('renders a URL in the default language as that language', async () => {
    const { html } = await renderOnServer('/users/all');

    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<a id="all" href="http://localhost/users/all">');
  });

  it('renders without errors while persistence is enabled', async () => {
    // A choice in this process's storage is not the visitor's: the server
    // cannot see the browser's localStorage and must not read its own.
    localStorage.setItem('ngx-i18n-routes:lang', 'en');

    const { html } = await renderOnServer('/benutzer/alle', {
      setup: { persistence: { key: 'ngx-i18n-routes:lang' } },
    });

    expect(html).toContain('<html lang="de">');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('leaves <html lang> alone when syncDocumentLang is off', async () => {
    const { html } = await renderOnServer('/benutzer/alle', {
      setup: { syncDocumentLang: false },
    });

    expect(html).toContain('<html>');
    expect(html).toContain('<a id="all" href="http://localhost/benutzer/alle">');
  });

  describe('with cookie persistence', () => {
    it('renders the language stored in the request cookie, ahead of the URL', async () => {
      const { html, activated } = await renderOnServer('/users/all', {
        setup: { persistence: cookiePersistence() },
        headers: { cookie: 'theme=dark; ngx-i18n-routes-lang=de' },
      });

      expect(html).toContain('<html lang="de">');
      expect(html).toContain('<a id="all" href="http://localhost/benutzer/alle">');
      expect(activated).toEqual(['de']);
    });

    it('renders the language of the URL when the request carries no such cookie', async () => {
      const { html } = await renderOnServer('/benutzer/alle', {
        setup: { persistence: cookiePersistence() },
        headers: { cookie: 'theme=dark' },
      });

      expect(html).toContain('<html lang="de">');
    });

    it('ignores a cookie holding a language the app does not support', async () => {
      const { html } = await renderOnServer('/benutzer/alle', {
        setup: { persistence: cookiePersistence() },
        headers: { cookie: 'ngx-i18n-routes-lang=fr' },
      });

      expect(html).toContain('<html lang="de">');
      expect(console.error).not.toHaveBeenCalled();
    });
  });

  describe('a URL that names no language', () => {
    const germanBrowser = { 'accept-language': 'de-AT,de;q=0.9,en;q=0.8' };

    it("is rendered in the visitor's language, from the Accept-Language header", async () => {
      const { html, activated } = await renderOnServer('/', { headers: germanBrowser });

      expect(html).toContain('<html lang="de">');
      expect(html).toContain('<a id="all" href="http://localhost/benutzer/alle">');
      expect(activated).toEqual(['de']);
    });

    it('is rendered in the default language without the header', async () => {
      const { html } = await renderOnServer('/');

      expect(html).toContain('<html lang="en">');
    });

    it('is rendered in the default language when browserLanguageFallback is off', async () => {
      const { html } = await renderOnServer('/', {
        setup: { browserLanguageFallback: false },
        headers: germanBrowser,
      });

      expect(html).toContain('<html lang="en">');
    });
  });

  it('renders the language of the URL, whatever Accept-Language says', async () => {
    const { html } = await renderOnServer('/users/all', {
      headers: { 'accept-language': 'de' },
    });

    expect(html).toContain('<html lang="en">');
  });
});
