/**
 * Shared by the browser tests of the demo app.
 */

import { test as base, expect, Page } from '@playwright/test';

/** Where the library keeps the visitor's choice, unless the app configures another key. */
export const STORAGE_KEY = 'ngx-i18n-routes:lang';

export const test = base.extend({
  // The demo's page links a web font. Nothing but the demo itself is fetched, so
  // that no test depends on the network.
  context: async ({ context }, use) => {
    await context.route(
      (url) => url.hostname !== '127.0.0.1',
      (route) => route.abort(),
    );
    await use(context);
  },
});

export { expect };

/** A button of the language switch, by its accessible name. */
export function languageButton(page: Page, name: 'English' | 'Deutsch') {
  return page.getByRole('button', { name, exact: true });
}

/** The heading of the page that is routed to. */
export function pageHeading(page: Page) {
  return page.getByRole('heading', { level: 1 });
}

/** The `<html>` element, for its `lang` attribute. */
export function htmlElement(page: Page) {
  return page.locator('html');
}

/** What is stored as the visitor's choice, or `null`. */
export function storedLanguage(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
}

/** Answers a request for a translation file only after `milliseconds`. */
export async function delayTranslations(page: Page, language: 'en' | 'de', milliseconds: number) {
  await page.route(`**/i18n/${language}.json`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
    await route.continue();
  });
}

/** One state the page went through on its way to the screen. */
export interface Frame {
  /** The path in the address bar. */
  readonly path: string;
  /** The `lang` attribute of `<html>`. */
  readonly lang: string;
  /** The label of every language button that is marked as the active one. */
  readonly activeLanguage: readonly string[];
  /** Where the links of the main navigation point. */
  readonly navLinks: readonly string[];
  /** The text of the links of the main navigation. */
  readonly navLabels: readonly string[];
  /** The text of the page's heading, or `null` while there is none. */
  readonly heading: string | null;
}

/**
 * Records every state the document goes through, from before the first byte
 * of the page is parsed. Call it before `page.goto()`.
 *
 * A mutation observer is told about a change before the browser can paint it,
 * so nothing can reach the screen without being recorded here first.
 */
export async function recordFrames(page: Page): Promise<() => Promise<Frame[]>> {
  await page.addInitScript(() => {
    const frames: unknown[] = [];
    Object.assign(window, { recordedFrames: frames });
    let previous = '';

    const record = () => {
      const navigation = [...document.querySelectorAll('nav a')];
      const frame = {
        path: decodeURI(location.pathname),
        lang: document.documentElement?.lang ?? '',
        activeLanguage: [...document.querySelectorAll('button[aria-pressed="true"]')].map(
          (button) => button.textContent?.trim() ?? '',
        ),
        navLinks: navigation.map((link) => link.getAttribute('href') ?? ''),
        navLabels: navigation.map((link) => link.textContent?.trim() ?? ''),
        heading: document.querySelector('h1')?.textContent?.trim() ?? null,
      };
      const serialized = JSON.stringify(frame);
      if (serialized !== previous) {
        previous = serialized;
        frames.push(frame);
      }
    };

    new MutationObserver(record).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  });

  return () =>
    page.evaluate(() => (window as unknown as { recordedFrames: Frame[] }).recordedFrames);
}

/** The frames in which the app had put something on the page. */
export function rendered(frames: readonly Frame[]): Frame[] {
  return frames.filter((frame) => frame.navLabels.length > 0 || frame.heading !== null);
}

/** The distinct values, in the order they first appeared. */
export function distinct<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}
