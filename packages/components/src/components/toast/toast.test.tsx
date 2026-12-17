import { Modal, View } from '@soundor/react';
import { formatTree } from '@soundor/testing-library';
import {
  act,
  advanceTime,
  render,
  screen,
  testView,
  userEvent,
} from '@soundor/testing-library/react';
import {
  createRef,
  useEffect,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { overlayRoot, setReducedMotion } from 'soundor:ui';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  Button,
  ToastProvider,
  useToast,
  type ToastController,
  type ToastOptions,
  type ToastProviderProps,
} from '../../index';
import { ThemeProvider, defaultTheme } from '../../theme';

// The toast's timers are setTimeout's: advanceTime() moves them with
// Vitest's fake timers.
beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/**
 * advanceTime() moves fake timers in steps of a frame, and can end up to a
 * millisecond short: each deadline is checked this much either side.
 */
const margin = 20;

/** How long hiding takes: the theme's fade out. */
const exit = defaultTheme.motion.durationShort;

/** A button that shows a toast, as an editor's Save button does. */
function Show({
  message,
  label = `Show ${message}`,
  options,
}: {
  message: string;
  label?: string;
  options?: ToastOptions;
}) {
  const toast = useToast();
  return <Button onPress={() => toast.show(message, options)}>{label}</Button>;
}

/** Hands the toast to the test: a show() from code, not from a control. */
function Capture({
  toastRef,
}: {
  toastRef: RefObject<ToastController | null>;
}) {
  const toast = useToast();
  useEffect(() => {
    toastRef.current = toast;
  }, [toastRef, toast]);
  return null;
}

function Hide() {
  const toast = useToast();
  return <Button onPress={() => toast.hide()}>Hide</Button>;
}

/** The toast's text node, if one shows. */
function toastText(text: string) {
  return screen.queryByText(text, { hidden: true });
}

type Node = ReturnType<typeof screen.getByText>;

/** The overlay entry (a Portal's) that holds `node`: a child of the overlay. */
function entryNode(node: Node) {
  let entry = node;
  while (entry.parent?.parent) entry = entry.parent;
  return entry;
}

/** Where that entry stacks: later entries are drawn above earlier ones. */
function entryOf(node: Node) {
  const entry = entryNode(node);
  return entry.parent ? entry.parent.children.indexOf(entry) : -1;
}

async function renderToast(
  children: ReactNode,
  props: Omit<ToastProviderProps, 'children'> = {},
) {
  return render(<ToastProvider {...props}>{children}</ToastProvider>);
}

describe('Toast', () => {
  test('show() shows the message until its duration has passed', async () => {
    await renderToast(<Show message="Saved “Vocal Air”" label="Save" />);
    expect(toastText('Saved “Vocal Air”')).toBeNull();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(toastText('Saved “Vocal Air”')).not.toBeNull();
    await advanceTime(3000 - margin);
    expect(toastText('Saved “Vocal Air”')).not.toBeNull();
    await advanceTime(2 * margin + exit);
    expect(toastText('Saved “Vocal Air”')).toBeNull();
  });

  test('the provider’s duration, and a per-call one, set how long it shows', async () => {
    await renderToast(
      <>
        <Show message="Saved" />
        <Show message="Loaded" options={{ duration: 500 }} />
      </>,
      { duration: 1000 },
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await advanceTime(1000 - margin);
    expect(toastText('Saved')).not.toBeNull();
    await advanceTime(2 * margin + exit);
    expect(toastText('Saved')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Show Loaded' }));
    await advanceTime(500 - margin);
    expect(toastText('Loaded')).not.toBeNull();
    await advanceTime(2 * margin + exit);
    expect(toastText('Loaded')).toBeNull();
  });

  test('an Infinity duration keeps it until hide()', async () => {
    await renderToast(
      <>
        <Show message="Importing…" options={{ duration: Infinity }} />
        <Hide />
      </>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Importing…' }));
    await advanceTime(60_000);
    expect(toastText('Importing…')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    await advanceTime(exit + margin);
    expect(toastText('Importing…')).toBeNull();
  });

  test('show() while one shows replaces it and restarts the timer', async () => {
    await renderToast(
      <>
        <Show message="Saved" />
        <Show message="Deleted" />
      </>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await advanceTime(2000);
    await user.click(screen.getByRole('button', { name: 'Show Deleted' }));
    expect(toastText('Saved')).toBeNull();
    expect(toastText('Deleted')).not.toBeNull();
    // The first toast's timer would have hidden it here.
    await advanceTime(3000 - margin);
    expect(toastText('Deleted')).not.toBeNull();
    await advanceTime(2 * margin + exit);
    expect(toastText('Deleted')).toBeNull();
  });

  test('the same message shown again restarts the timer', async () => {
    await renderToast(<Show message="Saved" />);
    const user = userEvent.setup();
    const save = screen.getByRole('button', { name: 'Show Saved' });
    await user.click(save);
    await advanceTime(2000);
    await user.click(save);
    await advanceTime(2000);
    expect(toastText('Saved')).not.toBeNull();
    await advanceTime(1000 + exit + margin);
    expect(toastText('Saved')).toBeNull();
  });

  test('hide() fades it out and removes it, and its timer then does nothing', async () => {
    await renderToast(
      <>
        <Show message="Saved" />
        <Hide />
      </>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await advanceTime(1000);
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    await advanceTime(exit - margin);
    expect(toastText('Saved')).not.toBeNull();
    await advanceTime(2 * margin);
    expect(toastText('Saved')).toBeNull();
    expect(overlayRoot.children).toHaveLength(0);
    // Shown again: the timer hidden one's would have hidden it at 3000.
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await advanceTime(2500);
    expect(toastText('Saved')).not.toBeNull();
  });

  test('an empty message shows nothing and is not spoken', async () => {
    await renderToast(<Show message="" label="Empty" />);
    const before = testView.announcements().length;
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Empty' }));
    expect(overlayRoot.children).toHaveLength(0);
    expect(testView.announcements()).toHaveLength(before);
  });

  test('unmounting mid-timer clears the timer', async () => {
    const set = vi.spyOn(globalThis, 'setTimeout');
    const clear = vi.spyOn(globalThis, 'clearTimeout');
    const { unmount } = await renderToast(<Show message="Saved" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    const index = set.mock.calls.findIndex(([, delay]) => delay === 3000);
    expect(index).toBeGreaterThanOrEqual(0);
    const timer = set.mock.results[index]!.value as unknown;
    expect(clear).not.toHaveBeenCalledWith(timer);
    await unmount();
    expect(clear).toHaveBeenCalledWith(timer);
    await advanceTime(3000);
  });

  test('each show() is spoken once, politely, after it is shown; a repeat again', async () => {
    function Editor() {
      const [offset, setOffset] = useState(16);
      return (
        <ToastProvider offset={offset}>
          <Show message="Saved “Vocal Air”" label="Save" />
          <Show message="Imported 2 presets into User" label="Import" />
          <Button onPress={() => setOffset(offset + 8)}>Move</Button>
        </ToastProvider>
      );
    }
    await render(<Editor />);
    const before = testView.announcements().length;
    const spoken = () => testView.announcements().slice(before);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(spoken()).toEqual([
      { message: 'Saved “Vocal Air”', priority: 'polite' },
    ]);
    // A render of the provider is not a show().
    await user.click(screen.getByRole('button', { name: 'Move' }));
    expect(spoken()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Import' }));
    expect(spoken()).toEqual([
      { message: 'Saved “Vocal Air”', priority: 'polite' },
      { message: 'Saved “Vocal Air”', priority: 'polite' },
      { message: 'Imported 2 presets into User', priority: 'polite' },
    ]);
    // Hiding says nothing.
    await advanceTime(3000);
    expect(spoken()).toHaveLength(3);
  });

  test('the toast is not perceived and never takes focus', async () => {
    await renderToast(
      <>
        <Show message="Saved" />
        <Button>Next</Button>
      </>,
    );
    // What assistive technology perceives before anything shows.
    const perceived = formatTree();
    const user = userEvent.setup();
    const save = screen.getByRole('button', { name: 'Show Saved' });
    await user.click(save);
    expect(save.focused).toBe(true);
    // The toast is no element: the tree is the buttons' alone, as before.
    expect(toastText('Saved')).not.toBeNull();
    expect(formatTree()).toBe(perceived);
    const text = toastText('Saved')!;
    for (let node: Node | null = text; node?.parent; node = node.parent)
      expect(node.focusable).toBe(false);
    // Tab goes from one button to the other, never to the toast.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next' }).focused).toBe(true);
    await user.tab();
    expect(save.focused).toBe(true);
  });

  test('shown after a dialog opened, it is above the dialog and its backdrop', async () => {
    const toastRef = createRef<ToastController>();
    function Editor() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Capture toastRef={toastRef} />
          <Button onPress={() => setOpen(true)}>Open</Button>
          {open && (
            <Modal
              accessibilityLabel="Rename"
              backdropStyle={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
            >
              <View />
            </Modal>
          )}
        </>
      );
    }
    await renderToast(<Editor />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    // The dialog's entry holds its backdrop as well as its content.
    const dialog = entryOf(screen.getByRole('dialog', { name: 'Rename' }));
    // Shown from code (a finished import, a native event), not a control.
    await act(() => toastRef.current!.show('Saved'));
    expect(entryOf(toastText('Saved')!)).toBeGreaterThan(dialog);
    expect(entryOf(toastText('Saved')!)).toBe(overlayRoot.children.length - 1);
  });

  test('a toast shown before a dialog opens is covered by it; the next show() is above it again', async () => {
    function Editor() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Show message="Saved" />
          <Button onPress={() => setOpen(true)}>Open</Button>
          {open && (
            <Modal accessibilityLabel="Rename">
              <Show message="Renamed" />
            </Modal>
          )}
        </>
      );
    }
    await renderToast(<Editor />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename' });
    expect(entryOf(toastText('Saved')!)).toBeLessThan(entryOf(dialog));
    await user.click(screen.getByRole('button', { name: 'Show Renamed' }));
    expect(entryOf(toastText('Renamed')!)).toBeGreaterThan(entryOf(dialog));
  });

  test('shown from inside a dialog, it is drawn at the editor’s level, not in the dialog', async () => {
    await renderToast(
      <Modal accessibilityLabel="Import">
        <Show message="Imported 2 presets into User" label="Import" />
      </Modal>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Import' }));
    const dialog = screen.getByRole('dialog', { name: 'Import' });
    const text = toastText('Imported 2 presets into User')!;
    expect(dialog.contains(text)).toBe(false);
    expect(entryNode(dialog).contains(text)).toBe(false);
    expect(entryOf(text)).toBeGreaterThan(entryOf(dialog));
    // Focus stays in the dialog.
    expect(screen.getByRole('button', { name: 'Import' }).focused).toBe(true);
  });

  test('useToast() outside a ToastProvider throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Orphan() {
      useToast();
      return null;
    }
    await expect(render(<Orphan />)).rejects.toThrow(
      'useToast() needs a ToastProvider around the component that calls it.',
    );
  });
});

describe('Toast motion', () => {
  afterEach(() => {
    setReducedMotion(false);
  });

  /** The pill: the text's parent, which animates. */
  function pillOf(text: string) {
    return toastText(text)!.parent!;
  }

  test('it fades and slides in from its edge when nothing shows', async () => {
    await renderToast(<Show message="Saved" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    const [animation, ...others] = pillOf('Saved').animations;
    expect(others).toHaveLength(0);
    expect(animation!.keyframes).toEqual([
      { opacity: 0, transform: [{ translateY: 8 }] },
      { opacity: 1, transform: [{ translateY: 0 }] },
    ]);
    expect(animation!.options).toMatchObject({
      duration: exit,
      easing: 'ease-out',
    });
  });

  test('at the top edge, it slides in from above', async () => {
    await renderToast(<Show message="Saved" />, { side: 'top' });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    expect(pillOf('Saved').animations[0]!.keyframes).toEqual([
      { opacity: 0, transform: [{ translateY: -8 }] },
      { opacity: 1, transform: [{ translateY: 0 }] },
    ]);
  });

  test('a replacement swaps in at once; a show() while one fades out animates in', async () => {
    await renderToast(
      <>
        <Show message="Saved" />
        <Show message="Deleted" />
        <Show message="Loaded" />
        <Hide />
      </>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await advanceTime(exit + margin);
    await user.click(screen.getByRole('button', { name: 'Show Deleted' }));
    expect(toastText('Saved')).toBeNull();
    expect(pillOf('Deleted').animations).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    expect(pillOf('Deleted').animations).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Show Loaded' }));
    expect(toastText('Deleted')).toBeNull();
    expect(pillOf('Loaded').animations[0]!.keyframes).toEqual([
      { opacity: 0, transform: [{ translateY: 8 }] },
      { opacity: 1, transform: [{ translateY: 0 }] },
    ]);
  });

  test('it fades out after its duration, then is removed', async () => {
    await renderToast(<Show message="Saved" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await advanceTime(3000 + margin);
    const [fade] = pillOf('Saved').animations;
    expect(fade!.keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    expect(fade!.options).toMatchObject({ duration: exit, easing: 'ease-in' });
    await advanceTime(exit);
    expect(toastText('Saved')).toBeNull();
    expect(overlayRoot.children).toHaveLength(0);
  });

  test('the theme’s motion.durationShort of 0 turns it off', async () => {
    await render(
      <ThemeProvider theme={{ motion: { durationShort: 0 } }}>
        <ToastProvider>
          <Show message="Saved" />
          <Hide />
        </ToastProvider>
      </ThemeProvider>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    expect(pillOf('Saved').animations).toHaveLength(0);
    await advanceTime(3000 - margin);
    expect(toastText('Saved')).not.toBeNull();
    await advanceTime(2 * margin);
    expect(toastText('Saved')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    expect(toastText('Saved')).toBeNull();
  });

  test('with reduced motion, hiding removes it at once', async () => {
    setReducedMotion(true);
    await renderToast(
      <>
        <Show message="Saved" />
        <Hide />
      </>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show Saved' }));
    // The runtime ends its animations at once.
    expect(pillOf('Saved').animations).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    await advanceTime(0);
    expect(toastText('Saved')).toBeNull();
  });
});
