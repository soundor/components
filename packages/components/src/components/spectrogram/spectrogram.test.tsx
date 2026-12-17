import { act, render, screen } from '@soundor/testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { Spectrogram, type PlotSource, type SpectrumFrame } from '../../index';
import { stubCanvases } from '../../test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function frames(initial: SpectrumFrame) {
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

/** A frame at one level throughout, linear from 0 to 20 kHz. */
const level = (db: number): SpectrumFrame => ({
  values: new Float32Array(64).fill(db),
  frequencyRange: [0, 20_000],
});

/** Runs the frame requests waiting, as the next frame would. */
function frameClock() {
  let waiting = new Map<number, (time: number) => void>();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) => {
    waiting.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => {
    waiting.delete(handle);
  });
  return () =>
    act(() => {
      const run = waiting;
      waiting = new Map();
      for (const callback of run.values()) callback(0);
    });
}

async function setup(props: Partial<Parameters<typeof Spectrogram>[0]> = {}) {
  const canvas = stubCanvases();
  const frame = frameClock();
  const source = frames(level(-45));
  const app = await render(
    <Spectrogram
      width={200}
      height={100}
      source={source}
      historyLength={4}
      bins={8}
      {...props}
    />,
  );
  const node = screen.getByRole('image', { name: 'Spectrogram' });
  await act(() => canvas.resize(node, 200, 100));
  return { canvas, frame, source, app, node };
}

test('a frame is one image and the line: the picture is drawn whole', async () => {
  const { canvas, frame, source } = await setup();
  const fills = canvas.fills.length;
  const draws = canvas.draws.length;
  source.publish(level(-20));
  await frame();
  // One image of the whole picture, stretched over the canvas, and one
  // rectangle: the line. Not a rectangle per bin.
  expect(canvas.draws.length - draws).toBe(1);
  expect(canvas.draws.at(-1)!.to).toEqual([0, 0, 200, 100]);
  expect(canvas.fills.length - fills).toBe(1);
});

test('a colour change colours the history at once', async () => {
  const { canvas, frame, source, app } = await setup();
  source.publish(level(-20));
  await frame();
  const picture = canvas.pixelsOf(canvas.draws.at(-1)!.source)!;
  // The horizontal picture: the first frame is its first column.
  const before = picture.at(0, 0);
  await app.rerender(
    <Spectrogram
      width={200}
      height={100}
      source={source}
      historyLength={4}
      bins={8}
      amplitudeRange={[-60, -40]}
    />,
  );
  // -45 dB was halfway up -90 to 0 dB, and is three quarters up -60 to -40:
  // the slot already drawn takes its new colour.
  expect(picture.at(0, 0)).not.toBe(before);
});
