import { View } from '@soundor/react';
import { Svg } from '@soundor/react/svg';
import { render, screen, userEvent } from '@soundor/testing-library/react';
import { useRef, useState } from 'react';
import type { KeyboardEvent, UiNode } from 'soundor:ui';
import { expect, test, vi } from 'vitest';

import {
  Button,
  TextField,
  type IconProps,
  type IconRenderer,
  type TextFieldIconState,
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

test('with clearOnEscape, Esc empties a field with text and keeps it; in an empty field it goes on', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(text: string) => void>();
  const outer = vi.fn<(key: string) => void>();
  await render(
    <View onKeyDown={(event: KeyboardEvent) => outer(event.key)}>
      <TextField
        label="Search"
        defaultValue="hall"
        clearOnEscape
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

test('without clearOnEscape, Esc leaves the text and goes on', async () => {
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
          clearOnEscape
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
  const renderLeadingIcon = vi.fn<IconRenderer<TextFieldIconState>>(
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
  const renderTrailingIcon = vi.fn<IconRenderer<TextFieldIconState>>(
    () => null,
  );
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
