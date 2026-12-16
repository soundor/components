import { render, screen, userEvent } from '@soundor/testing-library/react';
import { expect, test, vi } from 'vitest';

import {
  Button,
  type ButtonIconState,
  type IconProps,
  type IconRenderer,
} from '../../index';
import { tokens } from '../../theme/tokens';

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
  ['surface', 'sm', 12, tokens.color.text],
  ['accent', 'md', 14, tokens.color.accentForeground],
  ['ghost', 'lg', 16, tokens.color.textSecondary],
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
    expect(Leading.mock.lastCall?.[0].color).toBe(tokens.color.textDisabled);
  },
);

test('an icon follows a label colour from styles, and renderLeadingIcon draws for the state', async () => {
  const Play = (_props: IconProps) => null;
  const renderLeadingIcon = vi.fn<IconRenderer<ButtonIconState>>(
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
    { hovered: false, pressed: false, disabled: false, loading: false },
    { size: 14, color: '#ff9f43' },
    Play,
  );
  await user.pointer({ target: screen.getByRole('button', { name: 'Play' }) });
  expect(renderLeadingIcon.mock.lastCall?.[0]).toMatchObject({ hovered: true });
});
