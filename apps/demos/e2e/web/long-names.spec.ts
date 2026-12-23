import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// Names longer than their room. What a text shows is its element's text,
// which the runtime ends with "…" where it cuts it.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'long-names');
});

for (const start of [
  'Restore', // Button
  'OVERS', // Toggle
  'Tran', // SegmentedControl
  'Wet', // Slider
  'CONV', // Select's label
  'Cathedral', // Select's value
  'RESON', // ValueField's label
  'NAME', // TextField's label
  'MULTI', // Panel's title
  'MAGN', // Plot's title
  'LEFT', // Plot's legend
])
  test(`"${start}…" ends with an ellipsis, on one line`, async ({ page }) => {
    const text = page.getByText(new RegExp(`^${start}.*…$`));
    await expect(text).toHaveCount(1);
    expect((await text.boundingBox())!.height).toBeLessThan(20);
  });

test('what is beside a long name stays whole', async ({ page }) => {
  for (const text of ['48 KHZ', 'PRE-EQ', '50.00'])
    await expect(page.getByText(text, { exact: true })).toBeVisible();
});

test('a control as wide as its label is held to its container', async ({
  page,
}) => {
  const button = page.getByRole('button', {
    name: 'Restore the factory settings',
  });
  const { x, width } = (await button.boundingBox())!;
  for (const control of [
    page.getByRole('button', { name: 'Oversampling while rendering' }),
    page.getByRole('radiogroup', { name: 'Channels' }),
  ]) {
    const box = (await control.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(x + width + 0.5);
  }
});

test('a cut name is still read whole', async ({ page }) => {
  await expect(
    page.getByRole('button', { name: 'Restore the factory settings' }),
  ).toBeVisible();
  await expect(
    page.getByRole('slider', { name: 'Wet signal after the filter' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'MULTIBAND DYNAMICS PROCESSOR' }),
  ).toBeVisible();
});

test('a menu held narrow cuts its headings and items', async ({ page }) => {
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByText(/^Imported.*…$/i)).toBeVisible();
  await expect(page.getByText(/^Plate.*…$/)).toBeVisible();
  await expect(
    page.getByRole('menuitem', { name: 'Plate Reverb With Predelay' }),
  ).toBeVisible();
});

test("a dialog's title is cut after two lines", async ({ page }) => {
  await page.getByRole('button', { name: 'Dialog' }).click();
  await expect(page.getByRole('heading', { name: /^Replace/ })).toHaveText(
    /…$/,
  );
});

test('a name that fits is never cut, whatever its scale rounds to', async ({
  page,
}) => {
  await openDemo(page, 'gallery');
  for (const [width, height] of [
    [517, 773],
    [591, 879],
    [750, 1050],
    [924, 456],
    [975, 675],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    await expect(
      page.getByText(/[A-Za-z]…$/).filter({ visible: true }),
    ).toHaveCount(0);
  }
});
