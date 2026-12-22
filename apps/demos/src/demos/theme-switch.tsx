import {
  Knob,
  LevelMeter,
  Panel,
  SegmentedControl,
  Toggle,
  type IconProps,
} from '@soundor/components';
import { ThemeProvider, type ThemeName } from '@soundor/components/theme';
import { View } from '@soundor/react';
import { Circle, Path, Svg } from '@soundor/react/svg';
import { useState } from 'react';

function Sun({ size, color }: IconProps) {
  return (
    <Svg accessible={false} width={size} height={size} viewBox={[0, 0, 16, 16]}>
      <Circle
        cx={8}
        cy={8}
        r={3}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
      />
      <Path
        d="M8 1V2.5M8 13.5V15M1 8H2.5M13.5 8H15M3 3L4.1 4.1M11.9 11.9L13 13M3 13L4.1 11.9M11.9 4.1L13 3"
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function Moon({ size, color }: IconProps) {
  return (
    <Svg accessible={false} width={size} height={size} viewBox={[0, 0, 16, 16]}>
      <Path
        d="M13.5 9.6A6 6 0 1 1 6.4 2.5A4.8 4.8 0 0 0 13.5 9.6Z"
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function Demo() {
  // Keep it as a preference of the user's, not a parameter or a preset.
  const [theme, setTheme] = useState<ThemeName>('dark');
  return (
    <ThemeProvider theme={theme}>
      <Panel
        title="Output"
        trailing={
          <SegmentedControl
            label="Theme"
            size="sm"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
            ]}
          />
        }
      >
        <View style={{ flexDirection: 'row', gap: 20, alignItems: 'center' }}>
          <Knob label="Drive" defaultValue={0.6} color="lavender" />
          <LevelMeter label="Out" value={-9} length={90} />
          <Toggle label="Limit" variant="switch" />
        </View>
      </Panel>
    </ThemeProvider>
  );
}
