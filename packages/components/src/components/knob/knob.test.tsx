import { render, screen } from '@soundor/testing-library/react';
import { expect, test } from 'vitest';

import { Knob } from '../../index';
import { defaultTheme } from '../../theme';

/** The colours the value arc and the pointer are drawn in. */
function valueColors() {
  const scene = screen.getByRole('adjustable', { name: 'Gain' }).svgScene;
  const strokes = (scene?.children ?? []).map(
    (child) => child.presentation?.stroke,
  );
  // The track, the value arc, the body and the pointer.
  return [strokes[1], strokes[3]];
}

test('a knob draws its value in any colour it is given', async () => {
  await render(<Knob label="Gain" value={0.5} color="#ff7a59" />);
  expect(valueColors()).toEqual(['#ff7a59', '#ff7a59']);
});

test('a knob still takes the theme accents by name', async () => {
  const c = defaultTheme.color;
  const { rerender } = await render(<Knob label="Gain" value={0.5} />);
  expect(valueColors()).toEqual([c.trackFill, c.accent]);
  await rerender(<Knob label="Gain" value={0.5} color="lavender" />);
  expect(valueColors()).toEqual([c.lavenderStrong, c.lavender]);
});
