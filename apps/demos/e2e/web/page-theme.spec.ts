import { expect, test, type Page } from '@playwright/test';

const key = 'soundor-components-demo-theme';

/** The colour of the demo's ground, near its corner: `r,g,b`. */
async function ground(page: Page): Promise<string> {
  const shot = await page.screenshot();
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext(
      '2d',
    )!;
    context.drawImage(image, 0, 0);
    const { data: pixel } = context.getImageData(20, image.height - 40, 1, 1);
    return [...pixel.slice(0, 3)].join();
  }, shot.toString('base64'));
}
const dark = '37,39,46';
const light = '234,236,228';

test('a demo is dark, and follows the choice of the page around it in place', async ({
  page,
  context,
}) => {
  await page.goto('/?embed&demo=segmented-control');
  await expect.poll(() => ground(page)).toBe(dark);
  // State of the demo's own, which a reload would lose.
  await page.getByRole('radio', { name: 'Free' }).click();
  // As the documentation does it: another document of the same origin.
  const docs = await context.newPage();
  await docs.goto('/?embed&demo=divider');
  const choose = (theme: string) =>
    docs.evaluate(([k, t]) => localStorage.setItem(k!, t!), [key, theme]);
  await choose('light');
  await expect.poll(() => ground(page)).toBe(light);
  await expect(page.getByRole('radio', { name: 'Free' })).toBeChecked();
  await page.reload();
  await expect.poll(() => ground(page)).toBe(light);
  await choose('dark');
  await expect.poll(() => ground(page)).toBe(dark);
});

test('?theme= fixes the theme', async ({ page }) => {
  await page.goto('/?embed&demo=divider&theme=light');
  await expect.poll(() => ground(page)).toBe(light);
});
