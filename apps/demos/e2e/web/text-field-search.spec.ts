import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The text-field-search demo: a field with a search icon before the text,
// clearOnEscape, and ArrowDown into the presets below it.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'text-field-search');
});

test('a press on the leading icon focuses the field', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Search presets' });
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  // The icon sits to the left of the text input, inside the field.
  await page.mouse.click(box.x - 10, box.y + box.height / 2);
  await expect(field).toBeFocused();
});

test('Esc empties the field, and ArrowDown moves into the results', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Search presets' });
  await field.click();
  await page.keyboard.type('hall');
  await expect(page.getByRole('button', { name: 'Plate' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Plate' })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(
    page.getByRole('button', { name: 'Hall', exact: true }),
  ).toBeFocused();
});

test('a press in the text still places the caret', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Search presets' });
  await field.click();
  await page.keyboard.type('hal');
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  // Before the first letter, then type there.
  await page.mouse.click(box.x + 1, box.y + box.height / 2);
  await page.keyboard.type('x');
  await expect(field).toHaveValue('xhal');
});
