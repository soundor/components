import { render, screen, userEvent } from '@soundor/testing-library/react';
import { useState } from 'react';
import type { KeyboardEvent } from 'soundor:ui';
import { expect, test, vi } from 'vitest';

import { Menu, SelectableList } from '../../index';

const itemMenu = () => <Menu.Item onPress={() => {}}>Rename</Menu.Item>;

// 30 presets in two sections; the 3rd and the 13th are unavailable.
const presets = Array.from({ length: 30 }, (_, index) => ({
  id: `p${index + 1}`,
  label: `Preset ${index + 1}`,
  section: index < 15 ? 'Factory' : 'User',
  disabled: index === 2 || index === 12,
}));

async function presetList({
  multiple,
  selectionFollowsFocus,
  onItemKeyDown,
}: {
  multiple?: boolean;
  selectionFollowsFocus?: boolean;
  onItemKeyDown?: (id: string, event: KeyboardEvent) => void;
} = {}) {
  function Presets() {
    const [ids, select] = useState<readonly string[]>([]);
    return (
      <SelectableList
        accessibilityLabel="Presets"
        items={presets}
        multiple={multiple}
        selectionFollowsFocus={selectionFollowsFocus}
        selectedIds={ids}
        onSelectionChange={select}
        onItemKeyDown={onItemKeyDown}
        itemMenu={itemMenu}
      />
    );
  }
  await render(<Presets />);
  const user = userEvent.setup();
  await user.tab();
  return user;
}

const focused = () =>
  screen.getAllByRole('option').find((node) => node.focused)?.accessibility
    .label;
const selected = () =>
  screen
    .queryAllByRole('option', { selected: true })
    .map((node) => node.accessibility.label);

test('PageDown and PageUp move by 10 items where the list cannot measure a page, skipping disabled ones, not past the ends', async () => {
  const user = await presetList();
  expect(focused()).toBe('Preset 1');
  await user.keyboard('{PageDown}');
  // Ten enabled items on, past the unavailable 3rd and the heading.
  expect(focused()).toBe('Preset 12');
  await user.keyboard('{PageDown}');
  expect(focused()).toBe('Preset 23');
  await user.keyboard('{PageDown}');
  expect(focused()).toBe('Preset 30');
  await user.keyboard('{PageDown}');
  expect(focused()).toBe('Preset 30');
  await user.keyboard('{PageUp}');
  expect(focused()).toBe('Preset 20');
  await user.keyboard('{PageUp}{PageUp}');
  expect(focused()).toBe('Preset 1');
  // Moving focus only.
  expect(selected()).toEqual([]);
});

test('with multiple and selectionFollowsFocus, PageDown selects where it goes and Shift+PageDown extends', async () => {
  const user = await presetList({
    multiple: true,
    selectionFollowsFocus: true,
  });
  await user.keyboard('{ArrowDown}');
  expect(selected()).toEqual(['Preset 2']);
  await user.keyboard('{Shift>}{PageDown}{/Shift}');
  expect(focused()).toBe('Preset 14');
  expect(selected()).toHaveLength(11);
  expect(selected()[0]).toBe('Preset 2');
  expect(selected().at(-1)).toBe('Preset 14');
  await user.keyboard('{PageDown}');
  expect(selected()).toEqual(['Preset 24']);
});

test('onItemKeyDown has the keys the list does not use, and none of its own', async () => {
  const onItemKeyDown = vi.fn((_id: string, event: KeyboardEvent) => {
    // Taking a key does not take it from the list: the list's go first.
    event.preventDefault();
  });
  const user = await presetList({ onItemKeyDown });
  await user.keyboard('{ArrowDown}f{Delete}');
  expect(
    onItemKeyDown.mock.calls.map(([id, event]) => [id, event.key]),
  ).toEqual([
    ['p2', 'f'],
    ['p2', 'Delete'],
  ]);
  onItemKeyDown.mockClear();
  await user.keyboard(
    '{ArrowDown}{ArrowUp}{End}{Home}{PageDown}{PageUp}{Enter} {Shift>}{F10}{/Shift}',
  );
  expect(screen.getByRole('menu')).toBeDefined();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  // Shift alone is a key the list does not use.
  expect(onItemKeyDown.mock.calls.map(([, event]) => event.key)).toEqual([
    'Shift',
  ]);
  expect(focused()).toBe('Preset 1');
  expect(selected()).toEqual(['Preset 1']);
});

test('the arrows across the list are the app’s', async () => {
  const onItemKeyDown = vi.fn();
  const user = await presetList({ onItemKeyDown });
  await user.keyboard('{ArrowRight}{ArrowLeft}');
  expect(onItemKeyDown.mock.calls.map(([, event]) => event.key)).toEqual([
    'ArrowRight',
    'ArrowLeft',
  ]);
  expect(focused()).toBe('Preset 1');
});
