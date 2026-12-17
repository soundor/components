import { Button, Toggle, ToastProvider, useToast } from '@soundor/components';
import { textStyle, useTheme } from '@soundor/components/theme';
import { Modal, Portal, Text, View } from '@soundor/react';
import { useState } from 'react';

// Longer than two lines of the editor: the toast cuts it short.
const longName =
  'Vocal Air — Wide Stereo Shimmer with Long Pre-Delay, Tape Saturation, a Gentle High Shelf for Breathy Leads, Slow Modulation on the Tail, Ducking under the Dry Signal and a Low Cut at 180 Hz, Tuned for Close-Miked Female Vocals in Dense Pop Mixes, with the Send Levels Matched to the Chorus Bus and the Width Automated through the Bridge (v3, Final, Really Final)';

/** The editor's footer, along its bottom edge: the toast shows over it. */
function Footer() {
  const theme = useTheme();
  const [bypass, setBypass] = useState(false);
  return (
    <Portal>
      <View
        debugId="toast-footer"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'center',
          padding: theme.spacing.spaceMd,
          backgroundColor: theme.color.surface,
          borderTopWidth: theme.size.borderHairline,
          borderColor: theme.color.border,
        }}
      >
        {/* A Toggle aligns itself to the start: centred in its own row. */}
        <View style={{ alignItems: 'center' }}>
          <Toggle
            label="Bypass"
            variant="button"
            value={bypass}
            onChange={setBypass}
          />
        </View>
      </View>
    </Portal>
  );
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const toast = useToast();
  return (
    <Modal
      accessibilityLabel="Import presets"
      onRequestClose={onClose}
      backdropStyle={{ backgroundColor: theme.color.shadow }}
    >
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            gap: theme.spacing.spaceLg,
            padding: theme.spacing.spaceXl,
            backgroundColor: theme.color.surfaceElevated,
            borderRadius: theme.radius.radiusLg,
          }}
        >
          <Text style={textStyle(theme, 'title')}>Import presets</Text>
          <View style={{ flexDirection: 'row', gap: theme.spacing.spaceMd }}>
            <Button onPress={onClose}>Cancel</Button>
            <Button onPress={() => toast.show('Imported 2 presets into User')}>
              Import 2 presets
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Editor() {
  const theme = useTheme();
  const toast = useToast();
  const [importing, setImporting] = useState(false);
  return (
    <View style={{ alignItems: 'center', gap: theme.spacing.spaceMd }}>
      <Button onPress={() => toast.show('Saved “Vocal Air”')}>
        Save preset
      </Button>
      <Button onPress={() => toast.show(`Loaded “${longName}”`)}>
        Load long preset
      </Button>
      <Button onPress={() => setImporting(true)}>Import…</Button>
      {importing && <ImportDialog onClose={() => setImporting(false)} />}
      <Footer />
    </View>
  );
}

export default function Demo() {
  return (
    <ToastProvider>
      <Editor />
    </ToastProvider>
  );
}
