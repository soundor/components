import { Menu, SelectableList } from '@soundor/components';
import { Ellipsis, Star } from '@soundor/icons/lucide';
import { Text, View } from '@soundor/react';
import { useState } from 'react';

const presets = [
  { id: 'hall', label: 'Concert Hall' },
  { id: 'plate', label: 'Vocal Plate' },
  { id: 'room', label: 'Drum Room' },
];

export default function Demo() {
  const [ids, select] = useState<readonly string[]>(['hall']);
  const [favourites, setFavourites] = useState<readonly string[]>(['plate']);
  const [last, setLast] = useState('');
  return (
    <View style={{ gap: 8, width: 220 }}>
      <SelectableList
        accessibilityLabel="Presets"
        items={presets}
        selectedIds={ids}
        onSelectionChange={select}
        itemActions={(item) => {
          const favourite = favourites.includes(item.id);
          return [
            {
              label: 'Favourite',
              checked: favourite,
              icon: ({ color }) => (
                <Star size={12} color={color} strokeWidth={1.75} />
              ),
              onPress: () =>
                setFavourites(
                  favourite
                    ? favourites.filter((id) => id !== item.id)
                    : [...favourites, item.id],
                ),
            },
            {
              label: 'More',
              icon: ({ color }) => (
                <Ellipsis size={12} color={color} strokeWidth={1.75} />
              ),
              opensMenu: true,
            },
          ];
        }}
        itemMenu={(item) => (
          <>
            <Menu.Item onPress={() => setLast(`Rename ${item.label}`)}>
              Rename
            </Menu.Item>
            <Menu.Item onPress={() => setLast(`Delete ${item.label}`)}>
              Delete
            </Menu.Item>
          </>
        )}
      />
      <Text accessibilityLabel="Last action" style={{ fontSize: 11 }}>
        {last}
      </Text>
    </View>
  );
}
