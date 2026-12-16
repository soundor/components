import { TextField } from '@soundor/components';
import { View } from '@soundor/react';
import { useState } from 'react';

export default function Demo() {
  const [delay, setDelay] = useState('250');
  const ms = Number(delay);
  const invalid =
    delay.trim() === '' || !Number.isFinite(ms) || ms < 0 || ms > 2000;
  return (
    <View style={{ gap: 14 }}>
      <TextField
        label="Pre-delay"
        width={160}
        value={delay}
        onChange={setDelay}
        trailingText="ms"
        description="0 to 2000"
        error={invalid ? 'A time from 0 to 2000' : undefined}
      />
      <TextField
        label="Impulse URL"
        width={260}
        leadingText="https://"
        defaultValue="example.com/hall.wav"
      />
    </View>
  );
}
