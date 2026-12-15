import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The level-meter-live demo: stereo levels from a source, every 50 ms.
test('a meter fed by a live source moves and tells its level', async ({
  page,
}) => {
  await openDemo(page, 'level-meter-live');
  const left = page.getByRole('progressbar', { name: 'Master, left' });
  const level = async () => Number(await left.getAttribute('aria-valuenow'));
  const first = await level();
  await expect.poll(level).not.toBe(first);
  await expect(left).toHaveAttribute('aria-valuetext', / dB$/);
  // The bar is drawn: its green segment has a height.
  const bars = left.locator(':scope > *');
  await expect
    .poll(async () => {
      const heights = await bars.evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().height),
      );
      return Math.max(...heights);
    })
    .toBeGreaterThan(0);
});
