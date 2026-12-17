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
  // One instant, unless a test moves it: frames come at once, and a scroll
  // shows each as it comes.
  if (!vi.isMockFunction(performance.now))
    vi.spyOn(performance, 'now').mockReturnValue(0);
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

/** Sums a pixel's channels: how bright it is. */
const brightness = (pixel: string) =>
  pixel
    .split(',')
    .slice(0, 3)
    .map(Number)
    .reduce((a, b) => a + b);

test('scrolling across, the newest frame is at the right edge, copied unscaled', async () => {
  const { canvas, frame, source } = await setup({ mode: 'scroll' });
  source.publish(level(0));
  await frame();
  // Two frames, in four slots of 50 px: one image, a window of the picture
  // as wide as the canvas, not stretched.
  const draw = canvas.draws.at(-1)!;
  const [x, y, w, h] = draw.from;
  expect([y, w, h]).toEqual([0, 200, 100]);
  expect(draw.to).toEqual([0, 0, 200, 100]);
  const film = canvas.pixelsOf(draw.source)!;
  // The newest, 0 dB, at the right; -45 dB before it; nothing yet before that.
  expect(film.at(x + 150, 50)).toBe(film.at(x + 199, 50));
  expect(brightness(film.at(x + 199, 50))).toBeGreaterThan(
    brightness(film.at(x + 149, 50)),
  );
  expect(film.at(x + 100, 50)).toBe(film.at(x + 149, 50));
  expect(brightness(film.at(x + 149, 50))).toBeGreaterThan(0);
  expect(film.at(x + 99, 50)).toBe('0,0,0,0');
});

test('scrolling down, the newest frame is at the top and the history below it, with no line', async () => {
  const { canvas, frame, source } = await setup({
    orientation: 'vertical',
    mode: 'scroll',
  });
  source.publish(level(-20));
  await frame();
  source.publish(level(0));
  await frame();
  const fills = canvas.fills.length;
  const draw = canvas.draws.at(-1)!;
  const [x, y, w, h] = draw.from;
  expect([x, w, h]).toEqual([0, 200, 100]);
  expect(draw.to).toEqual([0, 0, 200, 100]);
  const film = canvas.pixelsOf(draw.source)!;
  // Three frames in four slots of 25 px, newest first: 0, -20, -45 dB.
  const top = film.at(50, y);
  const second = film.at(50, y + 25);
  const third = film.at(50, y + 50);
  expect(brightness(top)).toBeGreaterThan(brightness(second));
  expect(brightness(second)).toBeGreaterThan(brightness(third));
  expect(brightness(third)).toBeGreaterThan(0);
  expect(film.at(50, y + 99)).toBe('0,0,0,0');
  expect(canvas.fills.length).toBe(fills);
});

test('a scroll slides a frame in over the time frames take to come, then rests', async () => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const { canvas, frame, source } = await setup({ mode: 'scroll' });
  const left = () => canvas.draws.at(-1)!.from[0];
  // Frames 100 ms apart, 50 px a slot: a frame takes 100 ms to slide in.
  now = 100;
  source.publish(level(-20));
  await frame();
  const start = left();
  now = 150;
  await frame();
  expect(left()).toBe(start + 25);
  now = 200;
  await frame();
  expect(left()).toBe(start + 50);
  // There, it asks for no more frames until the next one comes.
  const draws = canvas.draws.length;
  now = 250;
  await frame();
  expect(canvas.draws.length).toBe(draws);
  // A frame after a pause slides in from when it comes, not at once, and at
  // the rate before the pause.
  now = 900;
  source.publish(level(-10));
  await frame();
  expect(left()).toBe(start + 50);
  now = 950;
  await frame();
  expect(left()).toBe(start + 75);
});

test('a mode other than sweep or scroll throws, naming Spectrogram', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const mode = 'roll' as unknown as 'sweep';
  await expect(
    render(
      <Spectrogram
        width={200}
        height={100}
        source={frames(level(-45))}
        mode={mode}
      />,
    ),
  ).rejects.toThrow(
    "Spectrogram takes a mode of 'sweep' or 'scroll', not \"roll\".",
  );
});
