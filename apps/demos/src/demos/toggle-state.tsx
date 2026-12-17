import { Toggle } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Circle, Power } from '@soundor/icons/lucide';
import { View } from '@soundor/react';
import { useState } from 'react';

export default function Demo() {
  const theme = useTheme();
  const warm = theme.color.warning;
  const [power, setPower] = useState(true);
  const [record, setRecord] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Toggle
        label="Power"
        icon={Power}
        value={power}
        onChange={setPower}
        styles={{
          root: ({ on, hovered }) =>
            on && {
              backgroundColor: theme.color.surface,
              borderColor: hovered ? theme.color.text : warm,
            },
          label: ({ on }) => on && { color: warm },
        }}
      />
      <Toggle
        label="Record"
        icon={Circle}
        value={record}
        onChange={setRecord}
        styles={{
          root: ({ on }) => on && { backgroundColor: theme.color.coralSoft },
          label: ({ on, hovered }) =>
            (on || hovered) && { color: theme.color.coralStrong },
        }}
      />
    </View>
  );
}
