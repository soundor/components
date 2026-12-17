import { act, cleanup, render, screen } from '@soundor/testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { FrequencyKeyboard } from '../../index';
import { stubCanvases } from '../../test-utils';
import { defaultTheme } from '../../theme';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The colours of the keys drawn for A4 (440 Hz) and its neighbours. */
async function keyColors(highlightColor?: string) {
  const canvas = stubCanvases();
  await render(
    <FrequencyKeyboard
      width={400}
      frequencyRange={[220, 880]}
      highlightedNotes={[69]}
      highlightColor={highlightColor}
    />,
  );
  await act(() =>
    canvas.resize(
      screen.getByRole('image', { name: 'Musical pitch keyboard' }),
      400,
      30,
    ),
  );
  const colors = new Set(canvas.fills.map(({ color }) => color));
  await cleanup();
  return colors;
}

test('highlighted keys are lime by default', async () => {
  expect(await keyColors()).toContain(defaultTheme.color.lime);
});

test('highlighted keys take any colour, or a theme accent by name', async () => {
  const colors = await keyColors('#ff7a59');
  expect(colors).toContain('#ff7a59');
  expect(colors).not.toContain(defaultTheme.color.lime);
  expect(await keyColors('coral')).toContain(defaultTheme.color.coral);
});
