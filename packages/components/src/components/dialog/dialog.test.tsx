import { View } from '@soundor/react';
import {
  act,
  render,
  screen,
  testView,
  userEvent,
} from '@soundor/testing-library/react';
import {
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { focusedNode, overlayRoot, root, type UiNode } from 'soundor:ui';
import { afterEach, expect, onTestFinished, test, vi } from 'vitest';

import {
  AlertDialog,
  Button,
  ContextMenu,
  Dialog,
  DropdownMenu,
  Menu,
  Popover,
  Select,
  SelectableList,
  TextField,
  Tooltip,
  type SelectableListHandle,
} from '../../index';
import { defaultTheme } from '../../theme';

type TestNode = ReturnType<typeof screen.getByRole>;

/** Where the overlay entry that holds `node` is in the overlay's stack. */
function stackOf(node: TestNode) {
  let entry = node;
  while (entry.parent?.parent) entry = entry.parent;
  return entry.parent ? entry.parent.children.indexOf(entry) : -1;
}

/** The Modal's backdrop: the first node of the dialog's overlay entry. */
function backdropOf(dialog: TestNode) {
  const backdrop = dialog.firstChild;
  if (!backdrop) throw new Error('The dialog has no backdrop');
  return backdrop;
}

const dialog = (name?: string) =>
  screen.getByRole('dialog', name === undefined ? {} : { name });
const button = (name: string) => screen.getByRole('button', { name });

/** "Save as new preset", opened by its trigger, as D1. */
function SaveAs({
  onOpenChange,
  onSave = () => {},
  dismissOnOutside,
  initialFocus,
  children,
}: {
  onOpenChange?: (open: boolean) => void;
  onSave?: () => void;
  dismissOnOutside?: boolean;
  initialFocus?: 'save';
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const save = useRef<UiNode | null>(null);
  return (
    <>
      <Button>Before</Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next);
          setOpen(next);
        }}
      >
        <Dialog.Trigger>
          <Button>Save as…</Button>
        </Dialog.Trigger>
        <Dialog.Content
          dismissOnOutside={dismissOnOutside}
          initialFocus={initialFocus === 'save' ? save : undefined}
        >
          <Dialog.Title>Save as new preset</Dialog.Title>
          <Dialog.Description>
            The current settings are saved to User.
          </Dialog.Description>
          <Dialog.Close />
          <TextField
            label="Name"
            defaultValue="Vocal Air 2"
            onSubmit={onSave}
          />
          {children}
          <Dialog.Actions>
            <Dialog.Cancel />
            <Button ref={save} variant="accent" onPress={onSave}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog>
    </>
  );
}

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(button('Save as…'));
  return dialog('Save as new preset');
}

test('a Dialog is named by its title, perceived alone, and its description is text', async () => {
  const user = userEvent.setup();
  await render(<SaveAs />);
  const shown = await open(user);
  expect(shown.accessibility.role).toBe('dialog');
  expect(shown.accessibility.modal).toBe(true);
  expect(screen.getByRole('header', { name: 'Save as new preset' })).toBe(
    screen.getByText('Save as new preset'),
  );
  // Perceived: found without `hidden`.
  expect(
    screen.getByText('The current settings are saved to User.'),
  ).toBeDefined();
  // Nothing under the modal is perceived.
  expect(screen.queryByRole('button', { name: 'Before' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Save as…' })).toBeNull();
  expect(
    screen.getAllByRole('button').map((b) => b.accessibility.label),
  ).toEqual(['Close', 'Cancel', 'Save']);
});

test.each([
  [
    'Cancel',
    (user: ReturnType<typeof userEvent.setup>) => user.click(button('Cancel')),
  ],
  [
    'Close',
    (user: ReturnType<typeof userEvent.setup>) => user.click(button('Close')),
  ],
  [
    'Escape',
    (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}'),
  ],
  [
    'a press on the backdrop',
    (user: ReturnType<typeof userEvent.setup>) =>
      user.click(backdropOf(dialog())),
  ],
  [
    'a secondary press on the backdrop',
    (user: ReturnType<typeof userEvent.setup>) =>
      user.pointer({ target: backdropOf(dialog()), keys: '[MouseRight]' }),
  ],
] as const)(
  'a Dialog opened by its trigger closes with %s, and focus goes back to the trigger',
  async (_name, close) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn<(open: boolean) => void>();
    await render(<SaveAs onOpenChange={onOpenChange} />);
    await open(user);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await close(user);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button('Save as…').focused).toBe(true);
  },
);

test('with dismissOnOutside false, a press on the backdrop leaves it open, and Escape still closes it', async () => {
  const user = userEvent.setup();
  await render(<SaveAs dismissOnOutside={false} />);
  const shown = await open(user);
  await user.click(backdropOf(shown));
  await user.pointer({ target: backdropOf(shown), keys: '[MouseRight]' });
  expect(dialog('Save as new preset')).toBe(shown);
  expect(screen.getByRole('textinput', { name: 'Name' }).focused).toBe(true);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a secondary press on the backdrop opens no menu there', async () => {
  const user = userEvent.setup();
  const reached: boolean[] = [];
  const listener = (event: Event) => reached.push(event.defaultPrevented);
  overlayRoot.addEventListener('contextmenu', listener);
  try {
    await render(<SaveAs dismissOnOutside={false} />);
    const shown = await open(user);
    await user.pointer({ target: backdropOf(shown), keys: '[MouseRight]' });
    // Taken: the platform's own menu stays away.
    expect(reached).toEqual([true]);
  } finally {
    overlayRoot.removeEventListener('contextmenu', listener);
  }
});

test('a press that starts in the dialog and ends on the backdrop does not close it', async () => {
  const user = userEvent.setup();
  await render(<SaveAs />);
  const shown = await open(user);
  const field = screen.getByRole('textinput', { name: 'Name' });
  await user.pointer([
    { target: field, keys: '[MouseLeft>]' },
    { target: backdropOf(shown) },
    { keys: '[/MouseLeft]' },
  ]);
  expect(dialog('Save as new preset')).toBe(shown);
});

test('focus starts on the first control of the body, never on Close, and stays in the dialog', async () => {
  const user = userEvent.setup();
  await render(<SaveAs />);
  await open(user);
  const name = screen.getByRole('textinput', { name: 'Name' });
  expect(name.focused).toBe(true);
  await user.tab();
  expect(button('Cancel').focused).toBe(true);
  await user.tab();
  expect(button('Save').focused).toBe(true);
  await user.tab();
  expect(button('Close').focused).toBe(true);
  await user.tab();
  expect(name.focused).toBe(true);
  await user.tab({ shift: true });
  expect(button('Close').focused).toBe(true);
  await user.tab({ shift: true });
  expect(button('Save').focused).toBe(true);
});

test('initialFocus is focused as the dialog opens, without focus passing through another control first', async () => {
  const user = userEvent.setup();
  const focused: string[] = [];
  const record = (event: Event) =>
    focused.push(String((event.target as UiNode).accessibility.label));
  function Probe() {
    const [shown, setShown] = useState(false);
    const save = useRef<UiNode | null>(null);
    return (
      <>
        <Button onPress={() => setShown(true)}>Open</Button>
        <Dialog open={shown} onOpenChange={setShown}>
          <Dialog.Content initialFocus={save}>
            <Dialog.Title>Save</Dialog.Title>
            <TextField label="Name" />
            <Dialog.Actions>
              <Button ref={save}>Save</Button>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog>
      </>
    );
  }
  await render(<Probe />);
  await user.click(button('Open'));
  for (const tree of [root, overlayRoot])
    tree.addEventListener('focus', record, true);
  try {
    await user.keyboard('{Escape}');
    await user.click(button('Open'));
  } finally {
    for (const tree of [root, overlayRoot])
      tree.removeEventListener('focus', record, true);
  }
  expect(button('Save').focused).toBe(true);
  // Back to Open on close, then straight to Save: never the Name field,
  // which the Modal would focus first by itself.
  expect(focused).toEqual(['Open', 'Save']);
});

test('Enter in the body runs no action: the field submits through its own onSubmit', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn<() => void>();
  function Plain() {
    const [shown, setShown] = useState(true);
    return (
      <Dialog open={shown} onOpenChange={setShown}>
        <Dialog.Content>
          <Dialog.Title>Rename</Dialog.Title>
          <TextField label="Name" />
          <Dialog.Actions>
            <Dialog.Cancel />
            <Button onPress={onSave}>Save</Button>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog>
    );
  }
  await render(<Plain />);
  expect(screen.getByRole('textinput', { name: 'Name' }).focused).toBe(true);
  await user.keyboard('x{Enter}');
  expect(onSave).not.toHaveBeenCalled();
  expect(dialog('Rename')).toBeDefined();
});

test('the field submits with Enter when the app gives it onSubmit', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn<() => void>();
  await render(<SaveAs onSave={onSave} />);
  await open(user);
  await user.keyboard('{Enter}');
  expect(onSave).toHaveBeenCalledTimes(1);
});

test.each([
  [
    'a DropdownMenu',
    <DropdownMenu key="menu">
      <DropdownMenu.Trigger>
        <Button>Options</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <Menu.Item>Copy</Menu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>,
    'button',
    'Options',
  ],
  [
    'a Select',
    <Select
      key="select"
      label="Folder"
      options={[
        { value: 'user', label: 'User' },
        { value: 'factory', label: 'Factory' },
      ]}
    />,
    'combobox',
    'Folder',
  ],
] as const)(
  'Escape in %s inside a dialog closes only it',
  async (_name, control, openerRole, opener) => {
    const user = userEvent.setup();
    await render(<SaveAs>{control}</SaveAs>);
    await open(user);
    await user.click(screen.getByRole(openerRole, { name: opener }));
    expect(screen.getByRole('menu')).toBeDefined();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole(openerRole, { name: opener }).focused).toBe(true);
    expect(dialog('Save as new preset')).toBeDefined();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  },
);

test('Escape in a submenu inside a dialog closes the submenu only', async () => {
  const user = userEvent.setup();
  await render(
    <SaveAs>
      <DropdownMenu>
        <DropdownMenu.Trigger>
          <Button>Options</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <Menu.Sub>
            <Menu.SubTrigger>Move to</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item>Factory</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </DropdownMenu.Content>
      </DropdownMenu>
    </SaveAs>,
  );
  await open(user);
  await user.click(button('Options'));
  await user.keyboard('{ArrowDown}{ArrowRight}');
  expect(screen.getByRole('menuitem', { name: 'Factory' }).focused).toBe(true);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menuitem', { name: 'Factory' })).toBeNull();
  expect(screen.getByRole('menuitem', { name: 'Move to' }).focused).toBe(true);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(dialog('Save as new preset')).toBeDefined();
});

/** A Dialog with a button that opens another dialog over it, as A2. */
function Stacked({ alert }: { alert: boolean }) {
  const [browsing, setBrowsing] = useState(true);
  const [asking, setAsking] = useState(false);
  const onOverwrite = vi.fn<() => void>();
  return (
    <Dialog open={browsing} onOpenChange={setBrowsing}>
      <Dialog.Content size="lg">
        <Dialog.Title>Presets</Dialog.Title>
        <Button>Drum Bus Glue</Button>
        <Dialog.Actions>
          <Dialog.Cancel />
          <Button onPress={() => setAsking(true)}>Save over…</Button>
        </Dialog.Actions>
        {alert ? (
          <AlertDialog open={asking} onOpenChange={setAsking}>
            <AlertDialog.Content>
              <AlertDialog.Title>Save over “Drum Bus Glue”?</AlertDialog.Title>
              <AlertDialog.Actions>
                <AlertDialog.Cancel />
                <AlertDialog.Action variant="danger" onPress={onOverwrite}>
                  Overwrite
                </AlertDialog.Action>
              </AlertDialog.Actions>
            </AlertDialog.Content>
          </AlertDialog>
        ) : (
          <Dialog open={asking} onOpenChange={setAsking}>
            <Dialog.Content>
              <Dialog.Title>Details</Dialog.Title>
              <TextField label="Notes" />
            </Dialog.Content>
          </Dialog>
        )}
      </Dialog.Content>
    </Dialog>
  );
}

test.each([
  ['an AlertDialog', true, 'Save over “Drum Bus Glue”?', 'Cancel'],
  ['a Dialog', false, 'Details', 'Notes'],
] as const)(
  '%s over a Dialog is the only one perceived, Escape closes the top one, and focus goes back to what opened it',
  async (_name, alert, title, first) => {
    const user = userEvent.setup();
    await render(<Stacked alert={alert} />);
    await user.click(button('Save over…'));
    const top = dialog(title);
    expect(screen.getAllByRole('dialog')).toEqual([top]);
    expect(screen.queryByRole('button', { name: 'Drum Bus Glue' })).toBeNull();
    expect(
      alert
        ? button(first).focused
        : screen.getByRole('textinput', { name: first }).focused,
    ).toBe(true);
    // Dimmed again, more lightly.
    expect(backdropOf(top).style.backgroundColor).toBe(
      defaultTheme.color.backdropStacked,
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: title })).toBeNull();
    const presets = dialog('Presets');
    expect(backdropOf(presets).style.backgroundColor).toBe(
      defaultTheme.color.backdrop,
    );
    expect(button('Save over…').focused).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  },
);

/** An AlertDialog, as A1, with the buttons given. */
function Confirm({
  onCancel,
  onDelete,
  onOpenChange,
  only,
}: {
  onCancel?: () => void;
  onDelete?: () => void;
  onOpenChange?: (open: boolean) => void;
  only?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <AlertDialog
      open={shown}
      onOpenChange={(next) => {
        onOpenChange?.(next);
        setShown(next);
      }}
    >
      <AlertDialog.Trigger>
        <Button>Delete…</Button>
      </AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete “Vocal Air”?</AlertDialog.Title>
        <AlertDialog.Description>
          It is removed from User. This can’t be undone.
        </AlertDialog.Description>
        <AlertDialog.Actions>
          {only ? (
            <AlertDialog.Action>OK</AlertDialog.Action>
          ) : (
            <>
              <AlertDialog.Cancel onPress={onCancel} />
              <AlertDialog.Action variant="danger" onPress={onDelete}>
                Delete
              </AlertDialog.Action>
            </>
          )}
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog>
  );
}

test('an AlertDialog focuses Cancel, and never closes on a press on the backdrop', async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn<(open: boolean) => void>();
  await render(<Confirm onOpenChange={onOpenChange} />);
  await user.click(button('Delete…'));
  const shown = dialog('Delete “Vocal Air”?');
  expect(button('Cancel').focused).toBe(true);
  await user.click(backdropOf(shown));
  await user.pointer({ target: backdropOf(shown), keys: '[MouseRight]' });
  expect(dialog('Delete “Vocal Air”?')).toBe(shown);
  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(button('Cancel').focused).toBe(true);
});

test("an AlertDialog's Escape is its Cancel", async () => {
  const user = userEvent.setup();
  const onCancel = vi.fn<() => void>();
  const onDelete = vi.fn<() => void>();
  const onOpenChange = vi.fn<(open: boolean) => void>();
  await render(
    <Confirm
      onCancel={onCancel}
      onDelete={onDelete}
      onOpenChange={onOpenChange}
    />,
  );
  await user.click(button('Delete…'));
  await user.keyboard('{Escape}');
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onDelete).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(button('Delete…').focused).toBe(true);
});

test('an AlertDialog with one button focuses it, and the action closes it before it runs', async () => {
  const user = userEvent.setup();
  await render(<Confirm only />);
  await user.click(button('Delete…'));
  expect(button('OK').focused).toBe(true);
  await user.keyboard('{Enter}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(button('Delete…').focused).toBe(true);
});

test('an AlertDialog action closes it, and focus is back where it was when the action runs', async () => {
  const user = userEvent.setup();
  const order: string[] = [];
  await render(
    <Confirm
      onDelete={() =>
        order.push(
          `delete, ${screen.queryByRole('dialog') ? 'open' : 'closed'}, ${focusedNode()?.accessibility.label}`,
        )
      }
      onOpenChange={(next) => order.push(next ? 'open' : 'close')}
    />,
  );
  await user.click(button('Delete…'));
  await user.click(button('Delete'));
  expect(order).toEqual(['open', 'close', 'delete, closed, Delete…']);
});

/**
 * Presets whose rows' menu opens a Rename dialog and a Delete confirmation,
 * as a preset browser's does.
 */
function Browser() {
  const [items, setItems] = useState([
    { id: 'hall', label: 'Hall' },
    { id: 'plate', label: 'Plate' },
    { id: 'room', label: 'Room' },
  ]);
  const [ids, select] = useState<readonly string[]>([]);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const name = items.find((item) => item.id === deleting)?.label;
  return (
    <>
      <SelectableList
        accessibilityLabel="Presets"
        items={items}
        selectedIds={ids}
        onSelectionChange={select}
        itemMenu={(item) => (
          <>
            <Menu.Item onPress={() => setRenaming(item.id)}>Rename…</Menu.Item>
            <Menu.Item onPress={() => setDeleting(item.id)}>Delete…</Menu.Item>
          </>
        )}
      />
      <Dialog
        open={renaming !== null}
        onOpenChange={(next) => !next && setRenaming(null)}
      >
        <Dialog.Content>
          <Dialog.Title>Rename preset</Dialog.Title>
          <TextField label="Name" />
          <Dialog.Actions>
            <Dialog.Cancel />
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog>
      <AlertDialog
        open={deleting !== null}
        onOpenChange={(next) => !next && setDeleting(null)}
      >
        <AlertDialog.Content>
          <AlertDialog.Title>{`Delete “${name}”?`}</AlertDialog.Title>
          <AlertDialog.Actions>
            <AlertDialog.Cancel />
            <AlertDialog.Action
              variant="danger"
              onPress={() =>
                setItems((current) =>
                  current.filter((item) => item.id !== deleting),
                )
              }
            >
              Delete
            </AlertDialog.Action>
          </AlertDialog.Actions>
        </AlertDialog.Content>
      </AlertDialog>
    </>
  );
}

const option = (name: string) => screen.getByRole('option', { name });

test('a dialog opened from a row’s menu gives focus back to the row', async () => {
  const user = userEvent.setup();
  await render(<Browser />);
  await user.click(option('Plate'));
  await user.keyboard('{Shift>}{F10}{/Shift}');
  await user.click(screen.getByRole('menuitem', { name: 'Rename…' }));
  expect(screen.queryByRole('menu')).toBeNull();
  expect(screen.getByRole('textinput', { name: 'Name' }).focused).toBe(true);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(option('Plate').focused).toBe(true);
});

test('a dialog opened from a row’s menu by the pointer gives focus back to the row', async () => {
  const user = userEvent.setup();
  await render(<Browser />);
  await user.pointer({ target: option('Room'), keys: '[MouseRight]' });
  await user.click(screen.getByRole('menuitem', { name: 'Rename…' }));
  await user.click(button('Cancel'));
  expect(option('Room').focused).toBe(true);
});

test('deleting, from its confirmation, the row whose menu opened it focuses the next row', async () => {
  const user = userEvent.setup();
  await render(<Browser />);
  await user.click(option('Plate'));
  await user.keyboard('{Shift>}{F10}{/Shift}');
  await user.click(screen.getByRole('menuitem', { name: 'Delete…' }));
  expect(dialog('Delete “Plate”?')).toBeDefined();
  expect(button('Cancel').focused).toBe(true);
  await user.click(button('Delete'));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('option', { name: 'Plate' })).toBeNull();
  expect(option('Room').focused).toBe(true);
});

test('cancelling the confirmation gives focus back to the row', async () => {
  const user = userEvent.setup();
  await render(<Browser />);
  await user.click(option('Hall'));
  await user.keyboard('{Shift>}{F10}{/Shift}');
  await user.click(screen.getByRole('menuitem', { name: 'Delete…' }));
  await user.keyboard('{Escape}');
  expect(option('Hall').focused).toBe(true);
});

test('the theme and styles reach the surface, backdrop and parts', async () => {
  const user = userEvent.setup();
  function Styled() {
    const [shown, setShown] = useState(false);
    return (
      <Dialog open={shown} onOpenChange={setShown}>
        <Dialog.Trigger>
          <Button>Open</Button>
        </Dialog.Trigger>
        <Dialog.Content
          style={{ borderColor: '#ff0000' }}
          styles={{
            backdrop: { backgroundColor: '#00000080' },
            title: { color: '#00ff00' },
            close: ({ hovered }) => hovered && { borderColor: '#0000ff' },
          }}
        >
          <Dialog.Title>Styled</Dialog.Title>
          <Dialog.Close />
        </Dialog.Content>
      </Dialog>
    );
  }
  await render(<Styled />);
  await user.click(button('Open'));
  const shown = dialog('Styled');
  expect(backdropOf(shown).style.backgroundColor).toBe('#00000080');
  const title = screen.getByText('Styled');
  expect(title.style.color).toBe('#00ff00');
  let surface: TestNode | null = title;
  while (surface && surface.style.borderRadius !== defaultTheme.radius.radiusXl)
    surface = surface.parent;
  expect(surface?.style.borderColor).toBe('#ff0000');
  const close = button('Close');
  expect(close.style.borderColor).not.toBe('#0000ff');
  await user.pointer({ target: close });
  expect(close.style.borderColor).toBe('#0000ff');
});

test('the title must be text, a dialog needs one, and parts belong inside', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await expect(
      render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Title>
              {/* @ts-expect-error A title is text. */}
              <View />
            </Dialog.Title>
          </Dialog.Content>
        </Dialog>,
      ),
    ).rejects.toThrow('Dialog.Title takes text only');
    await expect(
      render(
        <Dialog open>
          <Dialog.Content>
            <Button>Alone</Button>
          </Dialog.Content>
        </Dialog>,
      ),
    ).rejects.toThrow('A Dialog.Content needs a Dialog.Title');
    await expect(
      render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Title>One</Dialog.Title>
            <Dialog.Title>Two</Dialog.Title>
          </Dialog.Content>
        </Dialog>,
      ),
    ).rejects.toThrow('A Dialog.Content has one Dialog.Title');
    await expect(render(<Dialog.Cancel />)).rejects.toThrow(
      'Dialog.Cancel belongs inside a Dialog.Content.',
    );
    await expect(
      render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Title>Mixed</Dialog.Title>
            <AlertDialog.Action>OK</AlertDialog.Action>
          </Dialog.Content>
        </Dialog>,
      ),
    ).rejects.toThrow(
      'AlertDialog.Action belongs inside an AlertDialog.Content.',
    );
  } finally {
    vi.restoreAllMocks();
  }
});

test('a title of several pieces of text names the dialog with all of them', async () => {
  const name = 'Vocal Air';
  await render(
    <AlertDialog open>
      <AlertDialog.Content>
        <AlertDialog.Title>
          Delete “{name}”? ({2})
        </AlertDialog.Title>
        <AlertDialog.Actions>
          <AlertDialog.Cancel />
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog>,
  );
  expect(dialog('Delete “Vocal Air”? (2)')).toBeDefined();
});

/** The surface: the title's nearest ancestor with the dialog's corner. */
function surfaceOf(title: string) {
  let node: TestNode | null = screen.getByText(title);
  while (node && node.style.borderRadius !== defaultTheme.radius.radiusXl)
    node = node.parent;
  if (!node) throw new Error(`No surface around ${title}`);
  return node;
}

afterEach(() => testView.resize({ width: 800, height: 600, safeArea: null }));

function Sized(props: {
  size?: 'sm' | 'md' | 'lg';
  width?: number;
  height?: number;
}) {
  return (
    <Dialog open>
      <Dialog.Content {...props}>
        <Dialog.Title>Sized</Dialog.Title>
      </Dialog.Content>
    </Dialog>
  );
}

test.each([
  ['sm', 352, undefined],
  ['md', 390, undefined],
  ['lg', 920, 592],
] as const)(
  'a %s dialog is %i wide, its height the content’s or its own',
  async (size, width, height) => {
    testView.resize({ width: 1400, height: 900 });
    await render(<Sized size={size} />);
    const surface = surfaceOf('Sized');
    expect(surface.style.width).toBe(width);
    expect(surface.style.height).toBe(height);
    expect(surface.style.maxHeight).toBe(
      900 - 2 * defaultTheme.spacing.spaceXxl,
    );
  },
);

test('in the smallest editor, 900 × 540, an lg dialog is held to the editor less its margin', async () => {
  testView.resize({ width: 900, height: 540 });
  await render(<Sized size="lg" />);
  const surface = surfaceOf('Sized');
  expect(surface.style.width).toBe(852);
  expect(surface.style.height).toBe(492);
  // Centred in the editor.
  const layer = surface.parent!;
  expect(layer.style).toMatchObject({
    left: 0,
    top: 0,
    width: 900,
    height: 540,
    alignItems: 'center',
    justifyContent: 'center',
  });
});

test('width and height take the place of the preset, held to the editor as it is', async () => {
  testView.resize({ width: 900, height: 540 });
  const { rerender } = await render(
    <Sized size="md" width={500} height={300} />,
  );
  expect(surfaceOf('Sized').style).toMatchObject({ width: 500, height: 300 });
  await rerender(<Sized size="md" width={2000} height={2000} />);
  expect(surfaceOf('Sized').style).toMatchObject({ width: 852, height: 492 });
});

test('an editor that covers its window keeps the dialog in its safe area', async () => {
  testView.resize({
    width: 1200,
    height: 700,
    safeArea: { x: 100, y: 50, width: 1000, height: 600 },
  });
  await render(<Sized size="lg" />);
  const surface = surfaceOf('Sized');
  expect(surface.style).toMatchObject({ width: 920, height: 552 });
  expect(surface.parent!.style).toMatchObject({
    left: 100,
    top: 50,
    width: 1000,
    height: 600,
  });
});

test('a Popover opened in a dialog stacks above it and works, and a press on the backdrop closes the Popover only', async () => {
  const user = userEvent.setup();
  await render(
    <SaveAs>
      <Popover>
        <Popover.Trigger>
          <Button>Tags</Button>
        </Popover.Trigger>
        <Popover.Content accessibilityLabel="Tags">
          <TextField label="Tag" />
        </Popover.Content>
      </Popover>
    </SaveAs>,
  );
  const shown = await open(user);
  await user.click(button('Tags'));
  const popover = dialog('Tags');
  // Above the dialog, and perceived with it.
  expect(stackOf(popover)).toBeGreaterThan(stackOf(shown));
  expect(screen.getByRole('textinput', { name: 'Tag' }).focused).toBe(true);
  await user.keyboard('rock');
  expect(screen.getByRole('textinput', { name: 'Tag' }).text).toBe('rock');
  // The dialog's backdrop is outside the Popover: it closes, and the
  // dialog, the next layer, stays.
  await user.click(backdropOf(shown));
  expect(screen.queryByRole('dialog', { name: 'Tags' })).toBeNull();
  expect(dialog('Save as new preset')).toBe(shown);
  // With nothing above it, the next press closes the dialog.
  await user.click(backdropOf(shown));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a secondary press on the backdrop with a Popover open closes the Popover only', async () => {
  const user = userEvent.setup();
  await render(
    <SaveAs>
      <Popover>
        <Popover.Trigger>
          <Button>Tags</Button>
        </Popover.Trigger>
        <Popover.Content accessibilityLabel="Tags">
          <TextField label="Tag" />
        </Popover.Content>
      </Popover>
    </SaveAs>,
  );
  const shown = await open(user);
  await user.click(button('Tags'));
  await user.pointer({ target: backdropOf(shown), keys: '[MouseRight]' });
  expect(screen.queryByRole('dialog', { name: 'Tags' })).toBeNull();
  expect(dialog('Save as new preset')).toBe(shown);
});

test('a Tooltip in a dialog shows above it, and does not keep a press on the backdrop from closing it', async () => {
  const user = userEvent.setup();
  await render(
    <SaveAs>
      <Tooltip content="Saved in User" open>
        <Button>Where?</Button>
      </Tooltip>
    </SaveAs>,
  );
  const shown = await open(user);
  const tip = screen.getByText('Saved in User', { hidden: true });
  expect(stackOf(tip)).toBeGreaterThan(stackOf(shown));
  await user.click(backdropOf(shown));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a ContextMenu in a dialog opens above it, and Escape closes the menu only', async () => {
  const user = userEvent.setup();
  const onCopy = vi.fn<() => void>();
  await render(
    <SaveAs>
      <ContextMenu>
        <ContextMenu.Trigger>
          <Button>Colour</Button>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <Menu.Item onPress={onCopy}>Copy</Menu.Item>
        </ContextMenu.Content>
      </ContextMenu>
    </SaveAs>,
  );
  await open(user);
  await user.pointer({ target: button('Colour'), keys: '[MouseRight]' });
  expect(screen.getByRole('menu')).toBeDefined();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(dialog('Save as new preset')).toBeDefined();
  await user.pointer({ target: button('Colour'), keys: '[MouseRight]' });
  await user.click(screen.getByRole('menuitem', { name: 'Copy' }));
  expect(onCopy).toHaveBeenCalledTimes(1);
  expect(button('Colour').focused).toBe(true);
  expect(dialog('Save as new preset')).toBeDefined();
});

/** The body of the dialog around `content`, and the area it is laid out in. */
function bodyOf(content: TestNode) {
  const body = content.parent;
  const area = body?.parent;
  if (!body || !area) throw new Error('The content is not in a dialog body');
  return { body, area };
}

test('a body that fills has no padding, gap or scrolling, and its hairlines show for short content', async () => {
  await render(
    <Dialog open>
      <Dialog.Content size="lg" body="fill">
        <Dialog.Title>Presets</Dialog.Title>
        <Button>Hall</Button>
      </Dialog.Content>
    </Dialog>,
  );
  const { body, area } = bodyOf(button('Hall'));
  expect(area.style.overflow).toBe('hidden');
  expect(area.style.overflowY).toBeUndefined();
  expect(area.style).toMatchObject({
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
    borderTopWidth: defaultTheme.size.borderHairline,
    borderBottomWidth: defaultTheme.size.borderHairline,
    borderColor: defaultTheme.color.divider,
    marginTop: defaultTheme.spacing.spaceLg,
    marginBottom: defaultTheme.spacing.spaceLg,
  });
  // Nothing but what lets the content stretch to the area's height.
  expect(body.style).toEqual({ flexGrow: 1, flexShrink: 1, minHeight: 0 });
  // The first focus still looks in the body first.
  expect(button('Hall').focused).toBe(true);
});

test('styles.body applies to a body that fills', async () => {
  await render(
    <Dialog open>
      <Dialog.Content
        body="fill"
        styles={{ body: { flexDirection: 'row', gap: 3 } }}
      >
        <Dialog.Title>Presets</Dialog.Title>
        <Button>Hall</Button>
      </Dialog.Content>
    </Dialog>,
  );
  expect(bodyOf(button('Hall')).body.style).toMatchObject({
    flexDirection: 'row',
    gap: 3,
    flexGrow: 1,
  });
});

test.each([undefined, 'scroll'] as const)(
  'a body of %s is padded and scrolls, with no hairlines for short content',
  async (layout) => {
    await render(
      <Dialog open>
        <Dialog.Content body={layout}>
          <Dialog.Title>Presets</Dialog.Title>
          <Button>Hall</Button>
        </Dialog.Content>
      </Dialog>,
    );
    const { spacing, size } = defaultTheme;
    const { body, area } = bodyOf(button('Hall'));
    expect(area.style).toEqual({
      flexShrink: 1,
      flexGrow: 0,
      minHeight: 0,
      overflowY: 'scroll',
      marginTop: spacing.spaceSm - spacing.spaceXs - size.borderHairline,
      marginBottom: spacing.spaceMd - spacing.spaceXs - size.borderHairline,
      borderTopWidth: size.borderHairline,
      borderBottomWidth: size.borderHairline,
      borderColor: 'transparent',
    });
    expect(body.style).toEqual({
      paddingHorizontal: spacing.spaceXl,
      paddingVertical: spacing.spaceXs,
      gap: spacing.spaceSm,
    });
  },
);

test.each([
  ['a device pixel of rounding', 1, false],
  ['a little more than rounding', 2, true],
  ['a content that is really too tall', 40, true],
])('%s: a body %f px over its area scrolls: %s', async (_, over, scrolls) => {
  const observers: { node: unknown; measure: () => void }[] = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly measure: () => void) {}
      observe(node: unknown) {
        observers.push({ node, measure: this.measure });
      }
      unobserve() {}
      disconnect() {}
    },
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  await render(
    <Dialog open>
      <Dialog.Content>
        <Dialog.Title>Presets</Dialog.Title>
        <Button>Hall</Button>
      </Dialog.Content>
    </Dialog>,
  );
  const { area } = bodyOf(button('Hall'));
  // The simulated runtime has no layout: what the dialog reads of it.
  Object.defineProperties(area, {
    clientHeight: { value: 92.75 },
    scrollHeight: { value: 92.75 + over },
  });
  await act(() => {
    for (const { node, measure } of observers) if (node === area) measure();
  });
  const { color, spacing, size } = defaultTheme;
  expect(area.style).toMatchObject(
    scrolls
      ? { borderColor: color.divider, marginTop: spacing.spaceLg }
      : {
          borderColor: 'transparent',
          marginTop: spacing.spaceSm - spacing.spaceXs - size.borderHairline,
        },
  );
});

/** Everything that gets focus while `run` does, by name. */
async function focusedDuring(run: () => Promise<unknown>) {
  const focused: string[] = [];
  const record = (event: Event) =>
    focused.push(String((event.target as UiNode).accessibility.label));
  for (const tree of [root, overlayRoot])
    tree.addEventListener('focus', record, true);
  try {
    await run();
  } finally {
    for (const tree of [root, overlayRoot])
      tree.removeEventListener('focus', record, true);
  }
  return focused;
}

test('initialFocus with an object whose focus() returns true focuses nothing else, and is called once', async () => {
  const focus = vi.fn<() => boolean>(() => true);
  const target = { current: { focus } };
  const content = (label: string) => (
    <Dialog open>
      <Dialog.Content initialFocus={target}>
        <Dialog.Title>Presets</Dialog.Title>
        <Button>{label}</Button>
        <Dialog.Actions>
          <Dialog.Cancel />
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  );
  const focused = await focusedDuring(async () => {
    const { rerender } = await render(content('Hall'));
    await rerender(content('Plate'));
  });
  expect(focus).toHaveBeenCalledTimes(1);
  expect(focused).toEqual([]);
});

test('initialFocus lets a component choose which of its parts gets focus, once', async () => {
  function Panes({ ref }: { ref: Ref<{ focus(): boolean }> }) {
    const second = useRef<UiNode | null>(null);
    useImperativeHandle(ref, () => ({
      focus() {
        second.current?.focus();
        return second.current !== null;
      },
    }));
    return (
      <>
        <Button>Folders</Button>
        <Button ref={second}>Presets</Button>
      </>
    );
  }
  function Probe() {
    const panes = useRef<{ focus(): boolean }>(null);
    return (
      <Dialog open>
        <Dialog.Content initialFocus={panes}>
          <Dialog.Title>Browser</Dialog.Title>
          <Panes ref={panes} />
        </Dialog.Content>
      </Dialog>
    );
  }
  expect(await focusedDuring(() => render(<Probe />))).toEqual(['Presets']);
});

test('initialFocus with an object whose focus() returns false falls back to the default order', async () => {
  const focus = vi.fn<() => boolean>(() => false);
  const target = { current: { focus } };
  const focused = await focusedDuring(() =>
    render(
      <Dialog open>
        <Dialog.Content initialFocus={target}>
          <Dialog.Title>Presets</Dialog.Title>
          <Dialog.Close />
          <Button>Hall</Button>
        </Dialog.Content>
      </Dialog>,
    ),
  );
  expect(focus).toHaveBeenCalledTimes(1);
  expect(focused).toEqual(['Hall']);
});

test('an AlertDialog whose initialFocus object returns false focuses Cancel', async () => {
  const target = { current: { focus: () => false } };
  await render(
    <AlertDialog open>
      <AlertDialog.Content initialFocus={target}>
        <AlertDialog.Title>Delete?</AlertDialog.Title>
        <AlertDialog.Actions>
          <AlertDialog.Action>Delete</AlertDialog.Action>
          <AlertDialog.Cancel />
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog>,
  );
  expect(button('Cancel').focused).toBe(true);
});

test('initialFocus with a node that takes no focus falls back to the default order', async () => {
  function Probe() {
    const plain = useRef<UiNode | null>(null);
    return (
      <Dialog open>
        <Dialog.Content initialFocus={plain}>
          <Dialog.Title>Presets</Dialog.Title>
          <View ref={plain} />
          <Button>Hall</Button>
        </Dialog.Content>
      </Dialog>
    );
  }
  await render(<Probe />);
  expect(button('Hall').focused).toBe(true);
});

test('initialFocus takes a SelectableList’s ref, and focuses its selected item', async () => {
  function Probe() {
    const list = useRef<SelectableListHandle<string>>(null);
    return (
      <Dialog open>
        <Dialog.Content body="fill" initialFocus={list}>
          <Dialog.Title>Presets</Dialog.Title>
          <TextField label="Search" />
          <SelectableList
            ref={list}
            accessibilityLabel="Presets"
            items={[
              { id: 'hall', label: 'Hall' },
              { id: 'plate', label: 'Plate' },
            ]}
            selectedIds={['plate']}
            onSelectionChange={() => {}}
          />
        </Dialog.Content>
      </Dialog>
    );
  }
  await render(<Probe />);
  expect(option('Plate').focused).toBe(true);
});
