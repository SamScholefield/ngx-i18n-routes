/**
 * What the browser remembers between visits: only a language the visitor chose
 * with the switch, and that choice wins over the language of the next link.
 */

import { expect, htmlElement, languageButton, pageHeading, storedLanguage, test } from './support';

test('a first visit does not pin the language of the link that was opened', async ({ page }) => {
  await page.goto('/rollen/alle');
  await expect(pageHeading(page)).toHaveText('Rollen');
  expect(await storedLanguage(page)).toBeNull();

  // The next link is English, and so is the page.
  await page.goto('/roles/list');
  await expect(pageHeading(page)).toHaveText('Roles');
  await expect(page).toHaveURL('/roles/list');
});

test('a switch is stored, and wins over the language of the next link', async ({ page }) => {
  await page.goto('/roles/list');
  await languageButton(page, 'Deutsch').click();
  await expect(page).toHaveURL('/rollen/alle');
  expect(await storedLanguage(page)).toBe('de');

  // A new visit, through a link written in English.
  await page.goto('/roles/detail/2');
  await expect(page).toHaveURL('/rollen/details/2');
  await expect(pageHeading(page)).toHaveText('Rolle');
  await expect(htmlElement(page)).toHaveAttribute('lang', 'de');

  // And through a link that names no language.
  await page.goto('/');
  await expect(htmlElement(page)).toHaveAttribute('lang', 'de');
  await expect(languageButton(page, 'Deutsch')).toHaveAttribute('aria-pressed', 'true');
});

test('switching back replaces the stored choice', async ({ page }) => {
  await page.goto('/roles/list');
  await languageButton(page, 'Deutsch').click();
  await expect(page).toHaveURL('/rollen/alle');
  await languageButton(page, 'English').click();
  await expect(page).toHaveURL('/roles/list');
  expect(await storedLanguage(page)).toBe('en');

  await page.goto('/rollen/alle');
  await expect(page).toHaveURL('/roles/list');
  await expect(pageHeading(page)).toHaveText('Roles');
});

test('a reload keeps the chosen language', async ({ page }) => {
  await page.goto('/roles/list');
  await languageButton(page, 'Deutsch').click();
  await expect(page).toHaveURL('/rollen/alle');

  await page.reload();

  await expect(page).toHaveURL('/rollen/alle');
  await expect(pageHeading(page)).toHaveText('Rollen');
});
