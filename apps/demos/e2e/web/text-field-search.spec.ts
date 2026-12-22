import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The text-field-search demo: a field with a search icon before the text,
// clearable, and ArrowDown into the presets below it.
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

test('a press on the × empties the field, keeps focus and leaves the text its width', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Search presets' });
  // The demo is centred, so the field moves up and down with the results.
  const layout = async () => {
    const box = await field.boundingBox();
    if (!box) throw new Error('The field is not laid out');
    return box;
  };
  // The × is to the right of the text input, inside the field.
  const pressClear = async () => {
    const box = await layout();
    await page.mouse.click(box.x + box.width + 11, box.y + box.height / 2);
  };
  const empty = await layout();
  await field.click();
  await page.keyboard.type('hall');
  await expect(page.getByRole('button', { name: 'Plate' })).toHaveCount(0);
  const { x, width } = await layout();
  expect({ x, width }).toEqual({ x: empty.x, width: empty.width });
  // Every time the input loses focus, even for a moment.
  await field.evaluate((input) => {
    input.addEventListener('blur', () => input.setAttribute('data-left', ''));
  });
  await pressClear();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
  await expect(field).not.toHaveAttribute('data-left');
  await expect(page.getByRole('button', { name: 'Plate' })).toBeVisible();
  // Typing goes on in the field, and the hidden × takes no press.
  await pressClear();
  await expect(field).toBeFocused();
  await page.keyboard.type('room');
  await expect(field).toHaveValue('room');
  await expect(page.getByRole('button', { name: 'Plate' })).toHaveCount(0);
  // From outside the field too: one press focuses and empties it.
  await page.mouse.click(5, 5);
  await expect(field).not.toBeFocused();
  await pressClear();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
});
