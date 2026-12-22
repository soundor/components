import { render, screen, userEvent } from '@soundor/testing-library/react';
import { expect, test, vi } from 'vitest';

import {
  Button,
  type ButtonState,
  type IconProps,
  type IconRenderer,
} from '../../index';
import { defaultTheme } from '../../theme';

test('a loading Button ignores presses, reports busy and keeps its label for assistive technology', async () => {
  const user = userEvent.setup();
  const onPress = vi.fn<() => void>();
  const { rerender } = await render(<Button onPress={onPress}>Save</Button>);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  await rerender(
    <Button loading onPress={onPress}>
      Save
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button.accessibility.state?.busy).toBe(true);
  await user.click(button);
  button.focus();
  await user.keyboard('{Enter}');
  expect(onPress).toHaveBeenCalledTimes(1);
  await rerender(<Button onPress={onPress}>Save</Button>);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(onPress).toHaveBeenCalledTimes(2);
});

test('a disabled Button ignores presses and cannot be focused', async () => {
  const user = userEvent.setup();
  const onPress = vi.fn<() => void>();
  await render(
    <Button disabled onPress={onPress}>
      Apply
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Apply' });
  expect(button.accessibility.state?.disabled).toBe(true);
  await user.click(button);
  await user.tab();
  expect(onPress).not.toHaveBeenCalled();
  expect(button.focused).toBe(false);
});

test.each([
  ['surface', 'sm', 12, defaultTheme.color.text],
  ['accent', 'md', 14, defaultTheme.color.accentForeground],
  ['ghost', 'lg', 16, defaultTheme.color.textSecondary],
] as const)(
  'a %s Button (%s) draws its icons at %i px in its label colour',
  async (variant, size, px, color) => {
    const Leading = vi.fn<(props: IconProps) => null>(() => null);
    const Trailing = vi.fn<(props: IconProps) => null>(() => null);
    const { rerender } = await render(
      <Button
        variant={variant}
        size={size}
        leadingIcon={Leading}
        trailingIcon={Trailing}
      >
        Play
      </Button>,
    );
    expect(Leading.mock.lastCall?.[0]).toEqual({ size: px, color });
    expect(Trailing.mock.lastCall?.[0]).toEqual({ size: px, color });
    await rerender(
      <Button variant={variant} size={size} leadingIcon={Leading} disabled>
        Play
      </Button>,
    );
    expect(Leading.mock.lastCall?.[0].color).toBe(
      defaultTheme.color.textDisabled,
    );
  },
);

test('an icon follows a label colour from styles, and renderLeadingIcon draws for the state', async () => {
  const Play = (_props: IconProps) => null;
  const renderLeadingIcon = vi.fn<IconRenderer<ButtonState>>(
    (_state, props, Icon) => Icon && <Icon {...props} />,
  );
  const user = userEvent.setup();
  await render(
    <Button
      leadingIcon={Play}
      renderLeadingIcon={renderLeadingIcon}
      styles={{ label: { color: '#ff9f43' } }}
    >
      Play
    </Button>,
  );
  expect(renderLeadingIcon).toHaveBeenLastCalledWith(
    {
      hovered: false,
      pressed: false,
      focusVisible: false,
      disabled: false,
      loading: false,
    },
    { size: 14, color: '#ff9f43' },
    Play,
  );
  await user.pointer({ target: screen.getByRole('button', { name: 'Play' }) });
  expect(renderLeadingIcon.mock.lastCall?.[0]).toMatchObject({ hovered: true });
});

test('slot styles can follow the state, and the icons follow the label', async () => {
  const Play = vi.fn<(props: IconProps) => null>(() => null);
  const user = userEvent.setup();
  await render(
    <Button
      leadingIcon={Play}
      styles={{
        root: ({ focusVisible }) => focusVisible && { borderColor: '#30c0ff' },
        label: ({ hovered }) => ({ color: hovered ? '#ff9f43' : '#808080' }),
      }}
    >
      Play
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Play' });
  const label = screen.getByText('Play', { hidden: true });
  expect(label.style.color).toBe('#808080');
  expect(Play.mock.lastCall?.[0].color).toBe('#808080');
  await user.pointer({ target: button });
  expect(label.style.color).toBe('#ff9f43');
  expect(Play.mock.lastCall?.[0].color).toBe('#ff9f43');
  expect(button.style.borderColor).not.toBe('#30c0ff');
  await user.tab();
  expect(button.style.borderColor).toBe('#30c0ff');
});

test('a danger Button fills with danger, darkens under the pointer, and keeps the states of the others', async () => {
  const user = userEvent.setup();
  const { rerender } = await render(
    <Button variant="danger" leadingIcon={() => null}>
      Delete
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Delete' });
  const label = screen.getByText('Delete', { hidden: true });
  const c = defaultTheme.color;
  expect(button.style).toMatchObject({
    backgroundColor: c.danger,
    borderColor: c.danger,
    opacity: 1,
    height: defaultTheme.size.controlHeightMd,
    borderRadius: defaultTheme.radius.radiusMd,
  });
  expect(label.style.color).toBe(c.dangerForeground);
  await user.pointer({ target: button });
  expect(button.style).toMatchObject({
    backgroundColor: c.dangerStrong,
    borderColor: c.dangerStrong,
  });
  await user.pointer({ target: button, keys: '[MouseLeft>]' });
  expect(button.style.opacity).toBe(defaultTheme.opacity.opacityPressed);
  await user.pointer({ keys: '[/MouseLeft]' });
  // Pressed by the pointer, it shows no ring; from the keyboard it does.
  expect(button.style.outlineWidth).toBe(0);
  await user.tab();
  await user.tab({ shift: true });
  const focused = screen.getByRole('button', { name: 'Delete' });
  expect(focused.focused).toBe(true);
  expect(focused.style.outlineWidth).toBe(defaultTheme.size.focusRing);
  expect(focused.style.outlineColor).toBe(c.focus);
  await rerender(
    <Button variant="danger" disabled>
      Delete
    </Button>,
  );
  const disabled = screen.getByRole('button', { name: 'Delete' });
  expect(disabled.style.opacity).toBe(defaultTheme.opacity.opacityDisabled);
  expect(screen.getByText('Delete', { hidden: true }).style.color).toBe(
    c.textDisabled,
  );
});
