import { expect, test, type Locator } from '@playwright/test';

import { openDemo } from './demo';

/**
 * The editor on the page: a dialog's node is the Modal's overlay entry,
 * which covers the whole view the dialog is centred in.
 */
async function editorBox(dialog: Locator) {
  const box = await dialog.boundingBox();
  if (!box) throw new Error('The editor is not laid out');
  return box;
}

test('a press that starts in the field and ends on the backdrop does not close the dialog', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  await page.getByRole('button', { name: 'Save as…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Save as new preset' });
  await expect(dialog).toBeVisible();
  const field = page.getByRole('textbox', { name: 'Name' });
  await expect(field).toBeFocused();
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  const editor = await editorBox(dialog);
  // Selecting the text, and dragging out past the dialog onto the backdrop.
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(editor.x + 8, editor.y + 8, { steps: 10 });
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  // A press on the backdrop itself closes it, and focus goes back.
  await page.mouse.click(editor.x + 8, editor.y + 8);
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save as…' })).toBeFocused();
});

test('a secondary press on the backdrop closes the dialog', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  await page.getByRole('button', { name: 'Save as…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Save as new preset' });
  await expect(dialog).toBeVisible();
  const editor = await editorBox(dialog);
  await page.mouse.click(editor.x + 8, editor.y + 8, { button: 'right' });
  await expect(dialog).toHaveCount(0);
});

test('a dialog as tall as its content never scrolls, whatever its scale rounds to', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  // Every change, as a scrollbar can come and go between two frames.
  await page.evaluate(() => {
    const shown = () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[role=dialog] .sd-scroll-indicator-y',
        ),
      ].some((bar) => bar.style.display === 'block');
    new MutationObserver(() => {
      if (shown()) document.body.dataset['scrolled'] = 'true';
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['style'],
    });
  });
  const scrolled: string[] = [];
  // Editors, scaled to about 0.6 to 1, at which it flickered before.
  for (const [width, height] of [
    [517, 773],
    [591, 879],
    [648, 612],
    [750, 1050],
    [924, 456],
    [975, 675],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.getByRole('button', { name: 'Save as…' }).click();
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await page.waitForTimeout(100);
    if (await page.evaluate(() => document.body.dataset['scrolled']))
      scrolled.push(`${width} × ${height}`);
    await page.evaluate(() => delete document.body.dataset['scrolled']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  expect(scrolled).toEqual([]);
});

test('a dialog its body fills fits a smaller editor, and only the list in it scrolls', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  await page.getByRole('button', { name: 'Presets…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Presets' });
  await expect(dialog).toBeVisible();
  const editor = await editorBox(dialog);
  // The editor's logical size against its size on the page.
  const scale = editor.width / 800;
  const margin = 24 * scale;
  const title = page.getByRole('heading', { name: 'Presets' });
  const close = page.getByRole('button', { name: 'Close' });
  const load = page.getByRole('button', { name: 'Load' });
  const parts = [
    title,
    close,
    load,
    page.getByRole('button', { name: 'Cancel' }),
  ];
  const inside = async () => {
    for (const part of parts) {
      await expect(part).toBeInViewport();
      const box = await part.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(editor.x + margin - 1);
      expect(box!.y).toBeGreaterThanOrEqual(editor.y + margin - 1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(
        editor.x + editor.width - margin + 1,
      );
      expect(box!.y + box!.height).toBeLessThanOrEqual(
        editor.y + editor.height - margin + 1,
      );
    }
  };
  await inside();
  // The search field has focus, across the dialog, and stays where it is.
  const search = page.getByRole('textbox', { name: 'Search presets' });
  await expect(search).toBeFocused();
  const searchBefore = await search.boundingBox();
  // The list has more than it shows: the last preset is past the actions,
  // clipped, until the list scrolls to it.
  const last = page.getByRole('option', { name: 'Piano Soft' });
  const actionsTop = (await load.boundingBox())!.y;
  expect((await last.boundingBox())!.y).toBeGreaterThan(actionsTop);
  // Scrolled to its end, everything around the list stays where it was.
  const before = await title.boundingBox();
  const loadBefore = await load.boundingBox();
  await page.getByRole('option', { name: 'Init' }).hover();
  await page.mouse.wheel(0, 2000);
  await expect
    .poll(async () => {
      const box = await last.boundingBox();
      return box ? box.y + box.height : Infinity;
    })
    .toBeLessThanOrEqual(actionsTop);
  expect(await title.boundingBox()).toEqual(before);
  expect(await load.boundingBox()).toEqual(loadBefore);
  expect(await search.boundingBox()).toEqual(searchBefore);
  await inside();
});

test('deleting a preset from its menu focuses the next one', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  await page.getByRole('button', { name: 'Presets…' }).click();
  const row = page.getByRole('option', { name: 'Vocal Air', exact: true });
  await row.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Delete…' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete “Vocal Air”?' });
  await expect(confirm).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(confirm).toHaveCount(0);
  await expect(row).toHaveCount(0);
  await expect(page.getByRole('option', { name: 'Vocal Air 2' })).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Presets' })).toBeVisible();
});

test('Escape closes an open Select in the dialog, then the dialog', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  await page.getByRole('button', { name: 'Presets…' }).click();
  const row = page.getByRole('option', { name: 'Bass Pocket' });
  await row.click({ button: 'right' });
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Presets' })).toBeVisible();
  await expect(row).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Presets' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Presets…' })).toBeFocused();
});

test('the name to replace is selected as the dialog opens, and a press places the caret', async ({
  page,
}) => {
  await openDemo(page, 'dialog');
  const open = page.getByRole('button', { name: 'Save as…' });
  const field = page.getByRole('textbox', { name: 'Name' });
  const selection = () =>
    field.evaluate((input: HTMLInputElement) => [
      input.selectionStart,
      input.selectionEnd,
    ]);
  await open.click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Vocal Air 2');
  expect(await selection()).toEqual([0, 11]);

  // Focused already, or getting focus from the press: before the first letter.
  const box = await field.boundingBox();
  if (!box) throw new Error('The field is not laid out');
  const start = { x: box.x + 1, y: box.y + box.height / 2 };
  await page.mouse.click(start.x, start.y);
  expect(await selection()).toEqual([0, 0]);
  await page.keyboard.press('Tab');
  await expect(field).not.toBeFocused();
  await page.mouse.click(start.x, start.y);
  await expect(field).toBeFocused();
  expect(await selection()).toEqual([0, 0]);

  // On the padding, after the keyboard selected it all: a caret, no selection.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(field).toBeFocused();
  expect(await selection()).toEqual([0, 11]);
  await page.keyboard.press('Tab');
  await page.mouse.click(box.x - 4, start.y);
  await expect(field).toBeFocused();
  expect(await selection()).toEqual([11, 11]);
  await page.keyboard.type('b');
  await expect(field).toHaveValue('Vocal Air 2b');
});
