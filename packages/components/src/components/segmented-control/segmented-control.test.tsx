import {
  advanceTime,
  render,
  screen,
  userEvent,
} from '@soundor/testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { Button, SegmentedControl, Toggle, type IconProps } from '../../index';
import { defaultTheme } from '../../theme';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test.each(['click', 'ArrowRight', 'End'])(
  'mixed segments are all unchecked and resolve with %s',
  async (action) => {
    const onChange = vi.fn<(value: string) => void>();
    const user = userEvent.setup();
    await render(
      <SegmentedControl
        label="Mode"
        mixed
        value="b"
        onChange={onChange}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
      />,
    );
    expect(
      screen.getByRole('radiogroup', { name: 'Mode' }).accessibility.hint,
    ).toBe('Mixed');
    const [first, second] = screen.getAllByRole('radio');
    expect(first?.accessibility.state?.checked).toBe(false);
    expect(second?.accessibility.state?.checked).toBe(false);
    expect(first?.focusable).toBe(true);
    if (action === 'click') await user.click(second!);
    else {
      await user.tab();
      await user.keyboard(`{${action}}`);
    }
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b');
    expect(second?.accessibility.state?.checked).toBe(false);
  },
);

test('action controls expose live states and segmented keyboard focus skips disabled options', async () => {
  const onPress = vi.fn<() => void>();
  await render(
    <>
      <Button disabled onPress={onPress}>
        Disabled
      </Button>
      <Toggle label="Hold" size="lg" />
      <SegmentedControl
        label="Mode"
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B', disabled: true },
          { value: 'c', label: 'C' },
        ]}
      />
    </>,
  );
  const user = userEvent.setup();
  const disabled = screen.getByRole('button', { name: 'Disabled' });
  expect(disabled.focusable).toBe(false);
  await user.click(disabled);
  expect(onPress).not.toHaveBeenCalled();
  const toggle = screen.getByRole('togglebutton', { name: 'Hold' });
  expect(toggle.style.height).toBe(50);
  await user.click(toggle);
  expect(toggle).toBeChecked();
  expect(toggle.style.backgroundColor).toBe(defaultTheme.color.accent);
  const first = screen.getByRole('radio', { name: 'A' });
  const third = screen.getByRole('radio', { name: 'C' });
  expect(first.focusable).toBe(true);
  expect(third.focusable).toBe(false);
  first.focus();
  await user.keyboard('{ArrowRight}');
  expect(third.focused).toBe(true);
  expect(third).toBeChecked();
  expect(first.focusable).toBe(false);
});

const Sun = vi.fn<(props: IconProps) => null>(() => null);
const Moon = vi.fn<(props: IconProps) => null>(() => null);

test('icon segments show the icon alone, named and explained by the label', async () => {
  const user = userEvent.setup();
  const c = defaultTheme.color;
  await render(
    <SegmentedControl
      label="Theme"
      size="sm"
      defaultValue="dark"
      options={[
        { value: 'light', label: 'Light', icon: Sun, hint: 'For daylight' },
        { value: 'dark', label: 'Dark', icon: Moon },
      ]}
    />,
  );
  const light = screen.getByRole('radio', { name: 'Light' });
  const dark = screen.getByRole('radio', { name: 'Dark' });
  expect(screen.queryByText('Light', { hidden: true })).toBeNull();
  for (const segment of [light, dark])
    expect(segment.style).toMatchObject({
      minWidth: 28,
      paddingHorizontal: 0,
      height: defaultTheme.size.controlHeightSm,
    });
  expect(Sun).toHaveBeenLastCalledWith(
    { size: 12, color: c.textSecondary },
    undefined,
  );
  expect(Moon).toHaveBeenLastCalledWith(
    { size: 12, color: c.selectedForeground },
    undefined,
  );
  // The name is not told twice; a hint of the option's own still is.
  expect(light.accessibility.hint).toBe('For daylight');
  expect(dark.accessibility.hint || undefined).toBeUndefined();
  vi.useFakeTimers();
  await user.pointer({ target: light });
  await advanceTime(600);
  expect(screen.getByText('Light', { hidden: true })).toBeDefined();
});

test('icon segments are one tab stop; the arrows select and skip disabled ones', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(value: string) => void>();
  await render(
    <SegmentedControl
      label="View"
      onChange={onChange}
      options={[
        { value: 'a', label: 'A', icon: Sun },
        { value: 'b', label: 'B', icon: Sun, disabled: true },
        { value: 'c', label: 'C', icon: Moon },
      ]}
    />,
  );
  const [a, b, c] = screen.getAllByRole('radio');
  expect([a, b, c].map((segment) => segment!.focusable)).toEqual([
    true,
    false,
    false,
  ]);
  await user.tab();
  await user.keyboard('{ArrowRight}');
  expect(c!.focused).toBe(true);
  expect(c).toBeChecked();
  expect(a!.focusable).toBe(false);
  await user.keyboard('{ArrowRight}');
  expect(a).toBeChecked();
  await user.click(b!);
  expect(onChange.mock.calls).toEqual([['c'], ['a']]);
});

test('an icon follows the label style for its state, and text segments keep their size', async () => {
  await render(
    <SegmentedControl
      label="Mixed kinds"
      styles={{ label: ({ selected }) => selected && { color: '#ff9f43' } }}
      options={[
        { value: 'a', label: 'A', icon: Sun },
        { value: 'b', label: 'B' },
      ]}
    />,
  );
  expect(Sun.mock.lastCall?.[0].color).toBe('#ff9f43');
  const text = screen.getByRole('radio', { name: 'B' });
  expect(text.style).toMatchObject({
    minWidth: 48,
    paddingHorizontal: defaultTheme.spacing.spaceLg,
  });
  expect(text.accessibility.hint).toBeUndefined();
  expect(screen.getByText('B', { hidden: true }).style.color).toBe(
    defaultTheme.color.textSecondary,
  );
});
