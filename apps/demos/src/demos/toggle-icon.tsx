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
        icon={Power}
      />
      <Toggle
        label="Solo band"
        iconOnly
        color={theme.color.displayWarning}
        value={solo}
        onChange={setSolo}
        icon={Headphones}
      />
      <Toggle
        label="Freeze"
        variant="chip"
        value={frozen}
        onChange={setFrozen}
        icon={Snowflake}
        renderIcon={({ on: frozen }, props, Icon) =>
          Icon && <Icon {...props} strokeWidth={frozen ? 2.5 : 1.75} />
        }
      />
    </View>
  );
}
