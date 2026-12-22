import { Button, TextField } from '@soundor/components';
import { View } from '@soundor/react';
import { useRef, useState } from 'react';
import type { UiNode } from 'soundor:ui';

export default function Demo() {
  const [name, setName] = useState('Warm Pad');
  const field = useRef<UiNode>(null);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <TextField
        ref={field}
        label="Preset name"
        width={200}
        value={name}
        onChange={setName}
        selectOnFocus
      />
      <Button onPress={() => field.current?.focus()}>Rename</Button>
    </View>
  );
}
