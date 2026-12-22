import {
  AlertDialog,
  Button,
  Dialog,
  Menu,
  SelectableList,
  TextField,
} from '@soundor/components';
import { textStyle, useTheme } from '@soundor/components/theme';
import { Text, View } from '@soundor/react';
import { useState } from 'react';

const factory = [
  'Init',
  'Vocal Presence',
  'Kick Tighten',
  'Gentle Master',
  'Rumble Cleanup',
  'Air Lift',
  'Telephone',
  'De-Mud',
].map((label) => ({ id: `factory-${label}`, label, section: 'Factory' }));

const user = [
  'Acoustic Gtr — Room',
  'Drum Bus Glue',
  'Vocal Air',
  'Vocal Air 2',
  'Bass Pocket',
  'Snare Crack',
  'Overheads Wide',
  'Piano Soft',
].map((label) => ({ id: `user-${label}`, label, section: 'User' }));

type Preset = { id: string; label: string; section: string };

/** The width of an md dialog's body: a field across it. */
const fieldWidth = (theme: ReturnType<typeof useTheme>) =>
  390 - 2 * theme.spacing.spaceXl - 2 * theme.size.borderHairline;

/** A form in a Dialog: the name is checked as it is typed. */
function SaveAs({
  presets,
  onSave,
}: {
  presets: readonly Preset[];
  onSave: (name: string) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const taken = presets.some(
    (preset) =>
      preset.section === 'User' &&
      preset.label.toLowerCase() === name.trim().toLowerCase(),
  );
  const error = taken
    ? `A preset named “${name.trim()}” already exists in User.`
    : undefined;
  const valid = name.trim() !== '' && !taken;
  const save = () => {
    if (!valid) return;
    onSave(name.trim());
    setOpen(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setName('Vocal Air 2');
        setOpen(next);
      }}
    >
      <Dialog.Trigger>
        <Button>Save as…</Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>Save as new preset</Dialog.Title>
        <Dialog.Description>
          The current settings are saved to User.
        </Dialog.Description>
        <TextField
          label="Name"
          value={name}
          onChange={setName}
          onSubmit={save}
          selectOnFocus
          error={error}
          width={fieldWidth(theme)}
        />
        <Dialog.Actions>
          <Dialog.Cancel />
          <Button variant="accent" disabled={!valid} onPress={save}>
            Save
          </Button>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  );
}

/** A browser in a large Dialog, whose rows rename and delete, and save over. */
function Browser({
  presets,
  setPresets,
}: {
  presets: readonly Preset[];
  setPresets: (update: (presets: readonly Preset[]) => Preset[]) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([
    'user-Drum Bus Glue',
  ]);
  const [renaming, setRenaming] = useState<Preset | null>(null);
  const [newName, setNewName] = useState('');
  const [deleting, setDeleting] = useState<Preset | null>(null);
  const [overwriting, setOverwriting] = useState(false);
  const current = presets.find((preset) => preset.id === selected[0]);
  const rename = () => {
    if (!renaming || newName.trim() === '') return;
    const label = newName.trim();
    setPresets((all) =>
      all.map((preset) =>
        preset.id === renaming.id ? { ...preset, label } : preset,
      ),
    );
    setRenaming(null);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <Button>Presets…</Button>
      </Dialog.Trigger>
      <Dialog.Content size="lg">
        <Dialog.Title>Presets</Dialog.Title>
        <Dialog.Description>
          Choose a preset to load. Factory presets can’t be changed.
        </Dialog.Description>
        <Dialog.Close />
        <SelectableList
          accessibilityLabel="Presets"
          items={presets}
          selectedIds={selected}
          onSelectionChange={setSelected}
          initialFocusId={selected[0]}
          onItemActivate={() => setOpen(false)}
          itemMenu={(item) =>
            item.section === 'User' ? (
              <>
                <Menu.Item
                  onPress={() => {
                    setNewName(item.label);
                    setRenaming(item);
                  }}
                >
                  Rename…
                </Menu.Item>
                <Menu.Item onPress={() => setDeleting(item)}>Delete…</Menu.Item>
              </>
            ) : null
          }
        />
        <Dialog.Actions>
          <Text
            style={[textStyle(theme, 'caption'), { flex: 1 }]}
          >{`${presets.length} presets`}</Text>
          <Button
            disabled={current?.section !== 'User'}
            onPress={() => setOverwriting(true)}
          >
            Save over…
          </Button>
          <Dialog.Cancel />
          <Button variant="accent" onPress={() => setOpen(false)}>
            Load
          </Button>
        </Dialog.Actions>

        <Dialog
          open={renaming !== null}
          onOpenChange={(next) => !next && setRenaming(null)}
        >
          <Dialog.Content>
            <Dialog.Title>Rename preset</Dialog.Title>
            <TextField
              label="Name"
              value={newName}
              onChange={setNewName}
              onSubmit={rename}
              selectOnFocus
              width={fieldWidth(theme)}
            />
            <Dialog.Actions>
              <Dialog.Cancel />
              <Button
                variant="accent"
                disabled={newName.trim() === ''}
                onPress={rename}
              >
                Rename
              </Button>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog>

        <AlertDialog
          open={deleting !== null}
          onOpenChange={(next) => !next && setDeleting(null)}
        >
          <AlertDialog.Content>
            <AlertDialog.Title>{`Delete “${deleting?.label}”?`}</AlertDialog.Title>
            <AlertDialog.Description>
              It is removed from User. This can’t be undone.
            </AlertDialog.Description>
            <AlertDialog.Actions>
              <AlertDialog.Cancel />
              <AlertDialog.Action
                variant="danger"
                onPress={() =>
                  setPresets((all) =>
                    all.filter((preset) => preset.id !== deleting?.id),
                  )
                }
              >
                Delete
              </AlertDialog.Action>
            </AlertDialog.Actions>
          </AlertDialog.Content>
        </AlertDialog>

        <AlertDialog open={overwriting} onOpenChange={setOverwriting}>
          <AlertDialog.Content>
            <AlertDialog.Title>{`Save over “${current?.label}”?`}</AlertDialog.Title>
            <AlertDialog.Description>
              Its settings are replaced with the current ones.
            </AlertDialog.Description>
            <AlertDialog.Actions>
              <AlertDialog.Cancel />
              <AlertDialog.Action variant="danger">
                Overwrite
              </AlertDialog.Action>
            </AlertDialog.Actions>
          </AlertDialog.Content>
        </AlertDialog>
      </Dialog.Content>
    </Dialog>
  );
}

export default function Demo() {
  const theme = useTheme();
  const [presets, setPresets] = useState<readonly Preset[]>([
    ...factory,
    ...user,
  ]);
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.spaceMd }}>
      <SaveAs
        presets={presets}
        onSave={(label) =>
          setPresets((all) => [
            ...all,
            { id: `user-${label}`, label, section: 'User' },
          ])
        }
      />
      <Browser presets={presets} setPresets={setPresets} />
    </View>
  );
}
