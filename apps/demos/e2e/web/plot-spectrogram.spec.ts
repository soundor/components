import { expect, test } from '@playwright/test';

import { centreOf, dragBy, openDemo } from './demo';

// The plot-spectrogram demo: a Plot.Spectrogram under a response line and a
// draggable cutoff marker, on a log frequency axis.
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'plot-spectrogram');
});

test('the spectrogram fills the frame of the plot it is in', async ({
  page,
}) => {
  const plot = await page
    .getByRole('img', { name: 'Spectrogram and filter' })
    .boundingBox();
  const spectrogram = await page
    .getByRole('img', { name: 'Spectrogram', exact: true })
    .boundingBox();
  expect(plot && spectrogram).toBeTruthy();
  // Inside the plot, short of its axes' labels.
  expect(spectrogram!.x).toBeGreaterThan(plot!.x);
  expect(spectrogram!.y).toBeGreaterThanOrEqual(plot!.y);
  expect(spectrogram!.x + spectrogram!.width).toBeLessThanOrEqual(
    plot!.x + plot!.width,
  );
  expect(spectrogram!.y + spectrogram!.height).toBeLessThan(
    plot!.y + plot!.height,
  );
  expect(spectrogram!.width).toBeGreaterThan(plot!.width / 2);
});

test('the plot and its markers stay above the spectrogram', async ({
  page,
}) => {
  const cutoff = page.getByRole('slider', { name: 'Cutoff' });
  const at = await centreOf(cutoff);
  // What a press at the marker lands on is not the spectrogram.
  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('aria-label'),
    at,
  );
  expect(hit).not.toBe('Spectrogram');
  const before = await cutoff.getAttribute('aria-valuetext');
  await dragBy(page, at, -60, 0);
  await page.mouse.up();
  await expect(cutoff).not.toHaveAttribute('aria-valuetext', before!);
  // A press on the bare frame reaches the plot, not the spectrogram.
  const box = (await page
    .getByRole('img', { name: 'Spectrogram', exact: true })
    .boundingBox())!;
  const bare = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('aria-label'),
    { x: box.x + 10, y: box.y + box.height - 10 },
  );
  expect(bare).not.toBe('Spectrogram');
});
