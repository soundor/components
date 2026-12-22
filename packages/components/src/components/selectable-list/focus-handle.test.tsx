import { Text } from '@soundor/react';
import { act, render, screen, userEvent } from '@soundor/testing-library/react';
import { createRef } from 'react';
import type { UiNode } from 'soundor:ui';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  Button,
  SelectableList,
  type SelectableListHandle,
  type SelectableListProps,
} from '../../index';

const presets = [
  { id: 'off', label: 'Unavailable', disabled: true },
  { id: 'hall', label: 'Hall' },
  { id: 'plate', label: 'Plate' },
  { id: 'room', label: 'Room' },
];

afterEach(() => {
  vi.restoreAllMocks();
});

const option = (name: string) => screen.getByRole('option', { name });
const before = () => screen.getByRole('button', { name: 'Before' });

/** A list under a button that has focus, as a search field would. */
async function list(props: Partial<SelectableListProps<string>> = {}) {
  const ref = createRef<SelectableListHandle<string>>();
  const onChange = vi.fn();
  const ui = (more: Partial<SelectableListProps<string>> = {}) => (
    <>
      <Button>Before</Button>
      <SelectableList
        ref={ref}
        accessibilityLabel="Presets"
        items={presets}
        selectedIds={[]}
        onSelectionChange={onChange}
        {...props}
        {...more}
      />
    </>
  );
  const { rerender } = await render(ui());
  const user = userEvent.setup();
  await user.tab();
  expect(before().focused).toBe(true);
  const focus = async (id?: string) => {
    let result: boolean | undefined;
    await act(() => {
      result = ref.current!.focus(id);
    });
    return result;
  };
  return {
    ref,
    user,
    focus,
    onChange,
    update: (more: Partial<SelectableListProps<string>>) => rerender(ui(more)),
  };
}

test('focus(id) focuses the item, scrolls it into view and makes it the Tab stop', async () => {
  const { focus, user } = await list();
  const scrolled: string[] = [];
  const proto = Object.getPrototypeOf(before()) as UiNode;
  vi.spyOn(proto, 'scrollIntoView').mockImplementation(function (this: UiNode) {
    scrolled.push(this.accessibility.label ?? '');
  });
  expect(await focus('room')).toBe(true);
  expect(option('Room').focused).toBe(true);
  expect(scrolled).toEqual(['Room']);
  await user.tab({ shift: true });
  expect(before().focused).toBe(true);
  await user.tab();
  expect(option('Room').focused).toBe(true);
});

describe('focus() focuses the Tab stop', () => {
  test('the last-focused item, before the selected one', async () => {
    const { focus, user } = await list({ selectedIds: ['plate'] });
    await focus('room');
    await user.click(before());
    expect(await focus()).toBe(true);
    expect(option('Room').focused).toBe(true);
  });

  test('the selected item, when none had focus', async () => {
    const { focus } = await list({ selectedIds: ['plate'] });
    expect(await focus()).toBe(true);
    expect(option('Plate').focused).toBe(true);
  });

  test('the selected item, when the last-focused one is gone', async () => {
    const { focus, user, update } = await list({ selectedIds: ['plate'] });
    await focus('room');
    await user.click(before());
    await update({ items: presets.filter((item) => item.id !== 'room') });
    expect(await focus()).toBe(true);
    expect(option('Plate').focused).toBe(true);
  });

  test('the first enabled item, when none is selected', async () => {
    const { focus } = await list();
    expect(await focus()).toBe(true);
    expect(option('Hall').focused).toBe(true);
  });
});

describe('focus returns false and moves nothing', () => {
  test.each([
    ['a missing id', 'gone'],
    ['a disabled id', 'off'],
  ])('for %s', async (_, id) => {
    const { focus } = await list();
    expect(await focus(id)).toBe(false);
    expect(before().focused).toBe(true);
  });

  test.each([
    ['an empty list', []],
    ['a list with no enabled item', presets.slice(0, 1)],
  ])('for %s', async (_, items) => {
    const { focus } = await list({ items });
    expect(await focus()).toBe(false);
    expect(await focus('hall')).toBe(false);
    expect(before().focused).toBe(true);
  });

  test('for an item not rendered yet, and focuses it once it is', async () => {
    const { focus, update } = await list();
    expect(await focus('new')).toBe(false);
    expect(before().focused).toBe(true);
    await update({ items: [...presets, { id: 'new', label: 'New' }] });
    expect(await focus('new')).toBe(true);
    expect(option('New').focused).toBe(true);
  });
});

test.each([false, true])(
  'focus never changes the selection, with selectionFollowsFocus %s',
  async (selectionFollowsFocus) => {
    const { focus, onChange } = await list({
      selectionFollowsFocus,
      selectedIds: ['plate'],
    });
    await focus('room');
    expect(option('Room').focused).toBe(true);
    await focus();
    await focus('hall');
    await focus('off');
    expect(option('Hall').focused).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  },
);

test('the handle is the same object after a render, which draws no row', async () => {
  const renderItem = vi.fn((item: { label: string }) => (
    <Text accessible={false}>{item.label}</Text>
  ));
  const { ref, update } = await list({ renderItem });
  const handle = ref.current;
  expect(handle).not.toBeNull();
  renderItem.mockClear();
  await update({ onSelectionChange: () => {} });
  expect(ref.current).toBe(handle);
  expect(renderItem).not.toHaveBeenCalled();
  await update({ items: [...presets], selectedIds: ['hall'] });
  expect(ref.current).toBe(handle);
});

test('an inline callback ref is given the same handle each render', async () => {
  const handles = new Set<SelectableListHandle<string>>();
  const ui = () => (
    <SelectableList
      ref={(handle: SelectableListHandle<string> | null) => {
        if (handle) handles.add(handle);
      }}
      accessibilityLabel="Presets"
      items={presets}
      selectedIds={[]}
      onSelectionChange={() => {}}
    />
  );
  const { rerender } = await render(ui());
  await rerender(ui());
  expect(handles.size).toBe(1);
});
