import { expect, test, type Page } from '@playwright/test';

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

test('a demo is dark by default, whatever the system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/?embed&demo=divider');
  await expect.poll(() => ground(page)).toBe(dark);
});

test('with ?theme=site it follows the site, or the choice for the demos, in place', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/?embed&theme=site&demo=segmented-control');
  await expect.poll(() => ground(page)).toBe(light);
  // State of the demo's own, which a reload would lose.
  await page.getByRole('radio', { name: 'Free' }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => ground(page)).toBe(dark);
  // As the documentation does it: another document of the same origin.
  const docs = await context.newPage();
  await docs.goto('/?embed&demo=divider');
  const store = (key: string, value: string | null) =>
    docs.evaluate(
      ([k, v]) =>
        v === null ? localStorage.removeItem(k!) : localStorage.setItem(k!, v!),
      [key, value],
    );
  await store('theme', 'light');
  await expect.poll(() => ground(page)).toBe(light);
  await store('soundor-components-demo-theme', 'dark');
  await expect.poll(() => ground(page)).toBe(dark);
  await store('soundor-components-demo-theme', null);
  await expect.poll(() => ground(page)).toBe(light);
  await expect(page.getByRole('radio', { name: 'Free' })).toBeChecked();
});

test('?theme= fixes the theme', async ({ page }) => {
  await page.goto('/?embed&demo=divider&theme=light');
  await expect.poll(() => ground(page)).toBe(light);
});
