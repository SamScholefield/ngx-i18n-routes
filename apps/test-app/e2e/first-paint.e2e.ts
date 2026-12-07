/**
 * What a visitor sees first. A unit test cannot show it: it is about what the
 * browser puts on the screen, and in which order.
 */

import {
  delayTranslations,
  distinct,
  expect,
  htmlElement,
  languageButton,
  pageHeading,
  recordFrames,
  rendered,
  storedLanguage,
  test,
} from './support';

const germanNavigation = {
  links: ['/rollen', '/benutzer', '/gruppen', '/lizenzierung', '/protokoll'],
  labels: ['Rollen', 'Benutzer', 'Gruppen', 'Lizenzierung', 'Protokoll'],
};

const englishNavigation = {
  links: ['/roles', '/users', '/groups', '/licensing', '/audit'],
  labels: ['Roles', 'Users', 'Groups', 'Licensing', 'Audit'],
};

test.describe('a German deep link', () => {
  test('is German from the first paint, with no English on the way', async ({ page }) => {
    // The worst case for a flash of English: the English texts, which the demo
    // loads as its fallback, arrive long before the German ones.
    await delayTranslations(page, 'de', 400);
    const frames = await recordFrames(page);

    await page.goto('/benutzer/alle');
    await expect(pageHeading(page)).toHaveText('Benutzer');

    const all = await frames();
    const shown = rendered(all);
    expect(shown.length).toBeGreaterThan(0);

    expect(distinct(all.map((frame) => frame.path))).toEqual(['/benutzer/alle']);
    expect(distinct(shown.map((frame) => frame.lang))).toEqual(['de']);
    expect(distinct(shown.flatMap((frame) => frame.activeLanguage))).toEqual(['DE']);
    expect(distinct(shown.flatMap((frame) => frame.navLinks))).toEqual(germanNavigation.links);
    expect(distinct(shown.flatMap((frame) => frame.navLabels))).toEqual(germanNavigation.labels);
    expect(distinct(shown.flatMap((frame) => frame.heading ?? []))).toEqual(['Benutzer']);
  });

  test('stores nothing: the visitor has not chosen a language', async ({ page }) => {
    await page.goto('/benutzer/alle');
    await expect(pageHeading(page)).toHaveText('Benutzer');

    expect(await storedLanguage(page)).toBeNull();
  });
});

test.describe('in a browser set to German', () => {
  test.use({ locale: 'de-DE' });

  test('an English deep link is English from the first paint', async ({ page }) => {
    await delayTranslations(page, 'en', 400);
    const frames = await recordFrames(page);

    await page.goto('/users/list');
    await expect(pageHeading(page)).toHaveText('Users');

    const all = await frames();
    const shown = rendered(all);
    expect(shown.length).toBeGreaterThan(0);

    expect(distinct(all.map((frame) => frame.path))).toEqual(['/users/list']);
    expect(distinct(shown.map((frame) => frame.lang))).toEqual(['en']);
    expect(distinct(shown.flatMap((frame) => frame.activeLanguage))).toEqual(['EN']);
    expect(distinct(shown.flatMap((frame) => frame.navLinks))).toEqual(englishNavigation.links);
    expect(distinct(shown.flatMap((frame) => frame.navLabels))).toEqual(englishNavigation.labels);
    expect(distinct(shown.flatMap((frame) => frame.heading ?? []))).toEqual(['Users']);
  });

  test('the start page, which names no language, opens in German', async ({ page }) => {
    await page.goto('/');

    await expect(htmlElement(page)).toHaveAttribute('lang', 'de');
    await expect(languageButton(page, 'Deutsch')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Rollen' })).toBeVisible();
    // The browser's language is a guess, not a choice.
    expect(await storedLanguage(page)).toBeNull();
  });
});
