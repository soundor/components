import { Text, View } from '@soundor/react';
import { render, screen, userEvent } from '@soundor/testing-library/react';
import { expect, test, vi } from 'vitest';

import { Toggle, type ToggleIconState } from '../../index';
import { defaultTheme } from '../../theme';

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
      icon={<Text>★</Text>}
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

test.each(['button', 'chip'] as const)(
  'a %s draws its icon from its state, in onColor while on',
  async (variant) => {
    const icon = vi.fn((state: ToggleIconState) => (
      <View style={{ width: 14, height: 14, backgroundColor: state.color }} />
    ));
    const user = userEvent.setup();
    const { rerender } = await render(
      <Toggle label="Freeze" variant={variant} icon={icon} value={false} />,
    );
    expect(icon).toHaveBeenLastCalledWith(
      expect.objectContaining({ on: false, mixed: false, disabled: false }),
    );
    expect(screen.getByText('FREEZE', { hidden: true })).toBeDefined();
    await user.pointer({
      target: screen.getByRole('togglebutton', { name: 'Freeze' }),
    });
    expect(icon).toHaveBeenLastCalledWith(
      expect.objectContaining({ hovered: true }),
    );
    await rerender(
      <Toggle
        label="Freeze"
        variant={variant}
        icon={icon}
        value
        onColor="#ffb020"
      />,
    );
    expect(icon).toHaveBeenLastCalledWith(
      expect.objectContaining({ on: true, color: '#ffb020' }),
    );
    expect(screen.getByText('FREEZE', { hidden: true }).style.color).toBe(
      '#ffb020',
    );
    if (variant === 'button')
      expect(
        screen.getByRole('togglebutton', { name: 'Freeze' }).style
          .backgroundColor,
      ).toBe(defaultTheme.color.selected);
    await rerender(
      <Toggle label="Freeze" variant={variant} icon={icon} value mixed />,
    );
    expect(icon).toHaveBeenLastCalledWith(
      expect.objectContaining({ on: false, mixed: true }),
    );
  },
);

test('a toggle without an icon keeps its indicator and minimum width', async () => {
  await render(<Toggle label="Bypass" />);
  const control = screen.getByRole('togglebutton', { name: 'Bypass' });
  expect(control.style.minWidth).toBe(Number(control.style.height) * 2.4);
  expect(control.style.width).toBeUndefined();
});

test('icon-only is refused where it has no meaning', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(<Toggle label="Bypass" variant="switch" icon={<View />} />),
  ).rejects.toThrow('variant="switch"');
  await expect(render(<Toggle label="Bypass" iconOnly />)).rejects.toThrow(
    '`iconOnly` needs an `icon`',
  );
});
