import { Panel } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Text, View } from '@soundor/react';

export default function Demo() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Panel title="Surface">
        <Text style={{ fontSize: 12, color: theme.color.text }}>
          Surface panel
        </Text>
      </Panel>
      <Panel title="Display" variant="display">
        <Text style={{ fontSize: 12, color: theme.color.displayText }}>
          Display panel
        </Text>
      </Panel>
    </View>
  );
}
