import { expect, type Locator, type Page } from '@playwright/test';
import { test } from '@playwright/test';

import { centreOf, openDemo } from './demo';

const long = /^Loaded “Vocal Air — Wide Stereo Shimmer/;

/**
 * The toast's text as drawn: hidden from assistive technology (what is
 * spoken is announce()'s), and so not found by role.
 */
function toastText(page: Page, text: string | RegExp) {
  // The innermost: a modal hides what is outside it as well.
  const hidden = '[aria-hidden="true"]';
  return page
    .locator(hidden, { hasText: text })
    .filter({ hasNot: page.locator(hidden) });
}

/** The pill around the text. */
function pill(text: Locator) {
  return text.locator('xpath=..');
}

/**
 * Waits for the pill to come to rest: it slides in from the editor's edge
 * (the web runtime plays it as a Web Animation).
 */
async function settled(text: Locator) {
  await expect
    .poll(() =>
      pill(text).evaluate(
        (node) =>
          node
            .getAnimations({ subtree: true })
            .filter((animation) => animation.playState === 'running').length,
      ),
    )
    .toBe(0);
}

/** The editor's box: its footer spans it, along its bottom edge. */
async function editorBox(page: Page) {
  const footer = await page
    .locator('[data-soundor-debug-id="toast-footer"]')
    .boundingBox();
  if (!footer) throw new Error('The footer is not laid out');
  return {
    left: footer.x,
    right: footer.x + footer.width,
    bottom: footer.y + footer.height,
  };
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Not laid out');
  return box;
}

/**
 * Whether the toast is what is drawn on top at its centre. The pointer goes
 * through it, so hit testing skips it: its nodes are made hit-testable here,
 * and the browser then says what is topmost at that point.
 */
async function drawnOnTop(text: Locator) {
  return text.evaluate((node) => {
    const pill = node.parentElement!;
    for (
      let e: HTMLElement | null = node;
      e && e !== pill.parentElement;
      e = e.parentElement
    )
      e.style.setProperty('pointer-events', 'auto', 'important');
    const box = pill.getBoundingClientRect();
    const top = document.elementFromPoint(
      box.x + box.width / 2,
      box.y + box.height / 2,
    );
    return top !== null && pill.contains(top);
  });
}

test('shows at the bottom centre of the editor, offset from its edge, and the pointer goes through it', async ({
  page,
}) => {
  await openDemo(page, 'toast');
  const save = page.getByRole('button', { name: 'Save preset' });
  await save.click();
  const text = toastText(page, 'Saved “Vocal Air”');
  await expect(text).toBeVisible();
  await settled(text);
  const editor = await editorBox(page);
  const box = await boxOf(pill(text));
  expect(
    Math.abs(editor.bottom - (box.y + box.height) - 16),
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs((editor.left + editor.right) / 2 - (box.x + box.width / 2)),
  ).toBeLessThanOrEqual(1);
  // It never takes focus: the button pressed keeps it.
  await expect(save).toBeFocused();

  // The footer's toggle is under the toast; a press there reaches it.
  const bypass = page.getByRole('button', { name: 'Bypass' });
  const under = await boxOf(bypass);
  const x =
    Math.max(box.x, under.x) +
    (Math.min(box.x + box.width, under.x + under.width) -
      Math.max(box.x, under.x)) /
      2;
  const y =
    Math.max(box.y, under.y) +
    (Math.min(box.y + box.height, under.y + under.height) -
      Math.max(box.y, under.y)) /
      2;
  expect(x).toBeGreaterThan(box.x);
  expect(y).toBeLessThan(box.y + box.height);
  expect(y).toBeGreaterThan(under.y);
  await expect(bypass).toHaveAttribute('aria-pressed', 'false');
  await page.mouse.click(x, y);
  await expect(bypass).toHaveAttribute('aria-pressed', 'true');
  await expect(text).toBeVisible();
});

test('a long message wraps to two lines, then is cut short, within the editor', async ({
  page,
}) => {
  await openDemo(page, 'toast');
  await page.getByRole('button', { name: 'Load long preset' }).click();
  const text = toastText(page, long);
  await expect(text).toBeVisible();
  await settled(text);
  const lineHeight = await text.evaluate((node) =>
    parseFloat(getComputedStyle(node).lineHeight),
  );
  const lines = await boxOf(text);
  // Wrapped, and no more than two lines shown.
  expect(lines.height).toBeGreaterThan(lineHeight * 1.5);
  expect(lines.height).toBeLessThanOrEqual(lineHeight * 2 + 1);
  // Cut short, not grown: the end of the preset's name is not drawn.
  await expect(text).not.toContainText('Really Final');
  const editor = await editorBox(page);
  const box = await boxOf(pill(text));
  expect(box.x).toBeGreaterThanOrEqual(editor.left);
  expect(box.x + box.width).toBeLessThanOrEqual(editor.right);
  expect(box.y + box.height).toBeLessThanOrEqual(editor.bottom);
});

test('shown from inside a dialog, it is drawn above the dialog and its backdrop, at the editor’s bottom centre', async ({
  page,
}) => {
  await openDemo(page, 'toast');
  await page.getByRole('button', { name: 'Import…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Import presets' });
  await expect(dialog).toBeVisible();
  const importing = page.getByRole('button', { name: 'Import 2 presets' });
  await importing.click();
  const text = toastText(page, 'Imported 2 presets into User');
  await expect(text).toBeVisible();
  await settled(text);
  // Focus stays in the dialog.
  await expect(importing).toBeFocused();
  const editor = await editorBox(page);
  const box = await boxOf(pill(text));
  expect(
    Math.abs(editor.bottom - (box.y + box.height) - 16),
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs((editor.left + editor.right) / 2 - (box.x + box.width / 2)),
  ).toBeLessThanOrEqual(1);
  // Not in the dialog's tree, and over its backdrop.
  expect(
    await dialog.evaluate(
      (node, t) => node.contains(t),
      await text.elementHandle(),
    ),
  ).toBe(false);
  expect(await drawnOnTop(text)).toBe(true);
});

test('a toast shown before a dialog opens is covered by it', async ({
  page,
}) => {
  await openDemo(page, 'toast');
  await page.getByRole('button', { name: 'Save preset' }).click();
  const text = toastText(page, 'Saved “Vocal Air”');
  await expect(text).toBeVisible();
  await settled(text);
  const at = await centreOf(pill(text));
  await page.getByRole('button', { name: 'Import…' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Import presets' }),
  ).toBeVisible();
  expect(await drawnOnTop(text)).toBe(false);
  // The dialog's backdrop is what a press there reaches, not the footer
  // (which the dialog hides from assistive technology while it shows).
  const bypass = page.getByRole('button', {
    name: 'Bypass',
    includeHidden: true,
  });
  await page.mouse.click(at.x, at.y);
  await expect(bypass).toHaveAttribute('aria-pressed', 'false');
});

test('it slides in when shown, and is gone once its time is up', async ({
  page,
}) => {
  await openDemo(page, 'toast');
  await page.getByRole('button', { name: 'Save preset' }).click();
  const text = toastText(page, 'Saved “Vocal Air”');
  const running = await pill(text).evaluate(
    (node) =>
      node
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === 'running').length,
  );
  expect(running).toBeGreaterThan(0);
  await settled(text);
  // 3000 ms, then its fade out.
  await expect(text).toHaveCount(0, { timeout: 5000 });
});
