import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The text-field-rename demo: a name with selectOnFocus, and a button that
// focuses it from code.
test('the button selects the name to replace, and a press in it places the caret', async ({
  page,
}) => {
  await openDemo(page, 'text-field-rename');
  const field = page.getByRole('textbox', { name: 'Preset name' });
  const rename = page.getByRole('button', { name: 'Rename' });
  await rename.click();
  await expect(field).toBeFocused();
  await page.keyboard.type('Bass');
  await expect(field).toHaveValue('Bass');
  // Focus leaves the field, then a press before the first letter.
  await page.keyboard.press('Tab');
  await expect(rename).toBeFocused();
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  await page.mouse.click(box.x + 1, box.y + box.height / 2);
  await page.keyboard.type('x');
  await expect(field).toHaveValue('xBass');
});
