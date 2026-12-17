import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

test('extended list selection follows pointer and keyboard modifiers', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list');
  const list = page.getByRole('listbox', { name: 'Modulation sources' });
  const one = list.getByRole('option', { name: 'LFO 1' });
  const two = list.getByRole('option', { name: 'LFO 2' });
  const three = list.getByRole('option', { name: 'LFO 3' });
  const disabled = list.getByRole('option', { name: 'Envelope' });

  await two.click();
  await expect(one).toHaveAttribute('aria-selected', 'false');
  await three.click({ modifiers: ['Shift'] });
  await expect(two).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'true');
  await expect(disabled).toHaveAttribute('aria-selected', 'false');
  await one.click({ modifiers: ['ControlOrMeta'] });
  await expect(list.getByRole('option', { selected: true })).toHaveCount(3);
  await page.keyboard.press('ArrowRight');
  await expect(two).toBeFocused();
  await expect(list.getByRole('option', { selected: true })).toHaveCount(1);
  await page.keyboard.press('Space');
  await expect(list.getByRole('option', { selected: true })).toHaveCount(0);
  await page.keyboard.press('ControlOrMeta+a');
  await expect(list.getByRole('option', { selected: true })).toHaveCount(3);
});

test('section headings name groups of options, and the keyboard passes over them', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list-sections');
  const list = page.getByRole('listbox', { name: 'Presets' });
  const factory = list.getByRole('group', { name: 'Factory' });
  const user = list.getByRole('group', { name: 'User' });
  await expect(factory.getByRole('option')).toHaveCount(3);
  await expect(user.getByRole('option')).toHaveCount(2);
  await expect(list.getByRole('option')).toHaveCount(6);

  // A press on a heading selects nothing.
  await list.getByText('USER').click();
  await expect(list.getByRole('option', { selected: true })).toHaveCount(1);
  await expect(
    factory.getByRole('option', { name: 'Vocal Plate' }),
  ).toHaveAttribute('aria-selected', 'true');

  await factory.getByRole('option', { name: 'Drum Room' }).click();
  await page.keyboard.press('ArrowDown');
  await expect(user.getByRole('option', { name: 'My Hall' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(user.getByRole('option', { name: 'My Hall' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test.describe('row actions', () => {
  test.beforeEach(async ({ page }) => {
    await openDemo(page, 'selectable-list-actions');
  });

  test('the actions are not elements of their own: the options are the only stops', async ({
    page,
  }) => {
    const list = page.getByRole('listbox', { name: 'Presets' });
    await expect(list).toMatchAriaSnapshot(`
      - listbox "Presets":
        - option "Concert Hall" [selected]
        - option "Vocal Plate"
        - option "Drum Room"
    `);
    // Nothing in the list takes focus but its options.
    const focusable = await list.evaluate((node) =>
      [...node.querySelectorAll('[tabindex]')].map((element) =>
        element.getAttribute('role'),
      ),
    );
    expect(focusable).toEqual(['option', 'option', 'option']);
  });

  test('a press on the star toggles it without selecting the row', async ({
    page,
  }) => {
    const star = (name: string) =>
      page.getByRole('option', { name }).locator('svg').first().innerHTML();
    expect(await star('Drum Room')).not.toBe(await star('Vocal Plate'));
    const room = page.getByRole('option', { name: 'Drum Room' });
    const box = await room.boundingBox();
    if (!box) throw new Error('The row is not laid out');
    // The star, at the end of the row: shown under the pointer.
    await page.mouse.click(box.x + box.width - 18, box.y + box.height / 2);
    await expect(room).toHaveAttribute('aria-selected', 'false');
    await expect(
      page.getByRole('option', { selected: true }),
    ).toHaveAccessibleName('Concert Hall');
    // On: drawn as the favourite Vocal Plate's star is.
    await expect.poll(() => star('Drum Room')).toBe(await star('Vocal Plate'));
  });

  test('the star tells what it does on hover, and a click hides it', async ({
    page,
  }) => {
    const room = page.getByRole('option', { name: 'Drum Room' });
    const box = await room.boundingBox();
    if (!box) throw new Error('The row is not laid out');
    const tip = page.getByText('Favourite', { exact: true });
    // On the row's label: its buttons show, but nothing is told.
    await page.mouse.move(box.x + 40, box.y + box.height / 2);
    await page.waitForTimeout(700);
    await expect(tip).toHaveCount(0);
    // On the star, at the row's end.
    await page.mouse.move(box.x + box.width - 18, box.y + box.height / 2);
    await expect(tip).toBeVisible();
    const star = await tip.boundingBox();
    if (!star) throw new Error('The tooltip is not laid out');
    expect(star.y + star.height).toBeLessThanOrEqual(box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await expect(tip).toHaveCount(0);
  });

  test('a right-click and Shift+F10 open the row menu', async ({ page }) => {
    const plate = page.getByRole('option', { name: 'Vocal Plate' });
    await plate.click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await expect(page.getByLabel('Last action')).toHaveText(
      'Rename Vocal Plate',
    );
    // Rename edits the row; Esc keeps its name.
    await page.keyboard.press('Escape');
    await expect(plate).toHaveAttribute('aria-selected', 'false');

    await page.getByRole('option', { name: 'Concert Hall' }).click();
    await page.keyboard.press('ArrowDown');
    await expect(plate).toBeFocused();
    await page.keyboard.press('Shift+F10');
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Last action')).toHaveText(
      'Delete Vocal Plate',
    );
  });
});

test.describe('a preset browser', () => {
  test.beforeEach(async ({ page }) => {
    await openDemo(page, 'selectable-list-presets');
  });

  test('opens on the loaded preset, focused and scrolled into view', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Browse presets' }).click();
    const loaded = page.getByRole('option', { name: 'Factory 24' });
    await expect(loaded).toBeFocused();
    const view = await page
      .getByLabel('Browser', { exact: true })
      .boundingBox();
    const row = await loaded.boundingBox();
    if (!view || !row) throw new Error('The browser is not laid out');
    expect(row.y).toBeGreaterThanOrEqual(view.y);
    expect(row.y + row.height).toBeLessThanOrEqual(view.y + view.height);
  });

  test('a click selects, and a double-click or Enter loads', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Browse presets' }).click();
    const next = page.getByRole('option', { name: 'Factory 25' });
    await next.click();
    await expect(next).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByLabel('Loaded')).toHaveText('Factory 24');
    await next.dblclick();
    await expect(page.getByLabel('Loaded')).toHaveText('Factory 25');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Loaded')).toHaveText('Factory 26');
    await expect(
      page.getByRole('option', { name: 'Factory 26' }),
    ).toHaveAttribute('aria-selected', 'true');
  });
});

test('PageDown and PageUp move by a page of the rows the view shows', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list-presets');
  await page.getByRole('button', { name: 'Browse presets' }).click();
  const view = page.getByLabel('Browser', { exact: true });
  const options = view.getByRole('option');
  const focusedIndex = () =>
    options.evaluateAll((nodes) =>
      nodes.findIndex((node) => node === document.activeElement),
    );
  const box = await view.boundingBox();
  const row = await options.first().boundingBox();
  if (!box || !row) throw new Error('The browser is not laid out');
  // Rows of the same height: the page that starts at the focused row ends
  // at the last row whole in a view's height.
  const step =
    (await options.nth(1).boundingBox())!.y -
    (await options.first().boundingBox())!.y;
  const page1 = Math.floor((box.height - row.height) / step);
  expect(page1).toBeGreaterThan(2);

  await expect(options.nth(23)).toBeFocused();
  await page.keyboard.press('PageUp');
  expect(await focusedIndex()).toBe(23 - page1);
  await page.keyboard.press('PageDown');
  expect(await focusedIndex()).toBe(23);
  // The focused row shows.
  const focused = await options.nth(23).boundingBox();
  expect(focused!.y).toBeGreaterThanOrEqual(box.y);
  expect(focused!.y + focused!.height).toBeLessThanOrEqual(box.y + box.height);
  // Not past the end.
  for (let i = 0; i < 10; i++) await page.keyboard.press('PageDown');
  await expect(view.getByRole('option', { name: 'User 30' })).toBeFocused();
});

test('an option is described after its name: its bank, then a favourite', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list-actions');
  await expect(
    page.getByRole('option', { name: 'Vocal Plate' }),
  ).toHaveAccessibleDescription('Factory, favourite');
  const room = page.getByRole('option', { name: 'Drum Room' });
  await expect(room).toHaveAccessibleDescription('User');
  await room.click();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: 'Favourite' }).click();
  await expect(room).toHaveAccessibleDescription('User, favourite');
});

test.describe('renaming a row', () => {
  test.beforeEach(async ({ page }) => {
    await openDemo(page, 'selectable-list-actions');
  });

  test('the field starts with the name selected, and the keys move its caret and selection', async ({
    page,
  }) => {
    const room = page.getByRole('option', { name: 'Drum Room' });
    await room.click();
    await page.keyboard.press('F2');
    const field = page.getByRole('textbox', { name: 'Drum Room' });
    await expect(field).toBeFocused();
    const selection = () =>
      field.evaluate((node: HTMLInputElement) => [
        node.selectionStart,
        node.selectionEnd,
      ]);
    expect(await selection()).toEqual([0, 9]);
    // The arrows are the caret's, not the list's.
    await page.keyboard.press('ArrowLeft');
    expect(await selection()).toEqual([0, 0]);
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    expect(await selection()).toEqual([5, 9]);
    await page.keyboard.type('Booth');
    await expect(field).toHaveValue('Drum Booth');
    await page.keyboard.press('ArrowDown');
    await expect(field).toBeFocused();
    await page.keyboard.press('Enter');
    const booth = page.getByRole('option', { name: 'Drum Booth' });
    await expect(booth).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(
      page.getByRole('option', { name: 'Vocal Plate' }),
    ).toBeFocused();
  });

  test('a name in use is refused, Esc keeps the old one, and a click elsewhere commits', async ({
    page,
  }) => {
    const plate = page.getByRole('option', { name: 'Vocal Plate' });
    await plate.click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    const field = page.getByRole('textbox', { name: 'Vocal Plate' });
    await expect(field).toBeFocused();
    await page.keyboard.type('Concert Hall');
    await expect(field).toHaveAccessibleDescription('A preset has that name');
    await page.keyboard.press('Enter');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(plate).toBeFocused();

    await plate.click();
    await page.keyboard.press('F2');
    await page.keyboard.type('Shimmer Plate');
    await page.getByRole('option', { name: 'Drum Room' }).click();
    await expect(
      page.getByRole('option', { name: 'Shimmer Plate' }),
    ).toHaveCount(1);
    await expect(page.getByRole('option', { name: 'Drum Room' })).toBeFocused();
    await expect(
      page.getByRole('option', { name: 'Drum Room' }),
    ).toHaveAttribute('aria-selected', 'true');
  });
});

test('a long name saved is cut short in its row, clear of the star', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list-actions');
  const name = 'daslkd;kal;skd;alskd;lkas;ldk;asldk;laksd;lka;sldk';
  await page.getByRole('option', { name: 'Vocal Plate' }).click();
  await page.keyboard.press('F2');
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
  const row = page.getByRole('option', { name });
  await expect(row).toBeFocused();
  const rowBox = await row.boundingBox();
  // Where the text shows: as drawn, which can run past its box, cut by
  // what around it clips.
  const shownRight = await row.getByText(name).evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    let right = range.getBoundingClientRect().right;
    for (let at: Element | null = node; at; at = at.parentElement)
      if (getComputedStyle(at).overflow !== 'visible')
        right = Math.min(right, at.getBoundingClientRect().right);
    return right;
  });
  const star = await row.locator('svg').first().boundingBox();
  if (!rowBox || !star) throw new Error('The row is not laid out');
  expect(shownRight).toBeLessThanOrEqual(star.x);
  expect(star.x + star.width).toBeLessThanOrEqual(rowBox.x + rowBox.width);
});
