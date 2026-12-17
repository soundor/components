import { Pressable, Text, View } from '@soundor/react';
import { render, screen, userEvent } from '@soundor/testing-library/react';
import { useState } from 'react';
import { expect, test } from 'vitest';

import { useSelection } from '../../headless';
import { Button, Menu, SelectableList, TextField } from '../../index';

const presets = [
  { id: 'hall', label: 'Hall' },
  { id: 'plate', label: 'Plate' },
  { id: 'off', label: 'Unavailable', disabled: true },
  { id: 'room', label: 'Room' },
];

/** Presets whose menu's Delete removes the item, as Prism's does. */
function Deletable({ initial = presets }: { initial?: typeof presets }) {
  const [items, setItems] = useState(initial);
  const [ids, select] = useState<readonly string[]>([]);
  return (
    <>
      <Button>Before</Button>
      <SelectableList
        accessibilityLabel="Presets"
        items={items}
        selectedIds={ids}
        onSelectionChange={select}
        itemMenu={(item) => (
          <Menu.Item
            onPress={() =>
              setItems((current) => current.filter((i) => i.id !== item.id))
            }
          >
            Delete
          </Menu.Item>
        )}
      />
      <Button>After</Button>
    </>
  );
}

const option = (name: string) => screen.getByRole('option', { name });

async function remove(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(option(name));
  await user.keyboard('{Shift>}{F10}{/Shift}');
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
  expect(screen.queryByRole('option', { name })).toBeNull();
}

test('deleting the focused item from its menu focuses the next enabled item', async () => {
  const user = userEvent.setup();
  await render(<Deletable />);
  await remove(user, 'Plate');
  // Past the disabled item.
  expect(option('Room').focused).toBe(true);
  // And the list's Tab stop is there.
  await user.tab({ shift: true });
  await user.tab();
  expect(option('Room').focused).toBe(true);
});

test('deleting the last item focuses the previous enabled one', async () => {
  const user = userEvent.setup();
  await render(<Deletable />);
  await remove(user, 'Room');
  expect(option('Plate').focused).toBe(true);
});

test('deleting the only item left moves focus to the next stop, as Tab would', async () => {
  const user = userEvent.setup();
  await render(<Deletable initial={[{ id: 'hall', label: 'Hall' }]} />);
  await remove(user, 'Hall');
  expect(screen.getByRole('button', { name: 'After' }).focused).toBe(true);
});

test('a filter that removes the focused item while it has focus moves focus on', async () => {
  const user = userEvent.setup();
  const list = (items: typeof presets) => (
    <SelectableList
      accessibilityLabel="Presets"
      items={items}
      selectedIds={[]}
      onSelectionChange={() => {}}
    />
  );
  const { rerender } = await render(list(presets));
  await user.click(option('Hall'));
  await rerender(list(presets.filter((item) => item.id !== 'hall')));
  expect(option('Plate').focused).toBe(true);
});

test('a filter typed elsewhere does not take focus from the field', async () => {
  const user = userEvent.setup();
  function Filtered() {
    const [query, setQuery] = useState('');
    return (
      <>
        <TextField
          accessibilityLabel="Search"
          value={query}
          onChange={setQuery}
        />
        <SelectableList
          accessibilityLabel="Presets"
          items={presets.filter((item) =>
            item.label.toLowerCase().includes(query.toLowerCase()),
          )}
          selectedIds={[]}
          onSelectionChange={() => {}}
        />
      </>
    );
  }
  await render(<Filtered />);
  await user.click(option('Hall'));
  const search = screen.getByRole('textinput', { name: 'Search' });
  await user.click(search);
  await user.keyboard('ro');
  expect(screen.queryByRole('option', { name: 'Hall' })).toBeNull();
  expect(search.focused).toBe(true);
});

test('useSelection keeps focus in a custom list when the focused item goes', async () => {
  const user = userEvent.setup();
  function Custom() {
    const [items, setItems] = useState(presets);
    const selection = useSelection({
      items,
      selectedIds: [],
      onSelectionChange: () => {},
    });
    return (
      <View accessibilityRole="listbox" accessibilityLabel="Presets">
        {items.map((item) => (
          <Pressable
            key={item.id}
            ref={(node) => selection.attach(item.id, node)}
            accessibilityRole="option"
            accessibilityLabel={item.label}
            disabled={item.disabled}
            tabStop={selection.tabStop(item.id)}
            onFocus={() => selection.onFocus(item.id)}
            onKeyDown={(event) => {
              if (event.key === 'Delete')
                setItems((current) => current.filter((i) => i !== item));
              else selection.onKeyDown(item.id, event);
            }}
          >
            <Text>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  }
  await render(<Custom />);
  await user.click(option('Hall'));
  await user.keyboard('{Delete}');
  expect(option('Plate').focused).toBe(true);
});
