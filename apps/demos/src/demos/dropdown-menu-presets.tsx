import { Button, DropdownMenu, Menu } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Text, View, useViewSize } from '@soundor/react';
import { Fragment, useState } from 'react';

const sources = ['Vocal', 'Drum', 'Bass', 'Guitar', 'Keys', 'Synth', 'Mix'];
const characters = [
  'Air',
  'Body',
  'Clarity',
  'Glue',
  'Presence',
  'Punch',
  'Space',
  'Tilt',
  'Warmth',
  'Width',
];
const banks = ['Factory', 'Artist', 'User'].map((name) => ({
  name,
  presets: sources.flatMap((source) =>
    characters.map((character) => ({
      id: `${name}/${source} ${character}`,
      label: `${source} ${character}`,
    })),
  ),
}));

// 210 presets: the menu opens at the loaded one, no taller than 320 px, and
// keeps the way to the preset browser in view.
export default function Demo() {
  const theme = useTheme();
  const view = useViewSize();
  const [loaded, setLoaded] = useState('Artist/Keys Presence');
  const [last, setLast] = useState('Nothing yet');
  return (
    <View
      style={{
        alignItems: 'center',
        gap: 14,
        // At the top of the editor, as a plugin's preset menu is.
        height: Math.max(0, view.height - 40),
      }}
    >
      <DropdownMenu>
        <DropdownMenu.Trigger>
          <Button>{loaded.replace('/', ' · ')}</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          initialFocus="checked"
          accessibilityLabel="Presets"
          align="center"
          styles={{ root: { maxHeight: 320 } }}
        >
          {banks.map((bank, i) => (
            <Fragment key={bank.name}>
              {i > 0 && <Menu.Divider />}
              <Menu.Label>{bank.name}</Menu.Label>
              {bank.presets.map(({ id, label }) => (
                <Menu.Item
                  key={id}
                  checked={id === loaded}
                  onPress={() => setLoaded(id)}
                >
                  {label}
                </Menu.Item>
              ))}
            </Fragment>
          ))}
          <Menu.Footer>
            <Menu.Item onPress={() => setLast('Open preset browser')}>
              Open preset browser…
            </Menu.Item>
          </Menu.Footer>
        </DropdownMenu.Content>
      </DropdownMenu>
      <Text
        style={{
          fontFamily: theme.font.mono,
          fontSize: 11,
          color: theme.color.textSecondary,
        }}
      >
        Last action: {last}
      </Text>
    </View>
  );
}
