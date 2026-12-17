import { act, render, screen } from '@soundor/testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import {
  Plot,
  Spectrogram,
  type PlotSource,
  type SpectrumFrame,
  usePlotCoordinates,
} from '../../index';
import { stubCanvases } from '../../test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function frames(initial?: SpectrumFrame) {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    publish(next: SpectrumFrame) {
      current = next;
      for (const listener of listeners) listener();
    },
  } satisfies PlotSource<SpectrumFrame> & {
    publish(next: SpectrumFrame): void;
  };
}

/** A frame of silence but for a loud band around `hz`, in 10 Hz bins to 20 kHz. */
function tone(hz: number): SpectrumFrame {
  const values = new Float32Array(2001).fill(-120);
  for (let f = hz * 0.95; f <= hz * 1.05; f += 10)
    values[Math.round(f / 10)] = 0;
  return { values, frequencyRange: [0, 20_000] };
}

test('a Plot.Spectrogram lies under the Plot canvas, over its frame', async () => {
  await render(
    <Plot width={300} height={200}>
      <Plot.XAxis domain={[20, 20_000]} scale="log" />
      <Plot.YAxis domain={[-60, 0]} />
      <Plot.Spectrogram source={frames()} />
    </Plot>,
  );
  const plot = screen.getByRole('image', { name: 'Plot' });
  const spectrogram = screen.getByRole('image', { name: 'Spectrogram' });
  // In a host before the Plot's canvas, so drawn under it.
  const host = plot.parent!.children.find((child) =>
    child.children.some((frame) => frame.children.includes(spectrogram)),
  );
  expect(host).toBeDefined();
  expect(plot.parent!.children.indexOf(host!)).toBeLessThan(
    plot.parent!.children.indexOf(plot),
  );
  expect(host!.style.pointerEvents).toBe('none');
});

test('a Plot.Spectrogram draws each frequency where the Plot maps it', async () => {
  const canvas = stubCanvases();
  const source = frames(tone(1000));
  let at = 0;
  /** Where the Plot maps 1 kHz. */
  function At() {
    at = usePlotCoordinates().x.map(1000);
    return null;
  }
  await render(
    <Plot width={300} height={200}>
      <Plot.XAxis domain={[20, 20_000]} scale="log" />
      <Plot.YAxis domain={[-60, 0]} />
      <Plot.Spectrogram source={source} bins={256} historyLength={8} />
      <At />
    </Plot>,
  );
  const node = screen.getByRole('image', { name: 'Spectrogram' });
  const frame = node.parent!;
  await act(() =>
    canvas.resize(node, Number(frame.style.width), Number(frame.style.height)),
  );
  // The loud band: the cells narrower than a whole row.
  const loud = canvas.fills.filter(({ w, h }) => w > 0 && h > 0 && w < 20);
  expect(loud.length).toBeGreaterThan(0);
  const left = Math.min(...loud.map(({ x }) => x));
  const right = Math.max(...loud.map(({ x, w }) => x + w));
  const centre = Number(frame.style.left) + (left + right) / 2;
  expect(Math.abs(centre - at)).toBeLessThan(3);
});

test('with frequencyAxis y, it draws each frequency where the y axis maps it, time across', async () => {
  const canvas = stubCanvases();
  const source = frames(tone(1000));
  let at = 0;
  /** Where the Plot maps 1 kHz, up its y axis. */
  function At() {
    at = usePlotCoordinates().y.map(1000);
    return null;
  }
  await render(
    <Plot width={300} height={200}>
      <Plot.XAxis domain={[-60, 0]} />
      <Plot.YAxis domain={[20, 20_000]} scale="log" />
      <Plot.Spectrogram
        source={source}
        frequencyAxis="y"
        bins={256}
        historyLength={8}
      />
      <At />
    </Plot>,
  );
  const node = screen.getByRole('image', { name: 'Spectrogram' });
  const frame = node.parent!;
  const width = Number(frame.style.width);
  await act(() => canvas.resize(node, width, Number(frame.style.height)));
  // The loud band: cells shorter than a whole column, as wide as a time slot.
  const loud = canvas.fills.filter(({ w, h }) => w > 0 && h > 0 && h < 20);
  expect(loud.length).toBeGreaterThan(0);
  for (const { w } of loud) expect(w).toBeLessThanOrEqual(Math.ceil(width / 8));
  const top = Math.min(...loud.map(({ y }) => y));
  const bottom = Math.max(...loud.map(({ y, h }) => y + h));
  const centre = Number(frame.style.top) + (top + bottom) / 2;
  expect(Math.abs(centre - at)).toBeLessThan(3);
});

test('a frequencyAxis other than x or y throws, naming Plot.Spectrogram', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const axis = 'z' as unknown as 'x';
  await expect(
    render(
      <Plot width={300} height={200}>
        <Plot.XAxis domain={[20, 20_000]} scale="log" />
        <Plot.Spectrogram source={frames()} frequencyAxis={axis} />
      </Plot>,
    ),
  ).rejects.toThrow(
    "Plot.Spectrogram takes a frequencyAxis of 'x' or 'y', not \"z\".",
  );
});

test('the Plot has no underlay until a Plot.Spectrogram is in it', async () => {
  const plot = (spectrogram: boolean) => (
    <Plot width={300} height={200}>
      <Plot.XAxis domain={[20, 20_000]} scale="log" />
      {spectrogram && <Plot.Spectrogram source={source} />}
    </Plot>
  );
  const source = frames();
  const app = await render(plot(false));
  const canvas = screen.getByRole('image', { name: 'Plot' });
  // The canvas is the root's first view, as before.
  expect(canvas.parent!.children.indexOf(canvas)).toBe(0);
  await app.rerender(plot(true));
  expect(canvas.parent!.children.indexOf(canvas)).toBe(1);
  await app.rerender(plot(false));
  expect(canvas.parent!.children.indexOf(canvas)).toBe(0);
});

test('the standalone Spectrogram still draws in its own box', async () => {
  await render(<Spectrogram width={200} height={100} source={frames()} />);
  const image = screen.getByRole('image', { name: 'Spectrogram' });
  expect(image.parent!.style.width).toBe(200);
  expect(image.parent!.style.borderRadius).toBeGreaterThan(0);
});
