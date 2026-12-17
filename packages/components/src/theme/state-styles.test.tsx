import { render, screen, userEvent } from '@soundor/testing-library/react';
import { expect, test } from 'vitest';

import {
  Fader,
  Knob,
  Slider,
  TextField,
  ValueField,
  type KnobState,
} from '../index';
import { defaultTheme } from '../theme';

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
