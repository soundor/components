import { Pressable, Text, View } from '@soundor/react';
import { render, screen, userEvent } from '@soundor/testing-library/react';
import { useState } from 'react';
import { environment } from 'soundor:host';
import { describe, expect, test, vi } from 'vitest';

import { useSelection } from '../../headless';
import {
  AlertDialog,
  Button,
  Menu,
  SelectableList,
  TextField,
  type SelectableListProps,
} from '../../index';

type User = ReturnType<typeof userEvent.setup>;

// C is unavailable.
const letters = ['A', 'B', 'C', 'D', 'E'].map((id) => ({
  id,
  label: id,
  disabled: id === 'C',
}));

const mod =
  environment.platform === 'macos' || environment.platform === 'ios'
    ? 'Meta'
    : 'Control';

const option = (name: string) => screen.getByRole('option', { name });
const focused = () =>
  screen.queryAllByRole('option').find((node) => node.focused)?.accessibility
    .label;
const selected = () =>
  screen
    .queryAllByRole('option', { selected: true })
    .map((node) => node.accessibility.label)
    .join('');

const none = {};
const follows = { selectionFollowsFocus: true };
const multiple = { multiple: true };
const both = { multiple: true, selectionFollowsFocus: true };

type ListOptions = Partial<SelectableListProps<string>> & {
  initial?: readonly string[];
};

/** A list the app removes items from, between two other stops. */
async function list({ initial = [], ...props }: ListOptions = {}) {
  const onChange = vi.fn<(ids: readonly string[]) => void>();
  let remove: (...ids: string[]) => void = () => {};
  function Fixture() {
    const [ids, select] = useState(initial);
    const [items, setItems] = useState(letters);
    remove = (...gone) =>
      setItems((all) => all.filter((item) => !gone.includes(item.id)));
    return (
      <>
        <TextField
          accessibilityLabel="Search"
          onChange={(text) => {
            if (text) remove(...text);
          }}
          value=""
        />
        <SelectableList
          accessibilityLabel="Letters"
          items={items}
          selectedIds={ids}
          onSelectionChange={(next) => {
            onChange(next);
            select(next);
          }}
          onItemKeyDown={(id, event) => {
            if (event.key === 'Delete') remove(id);
          }}
          {...props}
        />
        <Button>After</Button>
      </>
    );
  }
  await render(<Fixture />);
  return { user: userEvent.setup(), onChange };
}

const hold = async (user: User, key: string, act: () => Promise<void>) => {
  await user.keyboard(`{${key}>}`);
  await act();
  await user.keyboard(`{/${key}}`);
};

/** What a case leaves selected, and focused, with each combination. */
type Expected = [selected: string, focused: string];

interface Case {
  name: string;
  /** The focused item; B is selected, and nothing was switched before. */
  from: string;
  act: (user: User, arrows: { next: string; previous: string }) => unknown;
  none: Expected;
  follows: Expected;
  multiple: Expected;
  both: Expected;
}

const cases: Case[] = [
  {
    name: 'click',
    from: 'B',
    act: (user) => user.click(option('D')),
    none: ['D', 'D'],
    follows: ['D', 'D'],
    multiple: ['BD', 'D'],
    both: ['D', 'D'],
  },
  {
    name: 'click on the selected item',
    from: 'B',
    act: (user) => user.click(option('B')),
    none: ['B', 'B'],
    follows: ['B', 'B'],
    multiple: ['', 'B'],
    both: ['B', 'B'],
  },
  {
    name: 'click on a disabled item',
    from: 'B',
    act: (user) => user.click(option('C')),
    none: ['B', 'B'],
    follows: ['B', 'B'],
    multiple: ['B', 'B'],
    both: ['B', 'B'],
  },
  {
    name: 'Space',
    from: 'D',
    act: (user) => user.keyboard(' '),
    none: ['D', 'D'],
    follows: ['D', 'D'],
    multiple: ['BD', 'D'],
    both: ['BD', 'D'],
  },
  {
    name: 'Space on the selected item',
    from: 'B',
    act: (user) => user.keyboard(' '),
    none: ['B', 'B'],
    follows: ['B', 'B'],
    multiple: ['', 'B'],
    both: ['', 'B'],
  },
  {
    name: 'Enter',
    from: 'D',
    act: (user) => user.keyboard('{Enter}'),
    none: ['D', 'D'],
    follows: ['D', 'D'],
    multiple: ['BD', 'D'],
    both: ['D', 'D'],
  },
  {
    name: 'Enter on the selected item',
    from: 'B',
    act: (user) => user.keyboard('{Enter}'),
    none: ['B', 'B'],
    follows: ['B', 'B'],
    multiple: ['', 'B'],
    both: ['B', 'B'],
  },
  {
    name: 'next arrow',
    from: 'B',
    act: (user, { next }) => user.keyboard(`{${next}}`),
    none: ['B', 'D'],
    follows: ['D', 'D'],
    multiple: ['B', 'D'],
    both: ['D', 'D'],
  },
  {
    name: 'previous arrow',
    from: 'B',
    act: (user, { previous }) => user.keyboard(`{${previous}}`),
    none: ['B', 'A'],
    follows: ['A', 'A'],
    multiple: ['B', 'A'],
    both: ['A', 'A'],
  },
  ...(
    [
      ['Home', 'A'],
      ['End', 'E'],
      ['PageUp', 'A'],
      ['PageDown', 'E'],
    ] as const
  ).map(([key, to]): Case => ({
    name: key,
    from: 'B',
    act: (user) => user.keyboard(`{${key}}`),
    none: ['B', to],
    follows: [to, to],
    multiple: ['B', to],
    both: [to, to],
  })),
  {
    name: 'Shift+click with no item switched before',
    from: 'B',
    act: (user) => hold(user, 'Shift', () => user.click(option('E'))),
    none: ['E', 'E'],
    follows: ['E', 'E'],
    multiple: ['BE', 'E'],
    // From the first selected item.
    both: ['BDE', 'E'],
  },
  {
    name: 'Shift+next arrow',
    from: 'B',
    act: (user, { next }) => user.keyboard(`{Shift>}{${next}}{/Shift}`),
    none: ['B', 'D'],
    follows: ['D', 'D'],
    multiple: ['BD', 'D'],
    both: ['BD', 'D'],
  },
  {
    name: 'Shift+previous arrow',
    from: 'E',
    act: (user, { previous }) => user.keyboard(`{Shift>}{${previous}}{/Shift}`),
    none: ['B', 'D'],
    follows: ['D', 'D'],
    multiple: ['BDE', 'D'],
    both: ['DE', 'D'],
  },
  {
    name: 'Shift+Home',
    from: 'D',
    act: (user) => user.keyboard('{Shift>}{Home}{/Shift}'),
    none: ['B', 'A'],
    follows: ['A', 'A'],
    multiple: ['ABD', 'A'],
    both: ['ABD', 'A'],
  },
  {
    name: 'Shift+PageDown',
    from: 'B',
    act: (user) => user.keyboard('{Shift>}{PageDown}{/Shift}'),
    none: ['B', 'E'],
    follows: ['E', 'E'],
    multiple: ['BDE', 'E'],
    both: ['BDE', 'E'],
  },
  {
    name: 'Ctrl/Cmd+click',
    from: 'B',
    act: (user) => hold(user, mod, () => user.click(option('D'))),
    none: ['D', 'D'],
    follows: ['D', 'D'],
    multiple: ['BD', 'D'],
    both: ['BD', 'D'],
  },
  {
    name: 'Ctrl/Cmd+click on the selected item',
    from: 'B',
    act: (user) => hold(user, mod, () => user.click(option('B'))),
    none: ['B', 'B'],
    follows: ['B', 'B'],
    multiple: ['', 'B'],
    both: ['', 'B'],
  },
  {
    name: 'Ctrl/Cmd+A',
    from: 'B',
    act: (user) => user.keyboard(`{${mod}>}a{/${mod}}`),
    none: ['B', 'B'],
    follows: ['B', 'B'],
    multiple: ['ABDE', 'B'],
    both: ['ABDE', 'B'],
  },
  {
    name: 'Ctrl+arrow',
    from: 'B',
    act: (user, { next }) => user.keyboard(`{Control>}{${next}}{/Control}`),
    none: ['B', 'B'],
    follows: ['B', 'D'],
    multiple: ['B', 'B'],
    both: ['B', 'D'],
  },
];

const combinations = { none, follows, multiple, both };

describe.each([
  { orientation: 'vertical', next: 'ArrowDown', previous: 'ArrowUp' },
  { orientation: 'horizontal', next: 'ArrowRight', previous: 'ArrowLeft' },
] as const)('$orientation', ({ orientation, ...arrows }) => {
  describe.each(['none', 'follows', 'multiple', 'both'] as const)(
    '%s',
    (combination) => {
      test.each(cases)('$name', async ({ from, act, ...expected }) => {
        const { user, onChange } = await list({
          ...combinations[combination],
          orientation,
          initial: ['B'],
        });
        option(from).focus();
        await act(user, arrows);
        const [ids, at] = expected[combination];
        expect(selected()).toBe(ids);
        expect(focused()).toBe(at);
        // Once for the action, and not at all when nothing changed.
        expect(onChange).toHaveBeenCalledTimes(ids === 'B' ? 0 : 1);
      });
    },
  );
});

describe('multiple alone', () => {
  test('Shift+click adds the range from the last item switched, and takes nothing away', async () => {
    const { user } = await list(multiple);
    await user.click(option('E'));
    await user.click(option('B'));
    await hold(user, 'Shift', () => user.click(option('D')));
    expect(selected()).toBe('BDE');
    // Shorter, and the other way: still only adds.
    await hold(user, 'Shift', () => user.click(option('B')));
    expect(selected()).toBe('BDE');
    await hold(user, 'Shift', () => user.click(option('A')));
    expect(selected()).toBe('ABDE');
  });

  test('an item switched off starts a range too', async () => {
    const { user } = await list({ ...multiple, initial: ['B'] });
    await user.click(option('B'));
    expect(selected()).toBe('');
    await hold(user, 'Shift', () => user.click(option('D')));
    expect(selected()).toBe('BD');
  });

  test('Shift+click adds only the clicked item when the last one switched is gone', async () => {
    const { user } = await list(multiple);
    await user.click(option('A'));
    await user.keyboard('{Delete}');
    await hold(user, 'Shift', () => user.click(option('E')));
    expect(selected()).toBe('E');
  });

  test('Shift with a key adds from the item it leaves, and back again', async () => {
    const { user, onChange } = await list(multiple);
    await user.click(option('A'));
    // Without Shift: moves only.
    await user.keyboard('{ArrowDown}{ArrowDown}');
    onChange.mockClear();
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toBe('ADE');
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}');
    expect(selected()).toBe('ADE');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('select all keeps a disabled item that is selected, and is no change the second time', async () => {
    const { user, onChange } = await list({
      ...multiple,
      initial: ['E', 'C'],
    });
    option('A').focus();
    await user.keyboard(`{${mod}>}a{/${mod}}`);
    expect(selected()).toBe('ABCDE');
    await user.keyboard(`{${mod}>}a{/${mod}}`);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

test('Ctrl/Cmd+A is the app’s key without multiple', async () => {
  const onItemKeyDown = vi.fn();
  const { user } = await list({ ...follows, onItemKeyDown });
  option('A').focus();
  await user.keyboard(`{${mod}>}a{/${mod}}`);
  expect(onItemKeyDown.mock.calls.map(([, event]) => event.key)).toContain('a');
});

test('moving previews, Enter and a double-click activate', async () => {
  const onItemActivate = vi.fn();
  const { user, onChange } = await list({ ...follows, onItemActivate });
  option('A').focus();
  await user.keyboard('{ArrowDown}');
  expect(selected()).toBe('B');
  expect(onItemActivate).not.toHaveBeenCalled();
  await user.keyboard('{Enter}');
  expect(onItemActivate.mock.calls.map(([id]) => id)).toEqual(['B']);
  await user.dblClick(option('E'));
  expect(onItemActivate.mock.calls.map(([id]) => id)).toEqual(['B', 'E']);
  expect(onChange.mock.calls).toEqual([[['B']], [['E']]]);
});

describe('a removed item', () => {
  test.each([follows, both])(
    'selects the replacement focus goes to, once: %o',
    async (options) => {
      const { user, onChange } = await list(options);
      await user.click(option('B'));
      onChange.mockClear();
      await user.keyboard('{Delete}');
      // Past the disabled item.
      expect(focused()).toBe('D');
      expect(selected()).toBe('D');
      expect(onChange.mock.calls).toEqual([[['D']]]);
    },
  );

  test('keeps what is still selected', async () => {
    const { user, onChange } = await list(both);
    await user.click(option('A'));
    await hold(user, mod, () => user.click(option('D')));
    onChange.mockClear();
    await user.keyboard('{Delete}');
    expect(focused()).toBe('E');
    expect(selected()).toBe('A');
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([none, multiple])(
    'selects nothing without selectionFollowsFocus: %o',
    async (options) => {
      const { user, onChange } = await list(options);
      await user.click(option('B'));
      onChange.mockClear();
      await user.keyboard('{Delete}');
      expect(focused()).toBe('D');
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  test('selects nothing while focus is in a search field', async () => {
    const { user, onChange } = await list(follows);
    await user.click(option('B'));
    onChange.mockClear();
    const search = screen.getByRole('textinput', { name: 'Search' });
    await user.click(search);
    await user.keyboard('B');
    expect(screen.queryByRole('option', { name: 'B' })).toBeNull();
    expect(search.focused).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  /** Deletes from the item's menu, at once or once an AlertDialog confirms. */
  function Deletable({ confirm }: { confirm: boolean }) {
    const [items, setItems] = useState(letters);
    const [ids, select] = useState<readonly string[]>([]);
    const [deleting, setDeleting] = useState<string>();
    const remove = (id?: string) =>
      setItems((all) => all.filter((item) => item.id !== id));
    return (
      <>
        <SelectableList
          accessibilityLabel="Letters"
          selectionFollowsFocus
          items={items}
          selectedIds={ids}
          onSelectionChange={select}
          itemMenu={({ id }) => (
            <Menu.Item onPress={() => (confirm ? setDeleting(id) : remove(id))}>
              Delete
            </Menu.Item>
          )}
        />
        <AlertDialog
          open={deleting !== undefined}
          onOpenChange={(open) => !open && setDeleting(undefined)}
        >
          <AlertDialog.Content>
            <AlertDialog.Title>Delete?</AlertDialog.Title>
            <AlertDialog.Actions>
              <AlertDialog.Cancel />
              <AlertDialog.Action onPress={() => remove(deleting)}>
                Confirm
              </AlertDialog.Action>
            </AlertDialog.Actions>
          </AlertDialog.Content>
        </AlertDialog>
      </>
    );
  }

  test.each([false, true])(
    'by its menu, opened with the pointer, selects the replacement (confirmed: %s)',
    async (confirm) => {
      const user = userEvent.setup();
      await render(<Deletable confirm={confirm} />);
      await user.pointer({ target: option('B'), keys: '[MouseRight]' });
      await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
      if (confirm)
        await user.click(screen.getByRole('button', { name: 'Confirm' }));
      expect(screen.queryByRole('option', { name: 'B' })).toBeNull();
      expect(focused()).toBe('D');
      expect(selected()).toBe('D');
    },
  );
});

describe('a menu opened with the pointer', () => {
  const Dot = () => <Text>•</Text>;
  const More = () => <Text>…</Text>;
  const menu: ListOptions = {
    itemMenu: () => <Menu.Item onPress={() => {}}>Rename</Menu.Item>,
    itemActions: () => [
      { label: 'Favourite', icon: Dot, onPress: () => {} },
      { label: 'More', icon: More, opensMenu: true },
    ],
  };
  const press = (user: User, target: Parameters<User['click']>[0]) =>
    user.pointer({ target, keys: '[MouseRight]' });

  test.each([follows, both])(
    'selects its row, and gives focus back to it: %o',
    async (options) => {
      const { user, onChange } = await list({
        ...options,
        ...menu,
        initial: ['A'],
      });
      await press(user, option('D'));
      expect(screen.getByRole('menu')).toBeDefined();
      expect(onChange.mock.calls).toEqual([[['D']]]);
      await user.keyboard('{Escape}');
      expect(focused()).toBe('D');
      expect(selected()).toBe('D');
    },
  );

  test('keeps the whole selection on a selected row', async () => {
    const { user, onChange } = await list({
      ...both,
      ...menu,
      initial: ['A', 'D'],
    });
    await press(user, option('D'));
    expect(screen.getByRole('menu')).toBeDefined();
    expect(selected()).toBe('AD');
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([none, multiple])(
    'selects nothing without selectionFollowsFocus: %o',
    async (options) => {
      const { user, onChange } = await list({ ...options, ...menu });
      await press(user, option('D'));
      expect(screen.getByRole('menu')).toBeDefined();
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  test('selects no disabled row', async () => {
    const { user, onChange } = await list({ ...follows, ...menu });
    await press(user, option('C'));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('from over an action button, focuses and selects the row', async () => {
    const { user } = await list({ ...follows, ...menu, initial: ['A'] });
    option('A').focus();
    await press(user, screen.getAllByText('•', { hidden: true })[1]!);
    await user.keyboard('{Escape}');
    expect(focused()).toBe('B');
    expect(selected()).toBe('B');
  });

  test('a "More" button and the keyboard select nothing', async () => {
    const { user, onChange } = await list({
      ...follows,
      ...menu,
      initial: ['A'],
    });
    option('A').focus();
    await user.click(screen.getAllByText('…', { hidden: true })[1]!);
    expect(screen.getByRole('menu')).toBeDefined();
    await user.keyboard('{Escape}');
    expect(focused()).toBe('A');
    await user.keyboard('{Control>}{ArrowDown}{/Control}{Shift>}{F10}{/Shift}');
    expect(screen.getByRole('menu')).toBeDefined();
    expect(selected()).toBe('A');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('focus from code or Tab selects nothing', () => {
  test.each([follows, both])('initialFocusId and Tab: %o', async (options) => {
    const { user, onChange } = await list({ ...options, initialFocusId: 'D' });
    expect(focused()).toBe('D');
    await user.tab();
    await user.tab({ shift: true });
    expect(focused()).toBe('D');
    expect(onChange).not.toHaveBeenCalled();
    // The keyboard goes on from there.
    await user.keyboard('{ArrowDown}');
    expect(selected()).toBe('E');
  });
});

test('useSelection: focus(id) selects nothing, and onContextMenu selects', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  function Custom() {
    const [ids, select] = useState<readonly string[]>([]);
    const selection = useSelection({
      items: letters,
      selectedIds: ids,
      onSelectionChange: (next) => {
        onChange(next);
        select(next);
      },
      selectionFollowsFocus: true,
    });
    return (
      <View accessibilityRole="listbox" accessibilityLabel="Letters">
        <Button onPress={() => selection.focus('D')}>Go to D</Button>
        {letters.map((item) => (
          <Pressable
            key={item.id}
            ref={(node) => selection.attach(item.id, node)}
            accessibilityRole="option"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: ids.includes(item.id) }}
            tabStop={selection.tabStop(item.id)}
            onFocus={() => selection.onFocus(item.id)}
            onContextMenu={(event) => selection.onContextMenu(item.id, event)}
          >
            <Text>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  }
  await render(<Custom />);
  await user.click(screen.getByRole('button', { name: 'Go to D' }));
  expect(focused()).toBe('D');
  expect(onChange).not.toHaveBeenCalled();
  await user.pointer({ target: option('B'), keys: '[MouseRight]' });
  expect(onChange.mock.calls).toEqual([[['B']]]);
});

test('moving the selection with focus draws only the rows that change', async () => {
  const renderItem = vi.fn((item: { label: string }) => (
    <Text accessible={false}>{item.label}</Text>
  ));
  const { user } = await list({ ...follows, renderItem });
  await user.click(option('A'));
  renderItem.mockClear();
  await user.keyboard('{ArrowDown}');
  expect(selected()).toBe('B');
  expect(new Set(renderItem.mock.calls.map(([item]) => item.label))).toEqual(
    new Set(['A', 'B']),
  );
});
