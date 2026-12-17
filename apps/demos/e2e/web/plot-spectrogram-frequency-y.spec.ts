import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The plot-spectrogram-frequency-y demo: a Plot.Spectrogram with frequency on
// the Plot's log y axis, so time runs across.
test('with frequency on y, the sweep runs across: its line is a column', async ({
  page,
}) => {
  await openDemo(page, 'plot-spectrogram-frequency-y');
  const canvas = page.getByRole('img', { name: 'Spectrogram', exact: true });
  /**
   * The x of the sweep's line: a column of one colour from top to bottom
   * that is not the display's ground (the default theme's `display`,
   * #10121a), as a slot with nothing loud in it is.
   */
  const sweepAt = () =>
    canvas.evaluate((node) => {
      const element = node as HTMLCanvasElement;
      const { width, height } = element;
      const { data } = element
        .getContext('2d')!
        .getImageData(0, 0, width, height);
      const at = (x: number, y: number) =>
        data.slice((y * width + x) * 4, (y * width + x) * 4 + 4).join();
      for (let x = 0; x < width; x++) {
        const top = at(x, 0);
        if (top === '0,0,0,0' || top === '16,18,26,255') continue;
        let solid = true;
        for (let y = 1; y < height && solid; y++) solid = at(x, y) === top;
        if (solid) return x;
      }
      return -1;
    });
  await expect.poll(sweepAt).toBeGreaterThanOrEqual(0);
  const first = await sweepAt();
  await expect.poll(sweepAt).toBeGreaterThan(first);
});
