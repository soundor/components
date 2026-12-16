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
