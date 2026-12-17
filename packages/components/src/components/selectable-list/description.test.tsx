import { Text } from '@soundor/react';
import { render, screen } from '@soundor/testing-library/react';
import { expect, test } from 'vitest';

import { SelectableList, type SelectableListItem } from '../../index';

const Star = () => <Text>☆</Text>;

const presets: readonly SelectableListItem<string>[] = [
  { id: 'hall', label: 'Hall', description: 'Factory, modified' },
  { id: 'plate', label: 'Plate', description: 'User' },
  { id: 'room', label: 'Room' },
];

const hint = (name: string) =>
  screen.getByRole('option', { name }).accessibility.hint;

test('an item is described after its label', async () => {
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={presets}
      selectedIds={[]}
      onSelectionChange={() => {}}
      renderItem={(item) => (
        <Text accessible={false}>{`${item.label} · ${item.description}`}</Text>
      )}
    />,
  );
  expect(hint('Hall')).toBe('Factory, modified');
  expect(hint('Room')).toBeUndefined();
});

test('a checked action is read as part of the option, by its checkedDescription or its label', async () => {
  const favourites = new Set(['hall', 'room']);
  const itemActions = (item: SelectableListItem<string>) => [
    {
      label: favourites.has(item.id)
        ? 'Remove from favourites'
        : 'Add to favourites',
      checkedDescription: 'favourite',
      checked: favourites.has(item.id),
      icon: Star,
      onPress: () => {},
    },
    {
      label: 'Locked',
      checked: item.id === 'room',
      icon: Star,
      onPress: () => {},
    },
  ];
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={presets}
      selectedIds={[]}
      onSelectionChange={() => {}}
      itemActions={itemActions}
    />,
  );
  expect(hint('Hall')).toBe('Factory, modified, favourite');
  expect(hint('Plate')).toBe('User');
  expect(hint('Room')).toBe('favourite, Locked');
});
