import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The text-field-status demo: a preset name field whose trailing icon shows
// whether the name is free.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'text-field-status');
});

test('a press on the trailing icon focuses the field', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Save preset as' });
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  // The icon sits to the right of the text input, inside the field.
  await page.mouse.click(box.x + box.width + 10, box.y + box.height / 2);
  await expect(field).toBeFocused();
});

test('the field stays one text box while its icon follows the name', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Save preset as' });
  await field.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Sub Bass');
  await expect(page.getByText('A preset with this name exists')).toBeVisible();
  await page.keyboard.type(' 2');
  await expect(page.getByText('A preset with this name exists')).toHaveCount(0);
  await expect(field).toHaveValue('Sub Bass 2');
  await expect(field).toBeFocused();
});
