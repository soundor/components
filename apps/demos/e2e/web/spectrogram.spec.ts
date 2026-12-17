import { expect, test } from '@playwright/test';

import { openDemo } from './demo';

// The spectrogram demo: a simulated sweep across, which a button turns into
// a scroll, the newest frame at the right edge.
test('scrolling, the newest frame stays at the right edge and there is no line', async ({
  page,
}) => {
  await openDemo(page, 'spectrogram');
  const canvas = page.getByRole('img', { name: 'Simulated spectrogram' });
  /**
   * The columns, left to right, as one string each: the line is a column of
   * one colour that is not the display's ground (the default theme's
   * `display`, #10121a).
   */
  const read = () =>
    canvas.evaluate((node) => {
      const element = node as HTMLCanvasElement;
      const { width, height } = element;
      const { data } = element
        .getContext('2d')!
        .getImageData(0, 0, width, height);
      const column = (x: number) => {
        const pixels: string[] = [];
        for (let y = 0; y < height; y++)
          pixels.push(
            data.slice((y * width + x) * 4, (y * width + x) * 4 + 4).join(),
          );
        return pixels;
      };
      const solid = (pixels: string[]) =>
        pixels.every((pixel) => pixel === pixels[0]) &&
        pixels[0] !== '0,0,0,0' &&
        pixels[0] !== '16,18,26,255';
      return {
        line: Array.from({ length: width }, (_, x) => x).some((x) =>
          solid(column(x)),
        ),
        right: column(width - 1).join('|'),
      };
    });
  // As a sweep, it has its line.
  await expect.poll(async () => (await read()).line).toBe(true);
  await page.getByRole('button', { name: 'Scroll' }).click();
  // As a scroll, no line, and the right edge is the newest frame: it changes.
  await expect.poll(async () => (await read()).line).toBe(false);
  const first = (await read()).right;
  await expect.poll(async () => (await read()).right).not.toBe(first);
});
