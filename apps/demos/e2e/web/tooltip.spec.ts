import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

test('shows on hover and keyboard focus, and hides on press or Escape', async ({
  page,
}) => {
  await openDemo(page, 'tooltip');
  const target = page.getByRole('button', { name: 'Analyzer' });
  const tip = page.getByText('Includes the post-effects signal', {
    exact: true,
  });
  await target.hover();
  await expect(tip).toBeVisible();
  const arrow = page.locator('[data-soundor-debug-id="tooltip-arrow"]');
  await expect(arrow).toBeVisible();
  await expect(arrow).toHaveAttribute('aria-hidden', 'true');
  await expect(arrow).toHaveCSS('pointer-events', 'none');
  await target.click();
  await expect(tip).toHaveCount(0);
  await expect(arrow).toHaveCount(0);
  await page.getByRole('button', { name: 'Before tooltip' }).click();
  await page.keyboard.press('Tab');
  await expect(target).toBeFocused();
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await expect(target).toBeFocused();
});

test('a short tooltip is as wide as its text', async ({ page }) => {
  await openDemo(page, 'tooltip');
  await page.getByRole('slider', { name: 'Drive' }).hover();
  const text = page.getByText(/^Drive: .* dB$/);
  await expect(text).toBeVisible();
  // The text's own width, and the bubble's: the text node stretches to fill
  // the bubble, so its box says nothing.
  const { ink, bubble } = await text.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return {
      ink: range.getBoundingClientRect().width,
      bubble: node.parentElement!.parentElement!.getBoundingClientRect().width,
    };
  });
  // Its padding and border on each side, and no more.
  expect(bubble).toBeLessThanOrEqual(ink + 2 * 6 + 2 + 2);
});
