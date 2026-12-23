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

/** The labels and white keys drawn, in a font whose characters are 0.6 em wide. */
async function drawn(width: number, range: [number, number]) {
  const canvas = stubCanvases();
  const keyboard = (tuning: number) => (
    <FrequencyKeyboard
      width={width}
      height={30}
      frequencyRange={range}
      tuning={tuning}
    />
  );
  const { rerender } = await render(keyboard(441));
  const node = screen.getByRole('image') as unknown as {
    getContext: (type: string) => Record<string, unknown>;
  };
  await act(() => canvas.resize(node, width, 30));
  const ctx = node.getContext('2d');
  const size = () => Number(/([\d.]+)px/.exec(String(ctx['font']))![1]);
  const labels: { name: string; left: number; right: number; size: number }[] =
    [];
  ctx['measureText'] = (text: string) => ({
    width: text.length * 0.6 * size(),
  });
  ctx['fillText'] = (name: string, left: number) =>
    labels.push({
      name,
      left,
      right: left + name.length * 0.6 * size(),
      size: size(),
    });
  canvas.fills.length = 0;
  await rerender(keyboard(440));
  await act(() => new Promise((done) => setTimeout(done, 50)));
  const fills = canvas.fills.filter(
    ({ color }) => color === defaultTheme.color.displayText,
  );
  return {
    labels,
    keys: fills.filter(({ h }) => h === 30),
    /** The lines between keys painted over. */
    joins: fills.filter(({ h }) => h < 30),
  };
}

test('labels shrink alike to stay inside their keys', async () => {
  // An octave in 84 px, as in a wide equalizer.
  const { labels, keys, joins } = await drawn(588, [30, 3840]);
  expect(labels.map(({ name }) => name)).toEqual([
    'C1',
    'C2',
    'C3',
    'C4',
    'C5',
    'C6',
    'C7',
  ]);
  expect(new Set(labels.map((label) => label.size)).size).toBe(1);
  expect(labels[0]!.size).toBeLessThan(10);
  expect(labels[0]!.size).toBeGreaterThanOrEqual(7.5);
  for (const { left, right } of labels)
    expect(keys.some(({ x, w }) => x <= left && right <= x + w + 1e-6)).toBe(
      true,
    );
  expect(joins).toEqual([]);
});

test('labels wider than their keys run over the next ones with no line through them', async () => {
  const { labels, joins } = await drawn(280, [30, 3840]);
  expect(labels).toHaveLength(7);
  for (const { left, right, size } of labels) {
    expect(size).toBe(7.5);
    expect(joins.some(({ x }) => x > left && x < right)).toBe(true);
  }
});
