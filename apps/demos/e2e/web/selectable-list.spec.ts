import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

test('with multiple and selectionFollowsFocus, selection follows pointer and keyboard modifiers', async ({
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
        - option "Cathedral_Shimmer_Long_Tail_v2"
    `);
    // Nothing in the list takes focus but its options.
    const focusable = await list.evaluate((node) =>
      [...node.querySelectorAll('[tabindex]')].map((element) =>
        element.getAttribute('role'),
      ),
    );
    expect(focusable).toEqual(['option', 'option', 'option', 'option']);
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

  test('a press on the star moves no focus, so it hides as the pointer leaves', async ({
    page,
  }) => {
    const room = page.getByRole('option', { name: 'Drum Room' });
    // As drawn: the opacity of the star and what holds it, in the row.
    const starOpacity = () =>
      room
        .locator('svg')
        .first()
        .evaluate((node) => {
          let opacity = 1;
          for (
            let at: Element | null = node;
            at && at.getAttribute('role') !== 'option';
            at = at.parentElement
          )
            opacity *= Number(getComputedStyle(at).opacity);
          return opacity;
        });
    const toggleTwice = async () => {
      const box = await room.boundingBox();
      if (!box) throw new Error('The row is not laid out');
      await page.mouse.move(box.x + 40, box.y + box.height / 2);
      await expect.poll(starOpacity).toBe(1);
      const star = [box.x + box.width - 18, box.y + box.height / 2] as const;
      await page.mouse.click(...star);
      await expect(room).toHaveAccessibleDescription('User, favourite');
      await page.mouse.click(...star);
      await expect(room).toHaveAccessibleDescription('User');
      // Off the list, below it.
      await page.getByLabel('Last action').hover({ force: true });
    };

    await toggleTwice();
    await expect(room).not.toBeFocused();
    await expect.poll(starOpacity).toBe(0);

    // Focus on another row stays there.
    const hall = page.getByRole('option', { name: 'Concert Hall' });
    await hall.click();
    await toggleTwice();
    await expect(hall).toBeFocused();
    await expect.poll(starOpacity).toBe(0);

    // A row that was clicked keeps its star.
    await room.click();
    await page.getByLabel('Last action').hover({ force: true });
    await expect(room).toBeFocused();
    expect(await starOpacity()).toBe(1);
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

  test('ArrowDown in the search field moves into the results, without selecting', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Browse presets' }).click();
    const search = page.getByRole('textbox', { name: 'Search presets' });
    const loaded = page.getByRole('option', { name: 'Factory 24' });
    await search.click();
    await page.keyboard.press('ArrowDown');
    // The Tab stop: the item that last had focus.
    await expect(loaded).toBeFocused();

    await search.click();
    await page.keyboard.type('user 2');
    await expect(page.getByRole('option')).toHaveCount(11);
    await expect(search).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(
      page.getByRole('option', { name: 'User 2', exact: true }),
    ).toBeFocused();
    await expect(page.getByLabel('Previewing')).toHaveText('Factory 24');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByLabel('Previewing')).toHaveText('User 20');

    // Nothing to focus: focus stays in the field.
    await search.click();
    await page.keyboard.type('x');
    await expect(page.getByRole('option')).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await expect(search).toBeFocused();
  });

  test('moving previews, and Enter loads', async ({ page }) => {
    await page.getByRole('button', { name: 'Browse presets' }).click();
    const previewing = page.getByLabel('Previewing');
    const loaded = page.getByLabel('Loaded');
    await page.keyboard.press('ArrowDown');
    await expect(previewing).toHaveText('Factory 25');
    await page.keyboard.press('End');
    await expect(previewing).toHaveText('User 30');
    await expect(page.getByRole('option', { selected: true })).toHaveCount(1);
    await expect(loaded).toHaveText('Factory 24');
    await page.keyboard.press('Enter');
    await expect(loaded).toHaveText('User 30');
  });

  test('a right-click focuses and selects its row', async ({ page }) => {
    await page.getByRole('button', { name: 'Browse presets' }).click();
    const next = page.getByRole('option', { name: 'Factory 25' });
    await next.click({ button: 'right' });
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByLabel('Previewing')).toHaveText('Factory 25');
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
  await page.getByRole('menuitemcheckbox', { name: 'Favourite' }).click();
  await expect(room).toHaveAccessibleDescription('User, favourite');
});

test('a long name is cut short in its row, clear of the star', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list-actions');
  const name = 'Cathedral_Shimmer_Long_Tail_v2';
  const row = page.getByRole('option', { name });
  await row.hover();
  const rowBox = await row.boundingBox();
  // Where the text shows: as drawn, which can run past its box, cut by
  // what around it clips.
  const shownRight = await row.getByText(/^Cathedral/).evaluate((node) => {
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

test('a focused row in a scroll view shows its whole focus ring', async ({
  page,
}) => {
  await openDemo(page, 'selectable-list-presets');
  await page.getByRole('button', { name: 'Browse presets' }).click();
  const view = page.getByLabel('Browser', { exact: true });
  // To the last row, at the bottom of the view: its ring is not cut there,
  // nor at the sides.
  await page.keyboard.press('End');
  const row = view.getByRole('option', { name: 'User 30' });
  await expect(row).toBeFocused();
  const ring = await row.evaluate((node) => {
    const style = getComputedStyle(node);
    const out =
      parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    const box = node.getBoundingClientRect();
    return {
      width: parseFloat(style.outlineWidth),
      top: box.top - out,
      bottom: box.bottom + out,
      left: box.left - out,
      right: box.right + out,
    };
  });
  const shown = await view.evaluate((node) => node.getBoundingClientRect());
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.top).toBeGreaterThanOrEqual(shown.top);
  expect(ring.bottom).toBeLessThanOrEqual(shown.bottom);
  expect(ring.left).toBeGreaterThanOrEqual(shown.left);
  expect(ring.right).toBeLessThanOrEqual(shown.right);
});
