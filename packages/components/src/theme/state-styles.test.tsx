import { Text } from '@soundor/react';
import {
  render,
  screen,
  userEvent,
  within,
} from '@soundor/testing-library/react';
import { expect, test } from 'vitest';

import {
  Button,
  DropdownMenu,
  Fader,
  Knob,
  Menu,
  SegmentedControl,
  Select,
  SelectableList,
  Slider,
  TextField,
  ValueField,
  type KnobState,
} from '../index';
import { defaultTheme, ThemeProvider } from '../theme';

const valueColor = ({ hovered, pressed, mixed }: KnobState) => ({
  color: mixed
    ? '#aa60ff'
    : pressed
      ? '#ff9f43'
      : hovered
        ? '#30c0ff'
        : '#808080',
});
const focusColor = ({ focusVisible }: KnobState) =>
  focusVisible && { color: '#30c0ff' };

function Control({ kind, mixed }: { kind: string; mixed?: boolean }) {
  const props = {
    label: 'Gain',
    defaultValue: 0.5,
    format: (value: number) => `${value.toFixed(1)} dB`,
    mixed,
    styles: { value: valueColor, label: focusColor },
  };
  if (kind === 'Knob') return <Knob {...props} />;
  if (kind === 'Slider') return <Slider {...props} />;
  return <Fader {...props} />;
}

test.each(['Knob', 'Slider', 'Fader'])(
  "a %s's slot styles follow its state",
  async (kind) => {
    const user = userEvent.setup();
    const { rerender } = await render(<Control kind={kind} />);
    const control = screen.getByRole('adjustable', { name: 'Gain' });
    Object.defineProperty(control, 'getBoundingClientRect', {
      value: () => ({ x: 0, y: 0, width: 120, height: 120 }),
    });
    const value = () => screen.getByText(/dB|Mixed/, { hidden: true });
    const label = screen.getAllByText(/^gain$/i, { hidden: true })[0]!;
    expect(value().style.color).toBe('#808080');
    await user.pointer({ target: control });
    expect(value().style.color).toBe('#30c0ff');
    await user.pointer({ target: control, keys: '[MouseLeft>]' });
    expect(value().style.color).toBe('#ff9f43');
    await user.pointer({ keys: '[/MouseLeft]' });
    expect(label.style.color).not.toBe('#30c0ff');
    await user.keyboard('{ArrowUp}');
    expect(label.style.color).toBe('#30c0ff');
    await rerender(<Control kind={kind} mixed />);
    expect(value().style.color).toBe('#aa60ff');
  },
);

test("a ValueField's slot styles follow editing and an invalid entry", async () => {
  const user = userEvent.setup();
  await render(
    <ValueField
      label="Time"
      defaultValue={500}
      min={1}
      max={2000}
      styles={{
        control: ({ editing, invalid }) =>
          editing && {
            backgroundColor: invalid ? '#ffd0d0' : '#ffffff',
          },
        input: ({ invalid }) => invalid && { color: '#c0583f' },
      }}
    />,
  );
  const field = screen.getByRole('adjustable', { name: 'Time' });
  const input = () => screen.getByRole('textinput', { name: 'Time' });
  expect(field.style.backgroundColor).toBe(defaultTheme.color.surfaceInset);
  await user.dblClick(field);
  expect(input().parent?.style.backgroundColor).toBe('#ffffff');
  await user.type(input(), 'wrong');
  await user.keyboard('{Enter}');
  expect(input().parent?.style.backgroundColor).toBe('#ffd0d0');
  expect(input().style.color).toBe('#c0583f');
});

test("a TextField's slot styles follow focus and its text", async () => {
  const user = userEvent.setup();
  await render(
    <TextField
      label="Name"
      styles={{
        control: ({ focused }) => focused && { borderColor: '#30c0ff' },
        label: ({ empty }) => !empty && { color: '#ff9f43' },
      }}
    />,
  );
  const input = screen.getByRole('textinput', { name: 'Name' });
  const label = screen.getByText('NAME', { hidden: true });
  expect(input.parent?.style.borderColor).toBe(defaultTheme.color.border);
  expect(label.style.color).not.toBe('#ff9f43');
  await user.click(input);
  expect(input.parent?.style.borderColor).toBe('#30c0ff');
  await user.keyboard('Lead');
  expect(label.style.color).toBe('#ff9f43');
});

test("a SegmentedControl's segments are styled for their own state", async () => {
  const user = userEvent.setup();
  const options = [
    { value: 'off', label: 'Off' },
    { value: 'on', label: 'On' },
  ] as const;
  const { rerender } = await render(
    <SegmentedControl
      label="Mode"
      options={options}
      defaultValue="on"
      styles={{
        segment: ({ value, selected, hovered }) => ({
          borderColor: hovered ? '#30c0ff' : undefined,
          backgroundColor: selected && value === 'off' ? '#c0583f' : undefined,
        }),
        label: ({ selected }) => selected && { color: '#ff9f43' },
      }}
    />,
  );
  const off = screen.getByRole('radio', { name: 'Off' });
  const on = screen.getByRole('radio', { name: 'On' });
  expect(screen.getByText('On', { hidden: true }).style.color).toBe('#ff9f43');
  expect(on.style.backgroundColor).toBe(defaultTheme.color.selected);
  await user.pointer({ target: off });
  expect(off.style.borderColor).toBe('#30c0ff');
  expect(on.style.borderColor).toBeUndefined();
  await user.click(off);
  expect(off.style.backgroundColor).toBe('#c0583f');
  await rerender(
    <SegmentedControl
      label="Mode"
      options={options}
      mixed
      styles={{ root: ({ mixed }) => mixed && { borderColor: '#aa60ff' } }}
    />,
  );
  expect(
    screen.getByRole('radiogroup', { name: 'Mode' }).style.borderColor,
  ).toBe('#aa60ff');
});

test("a Select's field follows its state, and its options their own", async () => {
  const user = userEvent.setup();
  await render(
    <Select
      label="Filter"
      options={[
        { value: 'low', label: 'Low Pass' },
        { value: 'high', label: 'High Pass' },
      ]}
      defaultValue="low"
      styles={{
        control: ({ open }) => open && { borderColor: '#30c0ff' },
        option: ({ checked }) => checked && { backgroundColor: '#ff9f43' },
      }}
    />,
  );
  const control = screen.getByRole('combobox', { name: 'Filter' });
  expect(control.style.borderColor).toBe(defaultTheme.color.border);
  await user.click(control);
  expect(control.style.borderColor).toBe('#30c0ff');
  expect(
    screen.getByRole('menuitem', { name: 'Low Pass' }).style.backgroundColor,
  ).toBe('#ff9f43');
  expect(
    screen.getByRole('menuitem', { name: 'High Pass' }).style.backgroundColor,
  ).not.toBe('#ff9f43');
});

test("a theme's menu rows follow their own state", async () => {
  const user = userEvent.setup();
  await render(
    <ThemeProvider
      theme={{
        components: {
          Menu: {
            item: ({ active }) => active && { backgroundColor: '#30c0ff' },
            label: ({ checked }) => checked && { fontWeight: 700 },
          },
        },
      }}
    >
      <DropdownMenu>
        <DropdownMenu.Trigger>
          <Button>Options</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content accessibilityLabel="Options">
          <Menu.Item checked>Snap</Menu.Item>
          <Menu.Item>Reset</Menu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    </ThemeProvider>,
  );
  await user.click(screen.getByRole('button', { name: 'Options' }));
  const reset = screen.getByRole('menuitem', { name: 'Reset' });
  expect(reset.style.backgroundColor).not.toBe('#30c0ff');
  await user.pointer({ target: reset });
  expect(reset.style.backgroundColor).toBe('#30c0ff');
  expect(screen.getByText('Snap', { hidden: true }).style.fontWeight).toBe(700);
  expect(screen.getByText('Reset', { hidden: true }).style.fontWeight).not.toBe(
    700,
  );
});

test("a SelectableList's items and actions follow their state", async () => {
  const user = userEvent.setup();
  const Star = () => <Text>☆</Text>;
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={[
        { id: 'hall', label: 'Hall' },
        { id: 'plate', label: 'Plate' },
      ]}
      selectedIds={['hall']}
      onSelectionChange={() => {}}
      itemActions={() => [
        { label: 'Favourite', icon: Star, onPress: () => {} },
      ]}
      styles={{
        label: ({ selected }) => selected && { color: '#ff9f43' },
        action: ({ hovered }) => ({
          backgroundColor: hovered ? '#30c0ff' : '#808080',
        }),
      }}
    />,
  );
  expect(screen.getByText('Hall', { hidden: true }).style.color).toBe(
    '#ff9f43',
  );
  expect(screen.getByText('Plate', { hidden: true }).style.color).not.toBe(
    '#ff9f43',
  );
  const plate = screen.getByRole('option', { name: 'Plate' });
  const action = within(plate).getByText('☆', { hidden: true }).parent!;
  expect(action.style.backgroundColor).toBe('#808080');
  await user.pointer({ target: action });
  expect(action.style.backgroundColor).toBe('#30c0ff');
});

test("an instance's action style reaches a SelectableList's action buttons", async () => {
  const Star = () => <Text>☆</Text>;
  await render(
    <SelectableList
      accessibilityLabel="Presets"
      items={[{ id: 'hall', label: 'Hall' }]}
      selectedIds={[]}
      onSelectionChange={() => {}}
      itemActions={() => [
        { label: 'Favourite', icon: Star, onPress: () => {} },
      ]}
      styles={{ action: { borderRadius: 10 } }}
    />,
  );
  const action = screen.getByText('☆', { hidden: true }).parent!;
  expect(action.style.borderRadius).toBe(10);
});
