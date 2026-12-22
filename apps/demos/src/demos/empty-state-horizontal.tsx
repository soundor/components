import { EmptyState } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { SlidersHorizontal } from '@soundor/icons/lucide';
import { View } from '@soundor/react';

/** An equalizer's inspector with no band selected, wide and narrow. */
export default function Demo() {
  const theme = useTheme();
  return (
    <>
      {(
        [
          ['Inspector', 560],
          ['Narrow inspector', 320],
        ] as const
      ).map(([name, width]) => (
        <View
          key={name}
          accessibilityLabel={name}
          style={{
            width,
            height: 64,
            paddingHorizontal: 16,
            borderRadius: theme.radius.radiusXl,
            backgroundColor: theme.color.surfaceElevated,
          }}
        >
          <EmptyState
            orientation="horizontal"
            icon={SlidersHorizontal}
            title="Select a band to edit it"
            description="Or double-click the graph to add one."
          />
        </View>
      ))}
    </>
  );
}
