import { SelectableList } from '@soundor/components';
import { useState } from 'react';

const presets = [
  { id: 'init', label: 'Init' },
  { id: 'hall', label: 'Concert Hall', section: 'Factory' },
  { id: 'plate', label: 'Vocal Plate', section: 'Factory' },
  { id: 'room', label: 'Drum Room', section: 'Factory' },
  { id: 'mine', label: 'My Hall', section: 'User' },
  { id: 'snare', label: 'Snare Verb', section: 'User' },
];

export default function Demo() {
  const [ids, select] = useState<readonly string[]>(['plate']);
  return (
    <SelectableList
      accessibilityLabel="Presets"
      items={presets}
      selectedIds={ids}
      onSelectionChange={select}
      style={{ width: 180 }}
    />
  );
}
