import { Divider } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Text, View } from '@soundor/react';

export default function Demo() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Text style={{ color: theme.color.text }}>Left</Text>
      <Divider orientation="vertical" length={32} />
      <Text style={{ color: theme.color.text }}>Right</Text>
    </View>
  );
}
