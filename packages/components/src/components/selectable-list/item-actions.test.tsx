import { Text } from '@soundor/react';
import {
  advanceTime,
  render,
  screen,
  userEvent,
  within,
} from '@soundor/testing-library/react';
import { useState } from 'react';
import { afterEach, expect, test, vi } from 'vitest';

import {
  Button,
  Menu,
  SelectableList,
  TextField,
  type IconProps,
  type IconRenderer,
  type SelectableListActionState,
  type SelectableListItemAction,
} from '../../index';
import { defaultTheme } from '../../theme';

afterEach(() => {
  vi.useRealTimers();
});

const Star = () => <Text>☆</Text>;
const FilledStar = () => <Text>★</Text>;
const Ellipsis = () => <Text>…</Text>;

const presets = [
  { id: 'hall', label: 'Hall' },
  { id: 'plate', label: 'Plate' },
] as const;

/**
 * A preset list as Prism's: a favourite star and a "More" button in each
 * row, and a menu with Rename.
 */
function Presets({
  onRename = () => {},
  onSelect = () => {},
}: {
  onRename?: (id: string) => void;
  onSelect?: (ids: readonly string[]) => void;
}) {
  const [ids, select] = useState<readonly string[]>(['hall']);
  const [favourites, setFavourites] = useState<readonly string[]>([]);
  return (
    <>
      <Button>Before</Button>
      <SelectableList
        accessibilityLabel="Presets"
        items={presets}
        selectedIds={ids}
        onSelectionChange={(next) => {
          onSelect(next);
          select(next);
        }}
        itemActions={(item) => {
          const favourite = favourites.includes(item.id);
          return [
            {
              label: 'Favourite',
              checked: favourite,
              icon: favourite ? FilledStar : Star,
              onPress: () =>
                setFavourites(
                  favourite
                    ? favourites.filter((id) => id !== item.id)
                    : [...favourites, item.id],
                ),
            },
            { label: 'More', icon: Ellipsis, opensMenu: true },
          ];
        }}
        itemMenu={(item) => (
          <Menu.Item onPress={() => onRename(item.id)}>Rename</Menu.Item>
        )}
      />
      <Button>After</Button>
    </>
  );
}

test('the list keeps one Tab stop, and its action buttons are not elements of their own', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  await user.tab();
  await user.tab();
  expect(screen.getByRole('option', { name: 'Hall' }).focused).toBe(true);
  await user.tab();
  expect(screen.getByRole('button', { name: 'After' }).focused).toBe(true);
  const list = screen.getByRole('listbox', { name: 'Presets' });
  expect(within(list).queryAllByRole('button')).toEqual([]);
  expect(within(list).queryAllByRole('text')).toEqual([]);
});

test('an option offers its actions to assistive technology, after its own and before Show menu', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn<(ids: readonly string[]) => void>();
  await render(<Presets onSelect={onSelect} />);
  const plate = screen.getByRole('option', { name: 'Plate' });
  expect(plate.accessibility.actions).toEqual([
    { name: 'activate' },
    { name: 'itemAction0', label: 'Favourite' },
    { name: 'showContextMenu' },
  ]);
  await user.accessibilityAction(plate, 'itemAction0');
  expect(screen.getAllByText('★', { hidden: true })).toHaveLength(1);
  expect(onSelect).not.toHaveBeenCalled();
});

test('a press on an action runs it without selecting the item', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn<(ids: readonly string[]) => void>();
  await render(<Presets onSelect={onSelect} />);
  await user.click(screen.getAllByText('☆', { hidden: true })[1]!);
  expect(screen.getAllByText('★', { hidden: true })).toHaveLength(1);
  expect(onSelect).not.toHaveBeenCalled();
  expect(
    screen.getByRole('option', { name: 'Hall' }).accessibility.state?.selected,
  ).toBe(true);
});

test('Shift+F10 on the focused option opens its menu: its actions, then the item menu', async () => {
  const user = userEvent.setup();
  const onRename = vi.fn<(id: string) => void>();
  await render(<Presets onRename={onRename} />);
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowDown}');
  const plate = screen.getByRole('option', { name: 'Plate' });
  expect(plate.focused).toBe(true);
  await user.keyboard('{Shift>}{F10}{/Shift}');
  const menu = screen.getByRole('menu');
  const items = within(menu).getAllByRole('menuitem');
  expect(items.map((item) => item.accessibility.label)).toEqual([
    'Favourite',
    'Rename',
  ]);
  expect(items[0]!.focused).toBe(true);
  // A favourite in the menu, then the menu again, now ticked.
  await user.keyboard('{Enter}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(plate.focused).toBe(true);
  await user.keyboard('{ContextMenu}');
  expect(
    within(screen.getByRole('menu')).getByRole('menuitem', {
      name: 'Favourite',
    }).accessibility.state?.checked,
  ).toBe(true);
  await user.keyboard('{ArrowDown}{Enter}');
  expect(onRename).toHaveBeenCalledExactlyOnceWith('plate');
});

test('a "More" action opens the item menu beside it, and Show menu does from a screen reader', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  await user.click(screen.getAllByText('…', { hidden: true })[1]!);
  expect(
    within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Rename' }),
  ).toBeDefined();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  const hall = screen.getByRole('option', { name: 'Hall' });
  hall.focus();
  await user.accessibilityAction(hall, 'showContextMenu');
  expect(screen.getByRole('menu')).toBeDefined();
});

test('a list without actions or a menu offers only its own', async () => {
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={presets}
      selectedIds={[]}
      onSelectionChange={() => {}}
    />,
  );
  expect(
    screen.getByRole('option', { name: 'Hall' }).accessibility.actions,
  ).toEqual([{ name: 'activate' }]);
});

test('an action that opens a menu needs one', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(
      <SelectableList
        accessibilityLabel="Presets"
        items={presets}
        selectedIds={[]}
        onSelectionChange={() => {}}
        itemActions={() => [{ label: 'More', icon: Ellipsis, opensMenu: true }]}
      />,
    ),
  ).rejects.toThrow('an action that opensMenu needs an itemMenu');
});

/** A list of one item whose one action has the given icon. */
function OneAction({
  action,
}: {
  action: Omit<SelectableListItemAction, 'label' | 'onPress' | 'opensMenu'>;
}) {
  return (
    <>
      <Button>Before</Button>
      <SelectableList
        accessibilityLabel="Presets"
        items={presets}
        selectedIds={[]}
        onSelectionChange={() => {}}
        itemActions={() => [
          { label: 'Favourite', onPress: () => {}, ...action },
        ]}
      />
    </>
  );
}

test('an icon component is drawn in the button and in the item menu', async () => {
  const user = userEvent.setup();
  const Glyph = vi.fn<(props: IconProps) => null>(() => null);
  const { rerender } = await render(<OneAction action={{ icon: Glyph }} />);
  expect(Glyph).toHaveBeenCalledWith(
    { size: 12, color: defaultTheme.color.textSecondary },
    undefined,
  );
  await rerender(<OneAction action={{ icon: Glyph, checked: true }} />);
  expect(Glyph.mock.lastCall?.[0]).toEqual({
    size: 12,
    color: defaultTheme.color.positive,
  });
  Glyph.mockClear();
  await user.tab();
  await user.tab();
  await user.keyboard('{Shift>}{F10}{/Shift}');
  expect(
    within(screen.getByRole('menu')).getByRole('menuitem', {
      name: 'Favourite',
    }),
  ).toBeDefined();
  // In the menu, at the menu's icon size.
  expect(Glyph.mock.calls.length).toBeGreaterThan(0);
  expect(Glyph.mock.lastCall?.[0].size).toBe(14);
});

test('renderIcon draws an action from its state, the icon props and the icon', async () => {
  const Glyph = (_props: IconProps) => null;
  const renderIcon = vi.fn<IconRenderer<SelectableListActionState>>(
    (_state, props, Icon) => Icon && <Icon {...props} />,
  );
  await render(
    <OneAction action={{ icon: Glyph, renderIcon, checked: true }} />,
  );
  expect(renderIcon).toHaveBeenCalledWith(
    { checked: true, hovered: false, pressed: false, selected: false },
    { size: 12, color: defaultTheme.color.positive },
    Glyph,
  );
});

test('an action needs an icon or a renderIcon', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(render(<OneAction action={{}} />)).rejects.toThrow(
    'the action "Favourite" needs an `icon` or a `renderIcon`',
  );
});

/** The box an action's icon is drawn in, in the named row. */
function actionBox(row: string, glyph: string) {
  const option = screen.getByRole('option', { name: row });
  return within(option).getByText(glyph, { hidden: true }).parent!;
}

test('actions show on the hovered or focused row, and hidden ones take no press', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  for (const row of ['Hall', 'Plate'])
    for (const glyph of ['☆', '…']) {
      expect(actionBox(row, glyph).style.opacity).toBe(0);
      expect(actionBox(row, glyph).style.pointerEvents).toBe('none');
    }
  await user.pointer({ target: screen.getByRole('option', { name: 'Plate' }) });
  expect(actionBox('Plate', '☆').style.opacity).toBe(1);
  expect(actionBox('Plate', '☆').style.pointerEvents).toBe('auto');
  expect(actionBox('Hall', '☆').style.opacity).toBe(0);
  await user.pointer({ target: screen.getByRole('button', { name: 'After' }) });
  expect(actionBox('Plate', '☆').style.opacity).toBe(0);
  // The list's Tab stop is the selected Hall.
  await user.tab();
  await user.tab();
  expect(screen.getByRole('option', { name: 'Hall' }).focused).toBe(true);
  expect(actionBox('Hall', '…').style.opacity).toBe(1);
  expect(actionBox('Plate', '…').style.opacity).toBe(0);
});

test('a press on an action does not focus its row, so it hides as the pointer leaves', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  const plate = screen.getByRole('option', { name: 'Plate' });
  await user.pointer({ target: plate });
  await user.click(actionBox('Plate', '☆'));
  await user.click(actionBox('Plate', '★'));
  await user.pointer({ target: screen.getByRole('button', { name: 'After' }) });
  expect(actionBox('Plate', '☆').style.opacity).toBe(0);
  expect(plate.focused).toBe(false);
});

test('an action button shows that it is pressed', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  // Checked, so that it shows wherever the pointer is.
  await user.click(actionBox('Plate', '☆'));
  await user.pointer({
    target: actionBox('Plate', '★'),
    keys: '[MouseLeft>]',
  });
  expect(actionBox('Plate', '★').style.opacity).toBe(
    defaultTheme.opacity.opacityPressed,
  );
  await user.pointer({ keys: '[/MouseLeft]' });
  expect(screen.queryByText('★', { hidden: true })).toBeNull();
});

test('a press on an action leaves focus in a search field', async () => {
  const user = userEvent.setup();
  await render(
    <>
      <TextField accessibilityLabel="Search" value="" onChange={() => {}} />
      <Presets />
    </>,
  );
  const search = screen.getByRole('textinput', { name: 'Search' });
  await user.click(search);
  expect(search.focused).toBe(true);
  await user.click(actionBox('Plate', '☆'));
  expect(actionBox('Plate', '★')).toBeDefined();
  expect(search.focused).toBe(true);
});

test('a press on an action leaves focus on another row', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  const hall = screen.getByRole('option', { name: 'Hall' });
  await user.click(hall);
  await user.click(actionBox('Plate', '☆'));
  expect(actionBox('Plate', '★')).toBeDefined();
  expect(hall.focused).toBe(true);
  // The keyboard goes on from there.
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('option', { name: 'Plate' }).focused).toBe(true);
});

test('an action that opensMenu focuses its menu, and Escape gives focus back', async () => {
  const user = userEvent.setup();
  await render(<Presets />);
  const hall = screen.getByRole('option', { name: 'Hall' });
  const plate = screen.getByRole('option', { name: 'Plate' });
  const openMore = async () => {
    await user.click(actionBox('Plate', '…'));
    expect(
      within(screen.getByRole('menu')).getByRole('menuitem', {
        name: 'Favourite',
      }).focused,
    ).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  };
  // With nothing focused before, nothing is after.
  await openMore();
  expect(hall.focused).toBe(false);
  expect(plate.focused).toBe(false);
  // To the row that had it, not the button's.
  await user.click(hall);
  await openMore();
  expect(hall.focused).toBe(true);
});

test('a checked action always shows: it is the row state', async () => {
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={presets}
      selectedIds={[]}
      onSelectionChange={() => {}}
      itemActions={(item) => [
        {
          label: 'Favourite',
          checked: item.id === 'plate',
          icon: item.id === 'plate' ? FilledStar : Star,
          onPress: () => {},
        },
      ]}
    />,
  );
  expect(actionBox('Plate', '★').style.opacity).toBe(1);
  expect(actionBox('Hall', '☆').style.opacity).toBe(0);
});

test('an action button shows its label on hover, and a press hides it', async () => {
  vi.useFakeTimers();
  await render(<Presets />);
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const tip = () => screen.queryByText('Favourite', { hidden: true });
  await user.pointer({ target: screen.getByRole('option', { name: 'Plate' }) });
  await user.pointer({ target: actionBox('Plate', '☆') });
  await advanceTime(400);
  expect(tip()).toBeNull();
  await advanceTime(200);
  expect(tip()).not.toBeNull();
  await user.click(actionBox('Plate', '☆'));
  expect(tip()).toBeNull();
});
