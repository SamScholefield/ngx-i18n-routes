/**
 * Back and Forward across a language switch. The switch rewrites the entry
 * the visitor is on. The entries before it were written in the other language.
 */

import { expect, languageButton, pageHeading, test } from './support';

test('Back and Forward keep working after a switch, in the new language', async ({ page }) => {
  await page.goto('/roles/list');
  await page.getByRole('link', { name: 'Editor' }).click();
  await expect(page).toHaveURL('/roles/detail/2');
  const entries = await page.evaluate(() => history.length);

  await languageButton(page, 'Deutsch').click();
  await expect(page).toHaveURL('/rollen/details/2');

  // The list's entry was written in English. It opens in German and is re-spelled.
  await page.goBack();
  await expect(page).toHaveURL('/rollen/alle');
  await expect(pageHeading(page)).toHaveText('Rollen');
  await expect(languageButton(page, 'Deutsch')).toHaveAttribute('aria-pressed', 'true');

  // The detail page's entry is the one the switch rewrote.
  await page.goForward();
  await expect(page).toHaveURL('/rollen/details/2');
  await expect(pageHeading(page)).toHaveText('Rolle');

  // And the list's entry has stayed German.
  await page.goBack();
  await expect(page).toHaveURL('/rollen/alle');

  expect(await page.evaluate(() => history.length)).toBe(entries);
});

test('a switch on an earlier page re-spells the later one when Forward reaches it', async ({
  page,
}) => {
  await page.goto('/roles/list');
  await page.getByRole('link', { name: 'Editor' }).click();
  await expect(page).toHaveURL('/roles/detail/2');
  const entries = await page.evaluate(() => history.length);

  await page.goBack();
  await expect(page).toHaveURL('/roles/list');
  await languageButton(page, 'Deutsch').click();
  await expect(page).toHaveURL('/rollen/alle');

  await page.goForward();
  await expect(page).toHaveURL('/rollen/details/2');
  await expect(pageHeading(page)).toHaveText('Rolle');

  expect(await page.evaluate(() => history.length)).toBe(entries);
});
