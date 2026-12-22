import { expect, test, type Page } from '@playwright/test';

import { centreOf, openDemo, valueOf } from './demo';

// The theme-switch demo: a panel with an icon SegmentedControl that sets its
// theme, dark first.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'theme-switch');
});

test('icon segments are 28 px wide, at the height of a small text control', async ({
  page,
}) => {
  for (const name of ['Light', 'Dark']) {
    const box = await page.getByRole('radio', { name }).boundingBox();
    expect(box?.width).toBeCloseTo(28, 0);
    expect(box?.height).toBeCloseTo(24, 0);
  }
});

test('the label shows as a tooltip, and is the name only', async ({ page }) => {
  await page.getByRole('radio', { name: 'Light' }).hover();
  await expect(page.getByText('Light', { exact: true })).toBeVisible();
});

/** The most any pixel's red, green or blue differs between two screenshots. */
function difference(page: Page, a: Buffer, b: Buffer): Promise<number> {
  return page.evaluate(
    async (shots) => {
      const [first, second] = await Promise.all(
        shots.map(async (shot) => {
          const image = new Image();
          image.src = `data:image/png;base64,${shot}`;
          await image.decode();
          const { width, height } = image;
          const context = new OffscreenCanvas(width, height).getContext('2d')!;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, width, height).data;
        }),
      );
      return first!.reduce(
        (most, value, k) => Math.max(most, Math.abs(value - second![k]!)),
        0,
      );
    },
    [a.toString('base64'), b.toString('base64')],
  );
}

// Curved edges are smoothed a level differently from one frame to another; a
// colour of the other theme is tens of levels away.
const rounding = 2;

test('switching ten times draws each theme the same, with focus and values kept', async ({
  page,
}) => {
  const light = page.getByRole('radio', { name: 'Light' });
  const dark = page.getByRole('radio', { name: 'Dark' });
  const knob = page.getByRole('slider', { name: 'Drive' });
  // A value of the user's own, to see that nothing remounts.
  const { x, y } = await centreOf(knob);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 20, { steps: 4 });
  await page.mouse.up();
  const value = await valueOf(knob);
  await dark.click();
  await page.mouse.move(5, 5);
  const shots: Record<string, Buffer> = {};
  for (let i = 0; i < 10; i++) {
    const [key, target] =
      i % 2 ? (['ArrowRight', dark] as const) : (['ArrowLeft', light] as const);
    await page.keyboard.press(key);
    await expect(target).toBeFocused();
    await expect(target).toHaveAttribute('aria-checked', 'true');
    // The focused segment's tooltip, out of the picture.
    await page.keyboard.press('Escape');
    await expect(
      page.getByText(i % 2 ? 'Dark' : 'Light', { exact: true }),
    ).toHaveCount(0);
    // Polled: the picture is painted a frame after the tree changes.
    if (i < 2) await page.waitForTimeout(300);
    const before = (shots[key] ??= await page.screenshot());
    await expect
      .poll(
        async () => difference(page, before, await page.screenshot()),
        `switch ${i + 1}`,
      )
      .toBeLessThanOrEqual(rounding);
  }
  expect(
    await difference(page, shots['ArrowLeft']!, shots['ArrowRight']!),
  ).toBeGreaterThan(100);
  expect(await valueOf(knob)).toBe(value);
});
