import { render, screen, userEvent } from '@soundor/testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';

import { Button, Menu, SelectableList } from '../../index';

const initial = [
  { id: 'hall', label: 'Hall' },
  { id: 'plate', label: 'Plate' },
  { id: 'room', label: 'Room' },
];

/**
 * Presets renamed as Prism's are: F2 or the menu's Rename starts, and a
 * name another preset has is refused.
 */
async function renamable() {
  const committed = vi.fn<(id: string, text: string) => void>();
  const cancelled = vi.fn<(id: string) => void>();
  const actions = vi.fn<() => void>();
  function Presets() {
    const [items, setItems] = useState(initial);
    const [ids, select] = useState<readonly string[]>(['hall']);
    const [editingId, setEditingId] = useState<string>();
    const [error, setError] = useState<string>();
    const check = (id: string, text: string) =>
      text.trim() === ''
        ? 'Give the preset a name'
        : items.some((item) => item.id !== id && item.label === text)
          ? 'A preset has that name'
          : undefined;
    return (
      <>
        <Button>Before</Button>
        <SelectableList
          accessibilityLabel="Presets"
          items={items}
          selectedIds={ids}
          onSelectionChange={select}
          itemActions={() => [
            { label: 'Favourite', icon: () => null, onPress: actions },
          ]}
          itemMenu={(item) => (
            <Menu.Item onPress={() => setEditingId(item.id)}>Rename</Menu.Item>
          )}
          onItemKeyDown={(id, event) => {
            if (event.key === 'F2') setEditingId(id);
          }}
          editingId={editingId}
          editError={error}
          onEditChange={(id, text) => setError(check(id, text))}
          onEditCommit={(id, text) => {
            committed(id, text);
            const problem = check(id, text);
            if (problem) return setError(problem);
            setItems((current) =>
              current.map((item) =>
                item.id === id ? { ...item, label: text } : item,
              ),
            );
            setEditingId(undefined);
          }}
          onEditCancel={(id) => {
            cancelled(id);
            setError(undefined);
            setEditingId(undefined);
          }}
        />
        <Button>After</Button>
      </>
    );
  }
  await render(<Presets />);
  return { user: userEvent.setup(), committed, cancelled, actions };
}

const option = (name: string) => screen.getByRole('option', { name });
const field = () => screen.getByRole('textinput');

test('F2 starts renaming with the label selected; Enter commits and focus goes back to the row', async () => {
  const { user, committed } = await renamable();
  await user.click(option('Plate'));
  await user.keyboard('{F2}');
  expect(field().focused).toBe(true);
  expect(field().value).toBe('Plate');
  expect([field().selectionStart, field().selectionEnd]).toEqual([0, 5]);
  // The option is the field while it is renamed, with no actions.
  expect(screen.queryByRole('option', { name: 'Plate' })).toBeNull();
  // Typing replaces the selected label.
  await user.keyboard('Shimmer{Enter}');
  expect(committed).toHaveBeenCalledExactlyOnceWith('plate', 'Shimmer');
  expect(screen.queryByRole('textinput')).toBeNull();
  expect(option('Shimmer').focused).toBe(true);
  // The list's keys work again.
  await user.keyboard('{ArrowDown}');
  expect(option('Room').focused).toBe(true);
});

test("Esc cancels, keeping the label, and focus goes back to the row; the list's keys don't act while editing", async () => {
  const { user, committed, cancelled } = await renamable();
  await user.click(option('Plate'));
  await user.keyboard('{F2}{End}{ArrowLeft}{ArrowUp}{Home}x');
  // The keys moved the caret: x went in before the label.
  expect(field().value).toBe('xPlate');
  await user.keyboard('{Escape}');
  expect(cancelled).toHaveBeenCalledExactlyOnceWith('plate');
  expect(committed).not.toHaveBeenCalled();
  expect(option('Plate').focused).toBe(true);
  expect(option('Hall').accessibility.state?.selected).toBe(false);
});

test('an error shows on the field, and the commit is refused while it is set', async () => {
  const { user, committed } = await renamable();
  await user.click(option('Plate'));
  await user.keyboard('{F2}Hall');
  expect(field().accessibility.hint).toBe('A preset has that name');
  expect(
    screen.getByText('A preset has that name', { hidden: true }),
  ).toBeDefined();
  await user.keyboard('{Enter}');
  expect(committed).not.toHaveBeenCalled();
  expect(field().focused).toBe(true);
  await user.keyboard(' 2{Enter}');
  expect(committed).toHaveBeenCalledExactlyOnceWith('plate', 'Hall 2');
  expect(option('Hall 2').focused).toBe(true);
});

test('the menu starts renaming, and a press elsewhere in the list commits before it selects', async () => {
  const { user, committed } = await renamable();
  await user.pointer({ target: option('Plate'), keys: '[MouseRight]' });
  await user.click(screen.getByRole('menuitem', { name: 'Rename' }));
  expect(field().focused).toBe(true);
  await user.keyboard('Shimmer');
  await user.click(option('Room'));
  expect(committed).toHaveBeenCalledExactlyOnceWith('plate', 'Shimmer');
  expect(option('Shimmer')).toBeDefined();
  expect(option('Room').accessibility.state?.selected).toBe(true);
  expect(option('Room').focused).toBe(true);
});

test('focus leaving the field by Tab commits, once', async () => {
  const { user, committed } = await renamable();
  await user.click(option('Room'));
  await user.keyboard('{F2}Booth');
  await user.tab();
  expect(committed).toHaveBeenCalledExactlyOnceWith('room', 'Booth');
  expect(screen.getByRole('button', { name: 'After' }).focused).toBe(true);
});

test('a press in the field is the field’s: it neither selects the row nor ends the edit', async () => {
  const { user, committed } = await renamable();
  await user.click(option('Plate'));
  await user.keyboard('{F2}');
  await user.click(field());
  expect(field().focused).toBe(true);
  expect(committed).not.toHaveBeenCalled();
});
