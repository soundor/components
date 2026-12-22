import { Button, EmptyState } from '@soundor/components';
import { useTheme } from '@soundor/components/theme';
import { User } from '@soundor/icons/lucide';
import { View } from '@soundor/react';

export default function Demo() {
  const theme = useTheme();
  return (
    // The area a preset browser gives its list.
    <View
      accessibilityLabel="Presets"
      style={{
        width: 360,
        height: 220,
        padding: 16,
        borderRadius: theme.radius.radiusXl,
        backgroundColor: theme.color.surfaceElevated,
      }}
    >
      <EmptyState
        icon={User}
        title="No user presets yet"
        description="Save the current settings to start your own library, or import preset files."
      >
        <Button size="sm">Save current settings…</Button>
        <Button size="sm" variant="ghost">
          Import…
        </Button>
      </EmptyState>
    </View>
  );
}
