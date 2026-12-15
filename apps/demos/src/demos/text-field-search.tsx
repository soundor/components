import { Button, TextField } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { Search } from '@soundor/icons/lucide';
import { View } from '@soundor/react';
import { useRef, useState } from 'react';
import type { UiNode } from 'soundor:ui';

const presets = ['Hall', 'Large Hall', 'Plate', 'Room', 'Spring'];

export default function Demo() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const first = useRef<UiNode>(null);
  const shown = presets.filter((name) =>
    name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <View style={{ gap: 8, width: 200 }}>
      <TextField
        label="Search presets"
        placeholder="Search"
        width={200}
        value={query}
        onChange={setQuery}
        clearOnEscape
        leading={<Search size={12} color={theme.color.textMuted} />}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          first.current?.focus();
        }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {shown.map((name, index) => (
          <Button
            key={name}
            ref={index === 0 ? first : undefined}
            size="sm"
            variant="ghost"
          >
            {name}
          </Button>
        ))}
      </View>
    </View>
  );
}
