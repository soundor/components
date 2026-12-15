import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The toggle-icon demo: two icon-only toggles and a chip with an icon.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'toggle-icon');
});

test('an icon-only toggle is laid out as a square of its height', async ({
  page,
}) => {
  const solo = page.getByRole('button', { name: 'Solo band' });
  const box = await solo.boundingBox();
  if (!box) throw new Error('The toggle is not laid out');
  expect(Math.abs(box.width - box.height)).toBeLessThan(1);
  await expect(solo).toHaveAttribute('aria-pressed', 'false');
  await solo.click();
  await expect(solo).toHaveAttribute('aria-pressed', 'true');
});

test('an icon-only toggle shows no label text', async ({ page }) => {
  await expect(page.getByText('SOLO BAND')).toHaveCount(0);
  await expect(page.getByText('FREEZE')).toBeVisible();
});
