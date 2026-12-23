import { expect, test, type Page } from '@playwright/test';

import { openDemo } from './demo';

// The long preset menu: 210 presets in three sections, Artist's Keys Presence
// loaded, a footer, and a maximum height of 320.
const maxHeight = 320;
// Every bank has one of the name: Artist's is the second, and the loaded one.
const checkedRow = (page: Page) =>
  page.getByRole('menuitemcheckbox', { name: 'Keys Presence' }).nth(1);
const footerRow = (page: Page) =>
  page.getByRole('menuitem', { name: 'Open preset browser…' });

async function boxes(page: Page) {
  const menu = (await page
    .getByRole('menu', { name: 'Presets' })
    .boundingBox())!;
  const footer = (await footerRow(page).boundingBox())!;
  const checked = (await checkedRow(page).boundingBox())!;
  return { menu, footer, checked };
}

/** How far the checked row's middle is from the list's, above the footer. */
async function offCentre(page: Page) {
  const { menu, footer, checked } = await boxes(page);
  const middle = (menu.y + footer.y) / 2;
  return Math.abs(checked.y + checked.height / 2 - middle);
}

const trigger = (page: Page) =>
  page.getByRole('button', { name: 'Artist · Keys Presence' });

test.beforeEach(async ({ page }) => {
  await openDemo(page, 'dropdown-menu-presets');
});

test('a click opens the menu at the loaded preset, in the middle of the list, with nothing highlighted', async ({
  page,
}) => {
  await trigger(page).click();
  await expect(checkedRow(page)).toBeInViewport();
  // Within a row of the middle.
  await expect.poll(() => offCentre(page)).toBeLessThan(24);
  await expect(page.getByRole('menu', { name: 'Presets' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(checkedRow(page)).toBeFocused();
  await expect.poll(() => offCentre(page)).toBeLessThan(24);
});

test('from the keyboard the loaded preset has focus, in the middle of the list', async ({
  page,
}) => {
  await trigger(page).click();
  await page.keyboard.press('Escape');
  await expect(trigger(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(checkedRow(page)).toBeFocused();
  await expect.poll(() => offCentre(page)).toBeLessThan(24);
});

test('the footer stays where it is while the list scrolls, and focusing it scrolls nothing', async ({
  page,
}) => {
  await trigger(page).click();
  await expect.poll(() => offCentre(page)).toBeLessThan(24);
  const before = await boxes(page);
  await page.mouse.move(
    before.menu.x + before.menu.width / 2,
    before.menu.y + 60,
  );
  await page.mouse.wheel(0, 200);
  await expect
    .poll(async () => (await boxes(page)).checked.y)
    .toBeLessThan(before.checked.y - 100);
  const after = await boxes(page);
  expect(after.footer).toEqual(before.footer);
  expect(after.menu).toEqual(before.menu);

  await page.keyboard.press('End');
  await expect(footerRow(page)).toBeFocused();
  const focused = await boxes(page);
  expect(focused.checked.y).toBeCloseTo(after.checked.y, 0);
  expect(focused.footer).toEqual(before.footer);

  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(
    page.getByText('Last action: Open preset browser'),
  ).toBeVisible();
});

test('the menu is as tall as its maximum, footer included', async ({
  page,
}) => {
  await trigger(page).click();
  // The surface has the maximum: the menu is inside its hairlines.
  await expect
    .poll(async () => (await boxes(page)).menu.height)
    .toBeGreaterThan(maxHeight - 4);
  const { menu, footer } = await boxes(page);
  expect(menu.height).toBeLessThan(maxHeight);
  expect(footer.y + footer.height).toBeLessThanOrEqual(menu.y + menu.height);
});

test('in a short window it stays inside, with the whole footer and the loaded preset in view', async ({
  page,
}) => {
  await trigger(page).click();
  const tall = await boxes(page);
  // Embedded, the editor is the window: too short for the menu's maximum.
  const height = 240;
  await page.setViewportSize({ width: 480, height });
  await page.goto('/?embed&demo=dropdown-menu-presets');
  await trigger(page).click();
  await expect.poll(() => offCentre(page)).toBeLessThan(24);
  const short = await boxes(page);
  expect(short.menu.y).toBeGreaterThanOrEqual(0);
  expect(short.menu.y + short.menu.height).toBeLessThanOrEqual(height);
  expect(short.menu.height).toBeLessThan(tall.menu.height);
  expect(short.footer.height).toBeCloseTo(tall.footer.height, 0);
  expect(short.footer.y + short.footer.height).toBeLessThanOrEqual(
    short.menu.y + short.menu.height,
  );

  // Shorter still while it is open: still at the loaded preset.
  await page.setViewportSize({ width: 480, height: 200 });
  await expect
    .poll(async () => {
      const { menu } = await boxes(page);
      return menu.y + menu.height;
    })
    .toBeLessThanOrEqual(200);
  await expect.poll(() => offCentre(page)).toBeLessThan(24);
});
