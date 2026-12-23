import {
  Button,
  Dialog,
  DropdownMenu,
  Menu,
  Panel,
  Plot,
  SegmentedControl,
  Select,
  Slider,
  TextField,
  Toggle,
  ValueField,
} from '@soundor/components';
import { View } from '@soundor/react';
import { useState } from 'react';

// Names longer than their room, as a user's presets or a translation can be:
// each ends with "…", and keeps what is beside it whole.
export default function Demo() {
  const [mix, setMix] = useState(50);
  return (
    <View style={{ flexDirection: 'row', gap: 20 }}>
      <View style={{ width: 130, gap: 10 }}>
        <Button>Restore the factory settings</Button>
        <Toggle label="Oversampling while rendering" />
        <SegmentedControl
          label="Mode"
          fill
          options={[
            { value: 'a', label: 'Transparent' },
            { value: 'b', label: 'Aggressive' },
          ]}
        />
        <SegmentedControl
          label="Channels"
          options={[
            { value: 'lr', label: 'Left and right' },
            { value: 'ms', label: 'Mid and side' },
          ]}
        />
        <Slider
          label="Wet signal after the filter"
          value={mix}
          onChange={setMix}
          max={100}
          width={130}
        />
        <Select
          label="Convolution impulse response"
          width={130}
          defaultValue="hall"
          options={[
            { value: 'hall', label: 'Cathedral Shimmer Long Tail' },
            { value: 'room', label: 'Room' },
          ]}
        />
        <ValueField label="Resonance amount" width={72} defaultValue={0.5} />
        <TextField label="Name of the new user preset" width={130} />
        <DropdownMenu>
          <DropdownMenu.Trigger>
            <Button>Menu</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content styles={{ root: { maxWidth: 140 } }}>
            <Menu.Label>Imported from another computer</Menu.Label>
            <Menu.Item onPress={() => {}}>Plate Reverb With Predelay</Menu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
        <Dialog>
          <Dialog.Trigger>
            <Button>Dialog</Button>
          </Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Title>{`Replace ${'Cathedral Shimmer '.repeat(12)}`}</Dialog.Title>
            <Dialog.Actions>
              <Dialog.Cancel />
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog>
      </View>
      <View style={{ width: 260, gap: 16 }}>
        <Panel title="Multiband dynamics processor" trailing="48 kHz">
          <Button>Reset</Button>
        </Panel>
        <Plot
          width={260}
          height={160}
          title="Magnitude response of the filter"
          note="Pre-EQ"
        >
          <Plot.Line
            label="Left channel before processing"
            values={[0, 1, 0.5]}
          />
          <Plot.Line label="Right channel after" values={[1, 0, 0.5]} />
          <Plot.Legend />
        </Plot>
      </View>
    </View>
  );
}
