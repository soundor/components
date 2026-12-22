import {
  render,
  screen,
  userEvent,
  within,
} from '@soundor/testing-library/react';
import { expect, test, vi } from 'vitest';

import { Button, EmptyState, type IconProps } from '../../index';
import { defaultTheme, ThemeProvider } from '../../theme';

const TestIcon = vi.fn<(props: IconProps) => null>(() => null);
const orientations = ['vertical', 'horizontal'] as const;

test.each(orientations)(
  'a %s EmptyState with only a title has no other part, so no gap',
  async (orientation) => {
    await render(
      <EmptyState orientation={orientation} title="Nothing selected">
        {false}
      </EmptyState>,
    );
    const title = screen.getByRole('header', { name: 'Nothing selected' });
    expect(title.parent!.children).toEqual([title]);
  },
);

test.each([
  ['vertical', 18, defaultTheme.color.textSecondary, 'body'],
  ['horizontal', 16, defaultTheme.color.textMuted, 'caption'],
] as const)(
  'a %s EmptyState shows every part, in order',
  async (orientation, size, color, type) => {
    TestIcon.mockClear();
    await render(
      <EmptyState
        orientation={orientation}
        icon={TestIcon}
        title="No favorites"
        description="Star a preset to keep it here."
      >
        <Button>Browse all</Button>
      </EmptyState>,
    );
    expect(TestIcon.mock.lastCall?.[0]).toEqual({ size, color });
    const title = screen.getByRole('header', { name: 'No favorites' });
    const description = screen.getByText('Star a preset to keep it here.');
    expect(description.style).toMatchObject({
      color: defaultTheme.color.textSecondary,
      fontSize: defaultTheme.typography[type].fontSize,
    });
    const [icon, ...rest] = title.parent!.children;
    expect(rest).toEqual([
      title,
      description,
      screen.getByRole('button', { name: 'Browse all' }).parent,
    ]);
    // A picture only: assistive technology gets the texts and the button.
    expect(icon!.accessibility.accessible).toBe(false);
    expect(within(icon!).queryByRole('image')).toBeNull();
    expect(title.accessibility.accessible).not.toBe(false);
    expect(description.accessibility.accessible).not.toBe(false);
  },
);

test('Tab reaches the buttons only, in order, and they work', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn<() => void>();
  const onImport = vi.fn<() => void>();
  await render(
    <EmptyState icon={TestIcon} title="No user presets yet">
      <Button onPress={onSave}>Save</Button>
      <Button onPress={onImport}>Import</Button>
    </EmptyState>,
  );
  await user.tab();
  expect(screen.getByRole('button', { name: 'Save' }).focused).toBe(true);
  await user.keyboard('{Enter}');
  expect(onSave).toHaveBeenCalledTimes(1);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Import' }).focused).toBe(true);
  await user.keyboard('{Enter}');
  expect(onImport).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledTimes(2);
});

test('the theme and `styles` reach every slot, and the icon takes its slot color', async () => {
  const slots = (opacity: number, color: string) => ({
    root: { opacity },
    icon: { opacity, color },
    title: { opacity },
    description: { opacity },
    actions: { opacity },
  });
  const parts = () => {
    const root = screen.getByRole('header').parent!;
    return [root, ...root.children].map((node) => node.style.opacity);
  };
  const themed = (styles?: ReturnType<typeof slots>) => (
    <ThemeProvider
      theme={{ components: { EmptyState: slots(0.5, '#112233') } }}
    >
      <EmptyState
        icon={TestIcon}
        title="Title"
        description="Description"
        styles={styles}
      >
        <Button>Action</Button>
      </EmptyState>
    </ThemeProvider>
  );
  const { rerender } = await render(themed());
  expect(parts()).toEqual([0.5, 0.5, 0.5, 0.5, 0.5]);
  expect(TestIcon.mock.lastCall?.[0].color).toBe('#112233');
  await rerender(themed(slots(0.7, '#445566')));
  expect(parts()).toEqual([0.7, 0.7, 0.7, 0.7, 0.7]);
  expect(TestIcon.mock.lastCall?.[0].color).toBe('#445566');
});
