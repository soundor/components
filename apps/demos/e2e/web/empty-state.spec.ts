import { expect, test, type Locator } from '@playwright/test';

import { centreOf, openDemo } from './demo';

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The part is not laid out');
  return box;
}

test('an EmptyState is centred in its area, and its description wraps before its title', async ({
  page,
}) => {
  await openDemo(page, 'empty-state');
  const area = page.getByLabel('Presets', { exact: true });
  const middle = await centreOf(area);
  const title = page.getByRole('heading', { name: 'No user presets yet' });
  const description = page.getByText(/^Save the current settings to start/);
  const save = await boxOf(
    page.getByRole('button', { name: 'Save current settings…' }),
  );
  const more = await boxOf(page.getByRole('button', { name: 'Import…' }));
  expect(Math.abs((await centreOf(title)).x - middle.x)).toBeLessThan(1);
  expect(Math.abs((await centreOf(description)).x - middle.x)).toBeLessThan(1);
  expect(Math.abs((save.x + more.x + more.width) / 2 - middle.x)).toBeLessThan(
    1,
  );
  // Two lines of 15 px, at most 300 px wide.
  const text = await boxOf(description);
  expect(text.width).toBeLessThanOrEqual(300);
  expect(text.height).toBeCloseTo(30, 0);
  // From the icon's circle, 40 px and a gap of 8 above the title, to the
  // buttons: as much room above as below.
  const top = (await boxOf(title)).y - 48;
  expect(Math.abs((top + save.y + save.height) / 2 - middle.y)).toBeLessThan(1);

  await openDemo(page, 'empty-state-horizontal');
  const strip = async (name: string) => {
    const inspector = page.getByLabel(name, { exact: true });
    const heading = inspector.getByRole('heading');
    const hint = inspector.getByText(/^Or double-click/);
    const centre = (await centreOf(inspector)).y;
    expect(Math.abs((await centreOf(heading)).y - centre)).toBeLessThan(1);
    expect(Math.abs((await centreOf(hint)).y - centre)).toBeLessThan(1);
    return {
      area: await boxOf(inspector),
      title: await boxOf(heading),
      hint: await boxOf(hint),
    };
  };
  const wide = await strip('Inspector');
  const narrow = await strip('Narrow inspector');
  // The icon, 16 px and a gap of 14 before the title, starts the row.
  expect(
    Math.abs(
      (wide.title.x - 30 + wide.hint.x + wide.hint.width) / 2 -
        (wide.area.x + wide.area.width / 2),
    ),
  ).toBeLessThan(1);
  // Too narrow for one line: the hint takes two, the title still one.
  expect(wide.hint.height).toBeCloseTo(13, 0);
  expect(narrow.hint.height).toBeCloseTo(26, 0);
  expect(narrow.title.height).toBeCloseTo(wide.title.height, 0);
  expect(narrow.title.width).toBeCloseTo(wide.title.width, 0);
  expect(narrow.hint.x + narrow.hint.width).toBeLessThanOrEqual(
    narrow.area.x + narrow.area.width,
  );
});
