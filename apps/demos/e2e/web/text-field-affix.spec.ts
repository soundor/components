import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The text-field-affix demo: a time with a trailing unit, and an address
// with a leading scheme.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'text-field-affix');
});

test('the unit is outside the value, and a press on it focuses the field', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Pre-delay' });
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  // The unit sits to the right of the text input, inside the field.
  await page.mouse.click(box.x + box.width + 8, box.y + box.height / 2);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('250');
  await page.keyboard.press('End');
  await page.keyboard.type('0');
  await expect(field).toHaveValue('2500');
  await expect(page.getByText('A time from 0 to 2000')).toBeVisible();
});

test('a leading text leaves the text input after it', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Impulse URL' });
  const scheme = page.getByText('https://');
  const [input, prefix] = await Promise.all([
    field.boundingBox(),
    scheme.boundingBox(),
  ]);
  if (!input || !prefix) throw new Error('The field is not laid out');
  expect(prefix.x + prefix.width).toBeLessThanOrEqual(input.x);
  await expect(field).toHaveValue('example.com/hall.wav');
});
