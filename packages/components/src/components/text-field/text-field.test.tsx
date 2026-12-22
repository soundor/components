import { View } from '@soundor/react';
import { Svg } from '@soundor/react/svg';
import {
  render,
  screen,
  testEditor,
  userEvent,
} from '@soundor/testing-library/react';
import { createRef, useRef, useState } from 'react';
import type { KeyboardEvent, UiNode } from 'soundor:ui';
import { expect, test, vi } from 'vitest';

import {
  Button,
  TextField,
  type IconProps,
  type IconRenderer,
  type TextFieldState,
} from '../../index';
import { defaultTheme } from '../../theme';

test('TextField edits its own text, reports each change and submits on Enter', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(text: string) => void>();
  const onSubmit = vi.fn<(text: string) => void>();
  await render(
    <TextField
      label="Name"
      defaultValue="Lead"
      onChange={onChange}
      onSubmit={onSubmit}
    />,
  );
  const input = screen.getByRole('textinput', { name: 'Name' });
  expect(input.value).toBe('Lead');
  await user.click(input);
  await user.keyboard(' 2');
  expect(onChange).toHaveBeenLastCalledWith('Lead 2');
  await user.keyboard('{Enter}');
  expect(onSubmit).toHaveBeenLastCalledWith('Lead 2');
});

test('TextField follows a controlled value', async () => {
  const user = userEvent.setup();
  function Fixture() {
    const [text, setText] = useState('');
    return (
      <TextField
        label="Preset"
        value={text}
        onChange={(next) => setText(next.toUpperCase())}
      />
    );
  }
  await render(<Fixture />);
  const input = screen.getByRole('textinput', { name: 'Preset' });
  await user.click(input);
  await user.keyboard('abc');
  expect(input.value).toBe('ABC');
});

test('TextField says why a value is wrong and cannot be edited while disabled', async () => {
  await render(
    <>
      <TextField label="Tag" defaultValue="x" error="Use letters only" />
      <TextField label="Locked" defaultValue="fixed" disabled />
    </>,
  );
  expect(screen.getByText('Use letters only')).toBeDefined();
  expect(
    screen.getByRole('textinput', { name: 'Tag' }).accessibility.hint,
  ).toBe('Use letters only');
  expect(screen.queryByRole('textinput', { name: 'Locked' })).toBeNull();
});

/** An icon drawn as an SVG, as one from @soundor/icons is. */
const Search = ({ size }: IconProps) => (
  <Svg width={size} height={size} viewBox={[0, 0, 12, 12]} />
);

test('a leading icon is not perceived and takes no tab stop', async () => {
  const user = userEvent.setup();
  await render(<TextField label="Search" leadingIcon={Search} />);
  const input = screen.getByRole('textinput', { name: 'Search' });
  const decoration = input.parent!.children[0]!;
  expect(decoration).not.toBe(input);
  expect(decoration.accessibility.role).toBeFalsy();
  expect(screen.queryByRole('image', { hidden: true })).toBeNull();
  // The field is the first tab stop, and the decoration none.
  await user.tab();
  expect(input.focused).toBe(true);
});

test('with clearable, Esc empties a field with text and keeps it; in an empty field it goes on', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(text: string) => void>();
  const outer = vi.fn<(key: string) => void>();
  await render(
    <View onKeyDown={(event: KeyboardEvent) => outer(event.key)}>
      <TextField
        label="Search"
        defaultValue="hall"
        clearable
        onChange={onChange}
      />
    </View>,
  );
  const input = screen.getByRole('textinput', { name: 'Search' });
  await user.click(input);
  await user.keyboard('{Escape}');
  expect(onChange).toHaveBeenLastCalledWith('');
  expect(input.value).toBe('');
  expect(outer).not.toHaveBeenCalledWith('Escape');
  await user.keyboard('{Escape}');
  expect(outer).toHaveBeenCalledWith('Escape');
  expect(onChange).toHaveBeenCalledOnce();
});

test('without clearable, Esc leaves the text and goes on', async () => {
  const user = userEvent.setup();
  const outer = vi.fn<(key: string) => void>();
  await render(
    <View onKeyDown={(event: KeyboardEvent) => outer(event.key)}>
      <TextField label="Search" defaultValue="hall" />
    </View>,
  );
  const input = screen.getByRole('textinput', { name: 'Search' });
  await user.click(input);
  await user.keyboard('{Escape}');
  expect(input.value).toBe('hall');
  expect(outer).toHaveBeenCalledWith('Escape');
});

test('onKeyDown gets the keys the field does not use: ArrowDown can move into a list', async () => {
  const user = userEvent.setup();
  function Fixture() {
    const first = useRef<UiNode>(null);
    return (
      <>
        <TextField
          label="Search"
          clearable
          defaultValue="ha"
          onKeyDown={(event) => {
            if (event.key !== 'ArrowDown') return;
            event.preventDefault();
            first.current?.focus();
          }}
        />
        <Button ref={first}>Hall</Button>
      </>
    );
  }
  await render(<Fixture />);
  const input = screen.getByRole('textinput', { name: 'Search' });
  await user.click(input);
  await user.keyboard('l');
  expect(input.focused).toBe(true);
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('button', { name: 'Hall' }).focused).toBe(true);
});

test.each([
  ['sm', 10],
  ['md', 12],
  ['lg', 14],
] as const)(
  'a leading icon component is drawn at %s size, %i px, in muted text',
  async (size, px) => {
    const Glyph = vi.fn<(props: IconProps) => null>(() => null);
    await render(<TextField label="Search" size={size} leadingIcon={Glyph} />);
    expect(Glyph.mock.lastCall?.[0]).toEqual({
      size: px,
      color: defaultTheme.color.textMuted,
    });
  },
);

test("renderLeadingIcon draws for the field's state", async () => {
  const user = userEvent.setup();
  const renderLeadingIcon = vi.fn<IconRenderer<TextFieldState>>(
    (_state, props, Icon) => Icon && <Icon {...props} />,
  );
  await render(
    <TextField
      label="Search"
      leadingIcon={Search}
      renderLeadingIcon={renderLeadingIcon}
      error="Not found"
    />,
  );
  expect(renderLeadingIcon).toHaveBeenLastCalledWith(
    {
      focused: false,
      hovered: false,
      invalid: true,
      disabled: false,
      empty: true,
    },
    { size: 12, color: defaultTheme.color.textMuted },
    Search,
  );
  await user.tab();
  await user.keyboard('a');
  expect(renderLeadingIcon.mock.lastCall?.[0]).toMatchObject({
    focused: true,
    empty: false,
  });
});

test('a trailing icon comes after the text, is not perceived and takes no tab stop', async () => {
  const user = userEvent.setup();
  const Lock = vi.fn<(props: IconProps) => null>(() => null);
  await render(
    <View>
      <TextField label="Path" leadingIcon={Search} trailingIcon={Lock} />
      <Button>Browse</Button>
    </View>,
  );
  const input = screen.getByRole('textinput', { name: 'Path' });
  const [leading, middle, trailing] = input.parent!.children;
  expect(middle).toBe(input);
  expect(leading!.accessibility.role).toBeFalsy();
  expect(trailing!.accessibility.role).toBeFalsy();
  expect(Lock.mock.lastCall?.[0]).toEqual({
    size: 12,
    color: defaultTheme.color.textMuted,
  });
  await user.tab();
  expect(input.focused).toBe(true);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Browse' }).focused).toBe(true);
});

test.each([
  ['sm', 10],
  ['lg', 14],
] as const)(
  'a trailing icon component is drawn at %s size, %i px',
  async (size, px) => {
    const Glyph = vi.fn<(props: IconProps) => null>(() => null);
    await render(<TextField label="Path" size={size} trailingIcon={Glyph} />);
    expect(Glyph.mock.lastCall?.[0]).toEqual({
      size: px,
      color: defaultTheme.color.textMuted,
    });
  },
);

test("renderTrailingIcon draws for the field's state, without a trailingIcon", async () => {
  const user = userEvent.setup();
  const renderTrailingIcon = vi.fn<IconRenderer<TextFieldState>>(() => null);
  await render(
    <TextField label="Name" renderTrailingIcon={renderTrailingIcon} />,
  );
  expect(renderTrailingIcon).toHaveBeenLastCalledWith(
    {
      focused: false,
      hovered: false,
      invalid: false,
      disabled: false,
      empty: true,
    },
    { size: 12, color: defaultTheme.color.textMuted },
    undefined,
  );
  await user.tab();
  await user.keyboard('a');
  expect(renderTrailingIcon.mock.lastCall?.[0]).toMatchObject({
    focused: true,
    empty: false,
  });
});

test('leadingText and trailingText sit around the text, out of the value, and are read with the hint', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(text: string) => void>();
  await render(
    <TextField
      label="Delay"
      leadingText="≈"
      trailingText="ms"
      description="Up to 2000"
      onChange={onChange}
    />,
  );
  const input = screen.getByRole('textinput', { name: 'Delay' });
  const leading = screen.getByText('≈', { hidden: true });
  const trailing = screen.getByText('ms', { hidden: true });
  expect(input.parent!.children).toEqual([leading, input, trailing]);
  // Read in the hint, not as texts of their own.
  for (const part of [leading, trailing]) {
    expect(part.accessibility.accessible).toBe(false);
    expect(part.style.color).toBe(defaultTheme.color.textMuted);
  }
  expect(input.accessibility.hint).toBe('Up to 2000, ≈, ms');
  await user.tab();
  await user.keyboard('25');
  expect(onChange).toHaveBeenLastCalledWith('25');
});

test('a side takes a text or an icon, not both', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(
      // @ts-expect-error leadingText and leadingIcon are one or the other
      <TextField label="Price" leadingText="$" leadingIcon={Search} />,
    ),
  ).rejects.toThrow(
    'TextField takes a `leadingText` or a `leadingIcon` (or `renderLeadingIcon`), not both.',
  );
  await expect(
    render(
      // @ts-expect-error trailingText and renderTrailingIcon are one or the other
      <TextField
        label="Delay"
        trailingText="ms"
        renderTrailingIcon={() => null}
      />,
    ),
  ).rejects.toThrow(
    'TextField takes a `trailingText` or a `trailingIcon` (or `renderTrailingIcon`), not both.',
  );
});

const textbox = () => screen.getByRole('textinput', { name: 'Search' });

/** The room a `clearable` field keeps after its input. */
const clearRoom = () => textbox().nextSibling!;

/** The × in it, or null while it is hidden. */
const clearButton = () => clearRoom().firstChild;

const actionNames = () =>
  (textbox().accessibility.actions ?? []).map((action) => action.label);

test('clearable shows a × only while there is text, and keeps its room', async () => {
  const user = userEvent.setup();
  await render(<TextField label="Search" clearable />);
  const width = clearRoom().style.width;
  expect(width).toBeGreaterThan(12);
  expect(clearButton()).toBeNull();
  await user.tab();
  await user.keyboard('a');
  expect(clearButton()).not.toBeNull();
  await user.keyboard('{Backspace}');
  expect(clearButton()).toBeNull();
  expect(clearRoom().style.width).toBe(width);
});

test('a disabled clearable field keeps the room and shows no ×', async () => {
  await render(
    <TextField label="Search" defaultValue="hall" clearable disabled />,
  );
  const room = screen.getByText('hall').nextSibling!;
  expect(room.style.width).toBeGreaterThan(12);
  expect(room.children).toHaveLength(0);
});

test.each([
  ['sm', 10, 24],
  ['md', 12, 30],
  ['lg', 14, 40],
] as const)(
  'the × is drawn at %s size, %i px, in a larger press area within the field',
  async (size, px, height) => {
    await render(
      <TextField label="Search" defaultValue="hall" size={size} clearable />,
    );
    expect(clearButton()!.firstChild!.style).toMatchObject({
      width: px,
      height: px,
    });
    const area = Number(clearRoom().style.height);
    expect(area).toBeGreaterThan(px);
    expect(area).toBeLessThanOrEqual(height - 2);
  },
);

test.each(['controlled', 'uncontrolled'])(
  'a press on × empties a %s field once and keeps focus in it',
  async (kind) => {
    const user = userEvent.setup();
    const onChange = vi.fn<(text: string) => void>();
    const onSubmit = vi.fn<(text: string) => void>();
    function Fixture() {
      const [text, setText] = useState('hall');
      return (
        <TextField
          label="Search"
          clearable
          {...(kind === 'controlled'
            ? { value: text }
            : { defaultValue: 'hall' })}
          onChange={(next) => {
            onChange(next);
            setText(next);
          }}
          onSubmit={onSubmit}
        />
      );
    }
    await render(<Fixture />);
    const input = textbox();
    const onBlur = vi.fn<() => void>();
    input.addEventListener('blur', onBlur);
    // From outside the field, and then from the text.
    await user.click(clearButton()!);
    expect(input.value).toBe('');
    expect(input.focused).toBe(true);
    expect(onChange.mock.calls).toEqual([['']]);
    await user.keyboard('room');
    onChange.mockClear();
    await user.click(clearButton()!);
    expect(input.value).toBe('');
    expect(input.focused).toBe(true);
    expect(onChange.mock.calls).toEqual([['']]);
    expect(onBlur).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  },
);

test('Tab does not stop on the ×', async () => {
  const user = userEvent.setup();
  await render(
    <View>
      <TextField label="Search" defaultValue="hall" clearable />
      <Button>Next</Button>
    </View>,
  );
  await user.tab();
  expect(textbox().focused).toBe(true);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Next' }).focused).toBe(true);
});

test('assistive technology clears the field with an action, offered only with text', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(text: string) => void>();
  const onAction = vi.fn<(name: string) => void>();
  await render(
    <TextField
      label="Search"
      defaultValue="hall"
      clearable
      onChange={onChange}
      accessibilityActions={[{ name: 'learn', label: 'MIDI learn' }]}
      onAccessibilityAction={(event) => onAction(event.actionName)}
    />,
  );
  expect(actionNames()).toEqual(['Clear', 'MIDI learn']);
  await user.accessibilityAction(textbox(), 'learn');
  expect(onAction.mock.calls).toEqual([['learn']]);
  await user.accessibilityAction(textbox(), 'clear');
  expect(textbox().value).toBe('');
  expect(onChange.mock.calls).toEqual([['']]);
  expect(onAction).toHaveBeenCalledOnce();
  expect(actionNames()).toEqual(['MIDI learn']);
  await user.accessibilityAction(textbox(), 'learn');
  expect(onAction).toHaveBeenCalledTimes(2);
});

test('the × comes before a trailing text and a trailing icon', async () => {
  const user = userEvent.setup();
  const Lock = vi.fn<(props: IconProps) => null>(() => null);
  const { rerender } = await render(
    <TextField label="Search" defaultValue="250" clearable trailingText="ms" />,
  );
  const unit = screen.getByText('ms', { hidden: true });
  expect(textbox().parent!.children).toEqual([textbox(), clearRoom(), unit]);
  await user.click(clearButton()!);
  expect(textbox().value).toBe('');
  await user.keyboard('300');
  await rerender(
    <TextField
      label="Search"
      defaultValue="250"
      clearable
      trailingIcon={Lock}
    />,
  );
  expect(Lock).toHaveBeenCalled();
  expect(textbox().parent!.children).toHaveLength(3);
  await user.click(clearButton()!);
  expect(textbox().value).toBe('');
});

const selection = () => [textbox().selectionStart, textbox().selectionEnd];

test('selectOnFocus selects the text on Tab and on ref.focus(), once', async () => {
  const user = userEvent.setup();
  const ref = createRef<UiNode>();
  const field = (description: string) => (
    <View>
      <TextField
        ref={ref}
        label="Search"
        defaultValue="hall"
        description={description}
        selectOnFocus
      />
      <Button>Next</Button>
    </View>
  );
  const { rerender } = await render(field('one'));
  await user.tab();
  expect(selection()).toEqual([0, 4]);
  // Neither typing nor a new render selects again.
  await user.keyboard('ro');
  expect(textbox().value).toBe('ro');
  await rerender(field('two'));
  expect(selection()).toEqual([2, 2]);
  await user.tab();
  expect(textbox().focused).toBe(false);
  textbox().setSelectionRange(1, 1);
  ref.current!.focus();
  expect(selection()).toEqual([0, 2]);
});

test('without selectOnFocus, focus leaves the selection as it is', async () => {
  const user = userEvent.setup();
  await render(<TextField label="Search" defaultValue="hall" />);
  textbox().setSelectionRange(1, 1);
  await user.tab();
  expect(selection()).toEqual([1, 1]);
});

test('with selectOnFocus, a press on the text or the padding selects nothing', async () => {
  const user = userEvent.setup();
  await render(
    <View>
      <TextField label="Search" defaultValue="hall" selectOnFocus />
      <Button>Next</Button>
    </View>,
  );
  const next = screen.getByRole('button', { name: 'Next' });
  textbox().setSelectionRange(1, 1);
  await user.click(textbox());
  expect(textbox().focused).toBe(true);
  expect(selection()).toEqual([1, 1]);
  await user.click(next);
  await user.click(textbox().parent!);
  expect(textbox().focused).toBe(true);
  expect(selection()).toEqual([1, 1]);
  // The press is over: focus from the keyboard selects, and a later press
  // on the padding does not show that selection again.
  await user.tab();
  await user.tab({ shift: true });
  expect(selection()).toEqual([0, 4]);
  await user.click(next);
  await user.click(textbox().parent!);
  expect(textbox().focused).toBe(true);
  expect(selection()).toEqual([4, 4]);
});

test('with selectOnFocus, coming back from another window keeps the caret', async () => {
  const user = userEvent.setup();
  await render(<TextField label="Search" defaultValue="hall" selectOnFocus />);
  await testEditor.setFocused(true);
  await user.tab();
  await user.keyboard('ro');
  // A browser window that loses focus takes it from the field, and gives it
  // back when it is active again.
  await testEditor.setFocused(false);
  textbox().blur();
  await testEditor.setFocused(true);
  textbox().focus();
  expect(selection()).toEqual([2, 2]);
});
