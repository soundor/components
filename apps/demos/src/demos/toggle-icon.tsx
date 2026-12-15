import { Toggle } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Headphones, Power, Snowflake } from '@soundor/icons/lucide';
import { View } from '@soundor/react';
import { useState } from 'react';

export default function Demo() {
  const theme = useTheme();
  const [on, setOn] = useState(true);
  const [solo, setSolo] = useState(false);
  const [frozen, setFrozen] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Toggle
        label="Band on"
        iconOnly
        value={on}
        onChange={setOn}
        onColor={theme.color.accent}
        icon={({ color }) => (
          <Power size={14} color={color} strokeWidth={1.75} />
        )}
      />
      <Toggle
        label="Solo band"
        iconOnly
        value={solo}
        onChange={setSolo}
        onColor={theme.color.displayWarning}
        icon={({ color }) => (
          <Headphones size={14} color={color} strokeWidth={1.75} />
        )}
      />
      <Toggle
        label="Freeze"
        variant="chip"
        value={frozen}
        onChange={setFrozen}
        icon={({ color }) => (
          <Snowflake size={12} color={color} strokeWidth={1.75} />
        )}
      />
    </View>
  );
}
