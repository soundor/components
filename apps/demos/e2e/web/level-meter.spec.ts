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

// The level-meter-live-rms demo: a source of peak and RMS levels together.
test('a live peak and RMS source draws the RMS bar under the peak tick', async ({
  page,
}) => {
  await openDemo(page, 'level-meter-live-rms');
  const left = page.getByRole('progressbar', { name: 'Master, left' });
  await expect(left).toHaveAttribute(
    'aria-valuetext',
    /^−?\d+\.\d dB RMS, peak −?\d+\.\d dB$/,
  );
  const text = await left.getAttribute('aria-valuetext');
  await expect(left).not.toHaveAttribute('aria-valuetext', text ?? '');
  // Up from the track's bottom: the top of the coloured bar, and the tick.
  const geometry = () =>
    left.evaluate((track) => {
      const box = track.getBoundingClientRect();
      const [green, gold, red, , tick] = [...track.children].map((node) =>
        node.getBoundingClientRect(),
      );
      const filled = [green, gold, red].filter((bar) => bar.height > 0);
      return {
        bar: Math.max(...filled.map((bar) => box.bottom - bar.top)),
        tick: box.bottom - tick.bottom,
      };
    });
  // The peak is at least 10 dB over the RMS level: the tick is above the bar.
  await expect
    .poll(async () => {
      const { bar, tick } = await geometry();
      return bar > 0 && tick > bar;
    })
    .toBe(true);
});
