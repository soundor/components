import type { Style } from '@soundor/react';
import { act, render, screen } from '@soundor/testing-library/react';
import type { ReactElement } from 'react';
import type { UiNode } from 'soundor:ui';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Button, DropdownMenu, Menu, Popover, Select } from '../../index';

afterEach(() => {
  vi.restoreAllMocks();
});

type Rect = ReturnType<UiNode['getBoundingClientRect']>;
const nothing = () => {};

const menu = (open: boolean, root?: Style) => (
  <DropdownMenu open={open} onOpenChange={nothing}>
    <DropdownMenu.Trigger>
      <Button>Preset</Button>
    </DropdownMenu.Trigger>
    <DropdownMenu.Content styles={{ root }}>
      <Menu.Item>Air</Menu.Item>
      <Menu.Footer>
        <Menu.Item>Open browser…</Menu.Item>
      </Menu.Footer>
    </DropdownMenu.Content>
  </DropdownMenu>
);
const popover = (open: boolean, root?: Style) => (
  <Popover open={open} onOpenChange={nothing}>
    <Popover.Trigger>
      <Button>Settings</Button>
    </Popover.Trigger>
    <Popover.Content accessibilityLabel="Settings" styles={{ root }}>
      <Button>Reset</Button>
    </Popover.Content>
  </Popover>
);
const select = (open: boolean, root?: Style) => (
  <Select
    accessibilityLabel="Filter"
    open={open}
    onOpenChange={nothing}
    options={[{ value: 'a', label: 'Low Pass' }]}
    styles={{ popup: root }}
  />
);

const kinds: [
  string,
  (open: boolean, root?: Style) => ReactElement,
  'button' | 'combobox',
  () => ReturnType<typeof screen.getByRole>,
][] = [
  ['DropdownMenu', menu, 'button', () => screen.getByRole('menu').parent!],
  ['Popover', popover, 'button', () => screen.getByRole('dialog')],
  ['Select', select, 'combobox', () => screen.getByRole('menu').parent!],
];

describe('a popup’s own maximum, in pixels', () => {
  test.each(kinds)(
    '%s: the smaller of it and the room holds',
    async (_, fixture, role, surface) => {
      const { rerender } = await render(fixture(false));
      const trigger = screen.getByRole(role);
      const proto = Object.getPrototypeOf(trigger) as UiNode;
      // Layout as a runtime would report it, for content longer than the view.
      vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function (
        this: UiNode,
      ) {
        return ((this as unknown) === trigger
          ? { x: 50, y: 60, width: 160, height: 24 }
          : { x: 0, y: 0, width: 3000, height: 5000 }) as unknown as Rect;
      });
      await act(() => rerender(fixture(true)));
      const { maxWidth, maxHeight } = surface().style;
      expect(maxWidth).toBeGreaterThan(200);
      expect(maxHeight).toBeGreaterThan(200);
      const limits = () => {
        const { style } = surface();
        return { maxWidth: style.maxWidth, maxHeight: style.maxHeight };
      };

      // Changed while it is open, too.
      const less = { maxWidth: 170, maxHeight: 180 };
      await act(() => rerender(fixture(true, less)));
      expect(limits()).toEqual(less);
      await act(() =>
        rerender(fixture(true, { maxWidth: 9000, maxHeight: 9000 })),
      );
      expect(limits()).toEqual({ maxWidth, maxHeight });
      // Not a number of pixels: the room holds.
      await act(() => rerender(fixture(true, { maxHeight: '10%' })));
      expect(limits()).toEqual({ maxWidth, maxHeight });
    },
  );

  test('a menu is placed once, with its footer', async () => {
    const { rerender } = await render(menu(false));
    const trigger = screen.getByRole('button');
    const proto = Object.getPrototypeOf(trigger) as UiNode;
    // 200 of list and 40 of footer.
    const measured = new Set<number>();
    vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function (
      this: UiNode,
    ) {
      if ((this as unknown) === trigger)
        return { x: 50, y: 60, width: 80, height: 24 } as unknown as Rect;
      const height = screen.queryByText('Open browser…', { hidden: true })
        ? 240
        : 200;
      measured.add(height);
      return { x: 0, y: 0, width: 160, height } as unknown as Rect;
    });
    await act(() => rerender(menu(true)));
    expect([...measured]).toEqual([240]);
  });
});
