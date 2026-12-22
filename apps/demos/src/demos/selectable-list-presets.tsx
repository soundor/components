import { Button, SelectableList } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Text, View } from '@soundor/react';
import { useState } from 'react';

const banks = ['Factory', 'User'] as const;
const presets = banks.flatMap((section) =>
  Array.from({ length: 30 }, (_, index) => ({
    id: `${section.toLowerCase()}-${index + 1}`,
    label: `${section} ${index + 1}`,
    section,
  })),
);

/**
 * A preset browser as Prism's: it opens on the loaded preset, moving through
 * the list or a click previews one, and Enter or a double-click loads it.
 */
export default function Demo() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState('factory-24');
  const [ids, select] = useState<readonly string[]>([loaded]);
  const label = (id: string) => presets.find((p) => p.id === id)?.label;
  return (
    <View style={{ gap: 8, width: 220 }}>
      <Button
        onPress={() => {
          if (!open) select([loaded]);
          setOpen(!open);
        }}
      >
        {open ? 'Close browser' : 'Browse presets'}
      </Button>
      {open && (
        <View
          accessibilityLabel="Browser"
          // A gutter for the scrollbar, which is drawn over the content.
          style={{ height: 180, overflowY: 'scroll', paddingRight: 10 }}
        >
          <SelectableList
            accessibilityLabel="Presets"
            selectionFollowsFocus
            items={presets}
            selectedIds={ids}
            onSelectionChange={select}
            onItemActivate={setLoaded}
            initialFocusId={loaded}
          />
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <Text
          accessible={false}
          style={{ fontSize: 11, color: theme.color.text }}
        >
          Loaded:
        </Text>
        <Text
          accessibilityLabel="Loaded"
          style={{ fontSize: 11, color: theme.color.text }}
        >
          {label(loaded)}
        </Text>
      </View>
      {open && (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <Text
            accessible={false}
            style={{ fontSize: 11, color: theme.color.text }}
          >
            Previewing:
          </Text>
          <Text
            accessibilityLabel="Previewing"
            style={{ fontSize: 11, color: theme.color.text }}
          >
            {ids.map(label).join(', ')}
          </Text>
        </View>
      )}
    </View>
  );
}
