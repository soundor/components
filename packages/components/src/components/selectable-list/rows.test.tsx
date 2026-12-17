// Benchmark, 400 rows with itemActions, itemMenu and renderItem on the
// simulated runtime: one click called each of them 800 times before rows were
// memoised (about 140 ms) and now calls itemActions and itemMenu 0 times and
// renderItem 4 (about 48 ms, most of it userEvent); two ArrowDowns went from
// 800 calls each (about 125 ms) to the same 0, 0 and 4 (about 6 ms).

import { Text } from '@soundor/react';
import {
  render,
  screen,
  userEvent,
  within,
} from '@soundor/testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';

import {
  Menu,
  SelectableList,
  type SelectableListItem,
  type SelectableListItemAction,
} from '../../index';

const Star = () => <Text>☆</Text>;

const items: readonly SelectableListItem<string>[] = Array.from(
  { length: 400 },
  (_, index) => ({ id: `p${index}`, label: `Preset ${index}` }),
);

/**
 * A preset browser of 400 rows, with stable items and callbacks, counting
 * how often each is called.
 */
async function browser() {
  const itemActions = vi.fn(
    (item: SelectableListItem<string>): readonly SelectableListItemAction[] => [
      { label: 'Favourite', icon: Star, onPress: () => {}, checked: false },
      { label: `More for ${item.label}`, icon: Star, opensMenu: true },
    ],
  );
  const itemMenu = vi.fn((item: SelectableListItem<string>) => (
    <Menu.Item onPress={() => {}}>{`Rename ${item.label}`}</Menu.Item>
  ));
  const renderItem = vi.fn((item: SelectableListItem<string>) => (
    <Text accessible={false}>{item.label}</Text>
  ));
  function Browser() {
    const [ids, select] = useState<readonly string[]>(['p0']);
    return (
      <SelectableList
        accessibilityLabel="Presets"
        items={items}
        selectedIds={ids}
        onSelectionChange={select}
        itemActions={itemActions}
        itemMenu={itemMenu}
        renderItem={renderItem}
      />
    );
  }
  await render(<Browser />);
  const calls = () => ({
    itemActions: itemActions.mock.calls.length,
    itemMenu: itemMenu.mock.calls.length,
    renderItem: renderItem.mock.calls.length,
  });
  const reset = () => {
    itemActions.mockClear();
    itemMenu.mockClear();
    renderItem.mockClear();
  };
  return { user: userEvent.setup(), calls, reset, itemMenu };
}

const option = (index: number) =>
  screen.getByRole('option', { name: `Preset ${index}` });

test('a click redraws only the rows whose state changed', async () => {
  const { user, calls, reset } = await browser();
  expect(calls().itemMenu).toBe(0);
  reset();
  await user.click(option(200));
  expect(option(200).accessibility.state?.selected).toBe(true);
  const { itemActions, itemMenu, renderItem } = calls();
  // Before: 800, 800 and 800.
  expect(itemActions).toBe(0);
  expect(itemMenu).toBe(0);
  // The pressed row through its press, hover and focus, and the row that
  // lost the selection.
  expect(renderItem).toBeLessThan(12);
});

test('the arrow keys draw only the rows that lose and take focus', async () => {
  const { user, calls, reset } = await browser();
  await user.click(option(10));
  reset();
  await user.keyboard('{ArrowDown}{ArrowDown}');
  expect(option(12).focused).toBe(true);
  const { itemActions, itemMenu, renderItem } = calls();
  // Before: 1600 calls of itemMenu for two keys.
  expect(itemActions).toBe(0);
  expect(itemMenu).toBe(0);
  expect(renderItem).toBeLessThan(12);
  // The Tab stop followed focus, without drawing the list.
  await user.tab({ shift: true });
  await user.tab();
  expect(option(12).focused).toBe(true);
});

test('a menu is built when it opens, for its item only', async () => {
  const { user, reset, itemMenu } = await browser();
  await user.click(option(3));
  reset();
  await user.keyboard('{Shift>}{F10}{/Shift}');
  const menu = screen.getByRole('menu');
  expect(
    within(menu).getByRole('menuitem', { name: 'Rename Preset 3' }),
  ).toBeDefined();
  expect(new Set(itemMenu.mock.calls.map(([item]) => item.id))).toEqual(
    new Set(['p3']),
  );
});

test('a menu with nothing in it does not stay open', async () => {
  const user = userEvent.setup();
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={items.slice(0, 2)}
      selectedIds={[]}
      onSelectionChange={() => {}}
      itemMenu={(item) =>
        item.id === 'p0' ? null : (
          <Menu.Item onPress={() => {}}>Rename</Menu.Item>
        )
      }
    />,
  );
  await user.click(option(0));
  await user.keyboard('{Shift>}{F10}{/Shift}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(option(0).focused).toBe(true);
  await user.keyboard('{ArrowDown}{Shift>}{F10}{/Shift}');
  expect(screen.getByRole('menu')).toBeDefined();
});
