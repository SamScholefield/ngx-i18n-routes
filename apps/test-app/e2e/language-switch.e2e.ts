/**
 * Switching the language on a page: the address is re-spelled where it stands.
 */

import { expect, htmlElement, languageButton, pageHeading, test } from './support';

/** What has to be the same after a switch as before it. */
function unchangedThings() {
  return {
    // Set on `window` below: gone after a reload.
    sameDocument: 'markedDocument' in window,
    // Set on the page component's element below: gone if Angular built the page anew.
    samePageComponent: 'markedPage' in (document.querySelector('app-roles-detail') ?? {}),
    historyEntries: history.length,
  };
}

test('a switch re-spells the address without a reload, a history entry or a new page', async ({
  page,
}) => {
  let documentsLoaded = 0;
  page.on('load', () => documentsLoaded++);

  await page.goto('/roles/detail/2');
  await expect(pageHeading(page)).toHaveText('Role');

  await page.evaluate(() => {
    Object.assign(window, { markedDocument: true });
    Object.assign(document.querySelector('app-roles-detail') ?? {}, { markedPage: true });
  });
  const before = await page.evaluate(unchangedThings);
  expect(before).toMatchObject({ sameDocument: true, samePageComponent: true });

  await languageButton(page, 'Deutsch').click();

  await expect(page).toHaveURL('/rollen/details/2');
  await expect(pageHeading(page)).toHaveText('Rolle');
  await expect(languageButton(page, 'Deutsch')).toHaveAttribute('aria-pressed', 'true');
  // Keyboard focus is state too: it stays on the button that was pressed.
  await expect(languageButton(page, 'Deutsch')).toBeFocused();
  expect(await page.evaluate(unchangedThings)).toEqual(before);

  await languageButton(page, 'English').click();

  await expect(page).toHaveURL('/roles/detail/2');
  await expect(pageHeading(page)).toHaveText('Role');
  expect(await page.evaluate(unchangedThings)).toEqual(before);

  expect(documentsLoaded).toBe(1);
});

test('the links on the page follow the switch', async ({ page }) => {
  await page.goto('/roles/detail/2');
  const backToList = page.getByRole('main').getByRole('link');
  await expect(backToList).toHaveAttribute('href', '/roles/list');

  await languageButton(page, 'Deutsch').click();
  await expect(backToList).toHaveAttribute('href', '/rollen/alle');

  await backToList.click();
  await expect(page).toHaveURL('/rollen/alle');
  await expect(pageHeading(page)).toHaveText('Rollen');
});

test('the lang attribute of the document follows the language', async ({ page }) => {
  await page.goto('/roles/list');
  await expect(htmlElement(page)).toHaveAttribute('lang', 'en');

  await languageButton(page, 'Deutsch').click();
  await expect(htmlElement(page)).toHaveAttribute('lang', 'de');

  await languageButton(page, 'English').click();
  await expect(htmlElement(page)).toHaveAttribute('lang', 'en');
});
