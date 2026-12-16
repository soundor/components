import { TextField } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Check, CircleX } from '@soundor/icons/lucide';
import { useState } from 'react';

const saved = ['Warm Pad', 'Bright Lead', 'Sub Bass'];

export default function Demo() {
  const theme = useTheme();
  const [name, setName] = useState('Warm Pad 2');
  const taken = saved.some(
    (preset) => preset.toLowerCase() === name.trim().toLowerCase(),
  );
  return (
    <TextField
      label="Save preset as"
      placeholder="Preset name"
      width={220}
      value={name}
      onChange={setName}
      error={taken ? 'A preset with this name exists' : undefined}
      description="Try Sub Bass, which is taken"
      renderTrailingIcon={({ invalid, empty }, { size }) =>
        empty ? null : invalid ? (
          <CircleX size={size} color={theme.color.danger} />
        ) : (
          <Check size={size} color={theme.color.positive} />
        )
      }
    />
  );
}
