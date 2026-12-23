import { Menu, SelectableList } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Star } from '@soundor/icons/tabler';
import { Star as StarFilled } from '@soundor/icons/tabler/filled';
import { Text, View } from '@soundor/react';
import { useState } from 'react';

// The bank each preset is from, shown after its name and read after it.
const presets = [
  { id: 'hall', label: 'Concert Hall', description: 'Factory' },
  { id: 'plate', label: 'Vocal Plate', description: 'Factory' },
  { id: 'room', label: 'Drum Room', description: 'User' },
  // Long enough to be cut short, clear of the star.
  {
    id: 'cathedral',
    label: 'Cathedral_Shimmer_Long_Tail_v2',
    description: 'User',
  },
];

export default function Demo() {
  const theme = useTheme();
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
        renderItem={(item) => (
          // One line: a long name is cut short, and the bank keeps its room.
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: 6,
              minWidth: 0,
            }}
          >
            <Text
              accessible={false}
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ color: theme.color.text, fontSize: 13, flexShrink: 1 }}
            >
              {item.label}
            </Text>
            <Text
              accessible={false}
              numberOfLines={1}
              style={{
                color: theme.color.textMuted,
                fontSize: 11,
                flexShrink: 0,
              }}
            >
              {item.description}
            </Text>
          </View>
        )}
        itemActions={(item) => {
          const favourite = favourites.includes(item.id);
          return [
            {
              label: 'Favourite',
              checkedDescription: 'favourite',
              checked: favourite,
              icon: Star,
              // On, a filled gold star: the state reads by its shape.
              renderIcon: ({ checked }, props, Icon) =>
                checked ? (
                  <StarFilled {...props} color={theme.color.warning} />
                ) : (
                  Icon && <Icon {...props} />
                ),
              onPress: () =>
                setFavourites(
                  favourite
                    ? favourites.filter((id) => id !== item.id)
                    : [...favourites, item.id],
                ),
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
      <Text
        accessibilityLabel="Last action"
        style={{ fontSize: 11, color: theme.color.text }}
      >
        {last}
      </Text>
    </View>
  );
}
