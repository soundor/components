import { Text } from '@soundor/react';
import { render, screen, userEvent } from '@soundor/testing-library/react';
import { expect, test, vi } from 'vitest';

import {
  Toggle,
  type IconProps,
  type IconRenderer,
  type ToggleState,
} from '../../index';
import {
  darkTheme,
  defaultTheme,
  lightTheme,
  ThemeProvider,
} from '../../theme';

/** An icon that draws a star as text, for tests to find. */
const Star = () => <Text>★</Text>;

test.each(['button', 'chip', 'switch'] as const)(
  'a mixed %s announces indeterminate and resolves to on by default',
  async (variant) => {
    const onChange = vi.fn<(value: boolean) => void>();
    const user = userEvent.setup();
    const { rerender } = await render(
      <Toggle label="Solo" value mixed variant={variant} onChange={onChange} />,
    );
    const control = screen.getByRole('checkbox', { name: 'Solo' });
    expect(control.accessibility.state?.checked).toBe('mixed');
    await user.tab();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(control.accessibility.state?.checked).toBe('mixed');
    await rerender(
      <Toggle
        label="Solo"
        value={false}
        mixed
        variant={variant}
        mixedPress="off"
        onChange={onChange}
      />,
    );
    await user.click(control);
    expect(onChange).toHaveBeenLastCalledWith(false);
  },
);

test('an icon-only toggle is a square named by its label, which is not shown', async () => {
  const onChange = vi.fn<(value: boolean) => void>();
  const user = userEvent.setup();
  await render(
    <Toggle
      label="Solo"
      iconOnly
      icon={Star}
      value={false}
      onChange={onChange}
    />,
  );
  const control = screen.getByRole('togglebutton', { name: 'Solo' });
  expect(screen.queryByText('SOLO', { hidden: true })).toBeNull();
  const { width, height, minWidth } = control.style;
  expect(width).toBe(height);
  expect(minWidth).toBeUndefined();
  expect(screen.getByText('★', { hidden: true })).toBeDefined();

  await user.click(control);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
});

test.each([
  [
    'button',
    'md',
    14,
    defaultTheme.color.text,
    defaultTheme.color.accentForeground,
  ],
  [
    'button',
    'lg',
    16,
    defaultTheme.color.text,
    defaultTheme.color.accentForeground,
  ],
  [
    'chip',
    'md',
    12,
    defaultTheme.color.textSecondary,
    defaultTheme.color.positive,
  ],
] as const)(
  "a %s (%s) draws an icon component at %i px in its label's colour",
  async (variant, size, px, off, on) => {
    const Glyph = vi.fn<(props: IconProps) => null>(() => null);
    const { rerender } = await render(
      <Toggle
        label="Freeze"
        variant={variant}
        size={size}
        icon={Glyph}
        value={false}
      />,
    );
    expect(Glyph.mock.lastCall?.[0]).toEqual({ size: px, color: off });
    expect(screen.getByText('FREEZE', { hidden: true }).style.color).toBe(off);
    await rerender(
      <Toggle
        label="Freeze"
        variant={variant}
        size={size}
        icon={Glyph}
        value
      />,
    );
    expect(Glyph.mock.lastCall?.[0]).toEqual({ size: px, color: on });
    expect(screen.getByText('FREEZE', { hidden: true }).style.color).toBe(on);
  },
);

test('renderIcon draws from the state, the icon props and the icon', async () => {
  const Glyph: (props: IconProps & { weight?: number }) => null = () => null;
  const renderIcon = vi.fn<IconRenderer<ToggleState>>(
    (state, props, Icon) =>
      Icon && <Icon {...props} weight={state.on ? 2 : 1} />,
  );
  const user = userEvent.setup();
  const { rerender } = await render(
    <Toggle
      label="Freeze"
      icon={Glyph}
      renderIcon={renderIcon}
      value={false}
    />,
  );
  expect(renderIcon).toHaveBeenLastCalledWith(
    {
      on: false,
      mixed: false,
      hovered: false,
      pressed: false,
      focusVisible: false,
      disabled: false,
    },
    { size: 14, color: defaultTheme.color.text },
    Glyph,
  );
  await user.pointer({
    target: screen.getByRole('togglebutton', { name: 'Freeze' }),
  });
  expect(renderIcon.mock.lastCall?.[0]).toMatchObject({ hovered: true });
  await rerender(<Toggle label="Freeze" renderIcon={renderIcon} value mixed />);
  const [state, , Icon] = renderIcon.mock.lastCall ?? [];
  expect(state).toMatchObject({ on: false, mixed: true });
  expect(Icon).toBeUndefined();
});

test('the icon follows a label colour from the theme or the instance', async () => {
  const Glyph = vi.fn<(props: IconProps) => null>(() => null);
  const { rerender } = await render(
    <ThemeProvider
      theme={{ components: { Toggle: { label: { color: '#ffb020' } } } }}
    >
      <Toggle label="Freeze" icon={Glyph} value />
    </ThemeProvider>,
  );
  expect(Glyph.mock.lastCall?.[0].color).toBe('#ffb020');
  await rerender(
    <ThemeProvider
      theme={{ components: { Toggle: { label: { color: '#ffb020' } } } }}
    >
      <Toggle
        label="Freeze"
        icon={Glyph}
        value
        styles={{ label: { color: '#30c0ff' } }}
      />
    </ThemeProvider>,
  );
  expect(Glyph.mock.lastCall?.[0].color).toBe('#30c0ff');
});

test('a toggle without an icon keeps its indicator and minimum width', async () => {
  await render(<Toggle label="Bypass" />);
  const control = screen.getByRole('togglebutton', { name: 'Bypass' });
  expect(control.style.minWidth).toBe(Number(control.style.height) * 2.4);
  expect(control.style.width).toBeUndefined();
});

test('icon-only is refused where it has no meaning', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(<Toggle label="Bypass" variant="switch" icon={Star} />),
  ).rejects.toThrow('variant="switch"');
  await expect(render(<Toggle label="Bypass" iconOnly />)).rejects.toThrow(
    '`iconOnly` needs an `icon` or a `renderIcon`',
  );
});

test('any colour colours the on state of each variant', async () => {
  const Glyph = vi.fn<(props: IconProps) => null>(() => null);
  const { rerender } = await render(
    <Toggle label="Solo" color="#ffb020" icon={Glyph} value />,
  );
  const button = screen.getByRole('togglebutton', { name: 'Solo' });
  expect(button.style).toMatchObject({
    borderColor: '#ffb020',
    backgroundColor: defaultTheme.color.selected,
  });
  expect(screen.getByText('SOLO', { hidden: true }).style.color).toBe(
    '#ffb020',
  );
  expect(Glyph.mock.lastCall?.[0].color).toBe('#ffb020');
  await rerender(
    <Toggle label="Solo" color="#ffb020" variant="chip" icon={Glyph} value />,
  );
  expect(screen.getByText('SOLO', { hidden: true }).style.color).toBe(
    '#ffb020',
  );
  await rerender(
    <Toggle label="Solo" color="#ffb020" variant="switch" value />,
  );
  const track = screen.getByRole('switch', { name: 'Solo' }).children[0]!;
  expect(track.style).toMatchObject({
    backgroundColor: '#ffb020',
    borderColor: '#ffb020',
  });
  // Off, the colour is not shown.
  await rerender(<Toggle label="Solo" color="#ffb020" value={false} />);
  expect(
    screen.getByRole('togglebutton', { name: 'Solo' }).style,
  ).toMatchObject({ borderColor: defaultTheme.color.border });
});

test('an accent keeps a chip positive and a button filled, as before', async () => {
  const { rerender } = await render(
    <Toggle label="Solo" color="coral" variant="chip" value />,
  );
  expect(screen.getByText('SOLO', { hidden: true }).style.color).toBe(
    defaultTheme.color.positive,
  );
  await rerender(<Toggle label="Solo" color="coral" value />);
  expect(
    screen.getByRole('togglebutton', { name: 'Solo' }).style,
  ).toMatchObject({ backgroundColor: defaultTheme.color.coralSoft });
});

test('slot styles can follow the state, and the icon follows the label', async () => {
  const Glyph = vi.fn<(props: IconProps) => null>(() => null);
  const user = userEvent.setup();
  await render(
    <Toggle
      label="Power"
      icon={Glyph}
      styles={{
        root: ({ on, hovered }) => ({
          borderColor: on ? '#ff9f43' : hovered ? '#30c0ff' : '#808080',
        }),
        label: ({ on }) => (on ? { color: '#ff9f43' } : {}),
      }}
    />,
  );
  const toggle = screen.getByRole('togglebutton', { name: 'Power' });
  const label = screen.getByText('POWER', { hidden: true });
  expect(toggle.style.borderColor).toBe('#808080');
  expect(label.style.color).toBe(defaultTheme.color.text);
  await user.pointer({ target: toggle });
  expect(toggle.style.borderColor).toBe('#30c0ff');
  await user.click(toggle);
  expect(toggle.style.borderColor).toBe('#ff9f43');
  expect(label.style.color).toBe('#ff9f43');
  expect(Glyph.mock.lastCall?.[0].color).toBe('#ff9f43');
});

test("a theme's state style and an instance's apply together", async () => {
  const user = userEvent.setup();
  await render(
    <ThemeProvider
      theme={{
        components: {
          Toggle: {
            root: ({ on }) => (on ? { borderColor: '#ff9f43' } : {}),
            label: { color: '#30c0ff' },
          },
        },
      }}
    >
      <ThemeProvider
        theme={{
          components: {
            Toggle: { root: { borderRadius: 2 }, label: { fontSize: 13 } },
          },
        }}
      >
        <Toggle
          label="Power"
          styles={{
            root: ({ on }) => (on ? { backgroundColor: '#202020' } : {}),
          }}
        />
      </ThemeProvider>
    </ThemeProvider>,
  );
  const toggle = screen.getByRole('togglebutton', { name: 'Power' });
  await user.click(toggle);
  expect(toggle.style).toMatchObject({
    borderColor: '#ff9f43',
    borderRadius: 2,
    backgroundColor: '#202020',
  });
  expect(screen.getByText('POWER', { hidden: true }).style).toMatchObject({
    color: '#30c0ff',
    fontSize: 13,
  });
});

test('a property a state style leaves undefined keeps the style under it', async () => {
  const user = userEvent.setup();
  await render(
    <Toggle
      label="Power"
      styles={{
        root: ({ on }) => ({ borderColor: on ? '#ff9f43' : undefined }),
      }}
    />,
  );
  const toggle = screen.getByRole('togglebutton', { name: 'Power' });
  expect(toggle.style.borderColor).toBe(defaultTheme.color.border);
  await user.click(toggle);
  expect(toggle.style.borderColor).toBe('#ff9f43');
});

test.each([
  ['light', lightTheme.color],
  ['dark', darkTheme.color],
] as const)(
  "in %s, a switch's thumb is textSecondary off and control on",
  async (theme, c) => {
    const user = userEvent.setup();
    await render(
      <ThemeProvider theme={theme}>
        <Toggle label="Sync" variant="switch" />
      </ThemeProvider>,
    );
    const toggle = screen.getByRole('switch', { name: 'Sync' });
    const track = toggle.children[0]!;
    const thumb = track.children[0]!;
    expect(track.style.backgroundColor).toBe(c.surfaceInset);
    expect(thumb.style.backgroundColor).toBe(c.textSecondary);
    await user.click(toggle);
    expect(track.style.backgroundColor).toBe(c.accent);
    expect(thumb.style.backgroundColor).toBe(c.control);
  },
);
