import { Text } from '@soundor/react';
import { render, screen, userEvent } from '@soundor/testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';

import { Button, SelectableList, type SelectionMode } from '../../index';

const presets = [
  { id: 'hall', label: 'Hall' },
  { id: 'plate', label: 'Plate' },
  { id: 'off', label: 'Unavailable', disabled: true },
  { id: 'room', label: 'Room' },
];

/** Presets that load on activation, recording what happened in order. */
async function presetList({
  selectionMode,
  activatable = true,
  initialFocusId,
}: {
  selectionMode?: SelectionMode;
  activatable?: boolean;
  initialFocusId?: string;
} = {}) {
  const log: string[] = [];
  function Presets() {
    const [ids, select] = useState<readonly string[]>([]);
    return (
      <>
        <Button>Before</Button>
        <SelectableList
          accessibilityLabel="Presets"
          items={presets}
          selectionMode={selectionMode}
          selectedIds={ids}
          onSelectionChange={(next) => {
            log.push(`select ${next.join(' ')}`);
            select(next);
          }}
          onItemActivate={
            activatable ? (id) => log.push(`activate ${id}`) : undefined
          }
          initialFocusId={initialFocusId}
        />
      </>
    );
  }
  await render(<Presets />);
  return { user: userEvent.setup(), log };
}

const option = (name: string) => screen.getByRole('option', { name });

test('Enter selects, then activates; Space only selects', async () => {
  const { user, log } = await presetList();
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowDown}{Enter}');
  expect(log).toEqual(['select plate', 'activate plate']);
  log.length = 0;
  await user.keyboard('{ArrowDown} ');
  expect(log).toEqual(['select room']);
});

test('a click selects, and a double-click selects once, then activates', async () => {
  const { user, log } = await presetList({ selectionMode: 'toggle' });
  await user.click(option('Hall'));
  expect(log).toEqual(['select hall']);
  log.length = 0;
  await user.dblClick(option('Plate'));
  // Toggle mode: the second click does not take the selection back.
  expect(log).toEqual(['select hall plate', 'activate plate']);
  expect(option('Plate').accessibility.state?.selected).toBe(true);
});

test('a disabled item never activates', async () => {
  const { user, log } = await presetList();
  await user.dblClick(option('Unavailable'));
  expect(log).toEqual([]);
});

test("activation is the option's default action to assistive technology", async () => {
  const { user, log } = await presetList();
  await user.accessibilityAction(option('Room'), 'activate');
  expect(log).toEqual(['select room', 'activate room']);
});

test('without onItemActivate, a double-click is two clicks, as before', async () => {
  const { user, log } = await presetList({
    selectionMode: 'toggle',
    activatable: false,
  });
  await user.dblClick(option('Plate'));
  expect(log).toEqual(['select plate', 'select ']);
});

test('initialFocusId focuses the item as the list mounts, and makes it the Tab stop', async () => {
  const { user } = await presetList({ initialFocusId: 'room' });
  expect(option('Room').focused).toBe(true);
  await user.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Before' }).focused).toBe(true);
  await user.tab();
  expect(option('Room').focused).toBe(true);
});

test('initialFocusId on a disabled item focuses nothing', async () => {
  await presetList({ initialFocusId: 'off' });
  expect(screen.getAllByRole('option').some((node) => node.focused)).toBe(
    false,
  );
});

test('a new onItemActivate each render draws no row again', async () => {
  const user = userEvent.setup();
  const renderItem = vi.fn((item: { label: string }) => (
    <Text accessible={false}>{item.label}</Text>
  ));
  const loaded = vi.fn();
  function Presets() {
    const [ids, select] = useState<readonly string[]>([]);
    return (
      <SelectableList
        accessibilityLabel="Presets"
        items={presets}
        selectedIds={ids}
        onSelectionChange={select}
        renderItem={renderItem}
        onItemActivate={(id) => loaded(id, ids)}
      />
    );
  }
  await render(<Presets />);
  await user.click(option('Hall'));
  renderItem.mockClear();
  await user.keyboard('{ArrowDown}');
  expect(renderItem).toHaveBeenCalledTimes(2);
  await user.keyboard('{Enter}');
  // The latest function, with the selection it was given.
  expect(loaded).toHaveBeenCalledExactlyOnceWith('plate', ['hall']);
});
