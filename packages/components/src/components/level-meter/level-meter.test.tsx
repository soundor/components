import {
  act,
  advanceTime,
  render,
  screen,
  userEvent,
} from '@soundor/testing-library/react';
import { Profiler } from 'react';
import { afterEach, expect, test, vi } from 'vitest';

import { LevelMeter, type LevelMeterSourceLevels } from '../../index';
import { defaultTheme } from '../../theme';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('meter exposes dB and latches its clip status until pressed', async () => {
  const app = await render(<LevelMeter label="Output" value={-4} />);
  const clip = screen.getByRole('togglebutton', {
    name: 'Output clip',
  });
  await app.rerender(<LevelMeter label="Output" value={1} />);
  await app.rerender(<LevelMeter label="Output" value={-8} />);
  expect(clip).toBeChecked();
  expect(
    screen.getByRole('progressbar', { name: 'Output' }).accessibility.value
      ?.text,
  ).toBe('−8.0 dB');
  await userEvent.setup().click(clip);
  expect(clip.accessibility.state?.checked).toBe(false);
});

test('names stereo channels and their clip resets independently', async () => {
  await render(
    <LevelMeter
      label="Output level"
      value={[1, 2]}
      channelLabels={['left', 'right']}
      clipResetLabel={(channel) => `Reset output clip, ${channel}`}
    />,
  );
  expect(
    screen.getByRole('progressbar', { name: 'Output level, left' }),
  ).toBeDefined();
  expect(
    screen.getByRole('progressbar', { name: 'Output level, right' }),
  ).toBeDefined();
  const left = screen.getByRole('togglebutton', {
    name: 'Reset output clip, left',
  });
  const right = screen.getByRole('togglebutton', {
    name: 'Reset output clip, right',
  });
  expect(left).toBeChecked();
  await userEvent.setup().click(left);
  expect(left.accessibility.state?.checked).toBe(false);
  expect(right).toBeChecked();
});

test('uses numbered names for channels without a supplied name', async () => {
  const app = await render(<LevelMeter label="Output" value={[-4, -8]} />);
  expect(
    screen.getByRole('progressbar', { name: 'Output, channel 1' }),
  ).toBeDefined();
  expect(
    screen.getByRole('togglebutton', {
      name: 'Output clip, channel 1',
    }),
  ).toBeDefined();

  await app.rerender(
    <LevelMeter label="Output" value={[-4, -8]} channelLabels={['left']} />,
  );
  expect(
    screen.getByRole('progressbar', { name: 'Output, channel 2' }),
  ).toBeDefined();
  expect(
    screen.getByRole('togglebutton', {
      name: 'Output clip, left',
    }),
  ).toBeDefined();
  expect(
    screen.getByRole('togglebutton', {
      name: 'Output clip, channel 2',
    }),
  ).toBeDefined();
});

test('formats the clip-reset name on an unnamed mono meter', async () => {
  await render(
    <LevelMeter
      label="Output"
      value={-4}
      clipResetLabel={(channel) =>
        channel === undefined
          ? 'Reset output clip'
          : `Reset output clip, ${channel}`
      }
    />,
  );
  expect(screen.getByRole('progressbar', { name: 'Output' })).toBeDefined();
  expect(
    screen.getByRole('togglebutton', { name: 'Reset output clip' }),
  ).toBeDefined();
});

function levelSource(initial: LevelMeterSourceLevels) {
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
    publish(next: LevelMeterSourceLevels) {
      current = next;
      for (const listener of listeners) listener();
    },
    listeners,
  };
}

/** How far up its track a channel's green segment reaches, in pixels. */
function greenHeight(name: string) {
  const track = screen.getByRole('progressbar', { name });
  const green = track.children.find(
    (bar) =>
      bar.style.backgroundColor === defaultTheme.color.displayPositive &&
      bar.style.display !== 'none',
  );
  return Number(green?.style.height ?? 0);
}

test('a live source draws its levels and tells them, with no React render', async () => {
  const source = levelSource([-60, -60]);
  const renders = vi.fn();
  await render(
    <Profiler id="meter" onRender={renders}>
      <LevelMeter
        label="Output"
        source={source}
        channelLabels={['left', 'right']}
        fallRate={0}
        length={120}
      />
    </Profiler>,
  );
  const left = screen.getByRole('progressbar', { name: 'Output, left' });
  expect(left.accessibility.value?.text).toBe('−60.0 dB');
  renders.mockClear();
  source.publish([-24, -12]);
  await advanceTime(20);
  expect(renders).not.toHaveBeenCalled();
  expect(left.accessibility.value?.text).toBe('−24.0 dB');
  expect(
    screen.getByRole('progressbar', { name: 'Output, right' }).accessibility
      .value?.now,
  ).toBe(-12);
  // −24 dB is 36 of the 66 dB above −60: 36 / 66 of 120 px, and a pixel past the end.
  expect(greenHeight('Output, left')).toBe(Math.round((36 / 66) * 120) + 1);
});

test('a live source latches the clip, which a press clears', async () => {
  const source = levelSource(-12);
  await render(<LevelMeter label="Output" source={source} />);
  const clip = screen.getByRole('togglebutton', { name: 'Output clip' });
  expect(clip.accessibility.state?.checked).toBe(false);
  await act(() => source.publish(2));
  await act(() => source.publish(-20));
  expect(clip).toBeChecked();
  await userEvent.setup().click(clip);
  expect(clip.accessibility.state?.checked).toBe(false);
});

test('a live source sets the channels, and a change in their number renders', async () => {
  const source = levelSource(-12);
  await render(<LevelMeter label="Output" source={source} />);
  expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  await act(() => source.publish([-12, -18]));
  expect(
    screen.getByRole('progressbar', { name: 'Output, channel 2' }).accessibility
      .value?.text,
  ).toBe('−18.0 dB');
});

test('a meter takes a value or a source, not both', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const both = { value: -6, source: levelSource(-6) };
  await expect(
    render(
      <LevelMeter label="Output" {...(both as unknown as { value: number })} />,
    ),
  ).rejects.toThrow('LevelMeter takes a value or a source, not both.');
});

/** Where a channel's peak tick is, as a fraction of its track. */
function peakAt(name: string) {
  const track = screen.getByRole('progressbar', { name });
  const tick = track.children.find(
    (bar) => bar.style.backgroundColor === defaultTheme.color.displayText,
  );
  return tick && parseFloat(String(tick.style.bottom)) / 100;
}

test('with rms, the bar is the RMS level and the tick the peak', async () => {
  await render(
    <LevelMeter
      label="Output"
      value={-6}
      rms={-18}
      fallRate={0}
      length={132}
    />,
  );
  const meter = screen.getByRole('progressbar', { name: 'Output' });
  expect(meter.accessibility.value?.now).toBe(-18);
  expect(meter.accessibility.value?.text).toBe('−18.0 dB RMS, peak −6.0 dB');
  // −18 dB is 42 of the 66 dB above −60: 84 of 132 px, the green up to −6.
  expect(greenHeight('Output')).toBe(85);
  expect(peakAt('Output')).toBeCloseTo(54 / 66);
});

test('without rms, the bar and the tick are the value, as before', async () => {
  await render(
    <LevelMeter label="Output" value={-18} fallRate={0} length={132} />,
  );
  expect(greenHeight('Output')).toBe(85);
  expect(peakAt('Output')).toBeCloseTo(42 / 66);
  expect(
    screen.getByRole('progressbar', { name: 'Output' }).accessibility.value
      ?.text,
  ).toBe('−18.0 dB');
});

test('per-channel rms goes with each channel', async () => {
  await render(
    <LevelMeter
      label="Output"
      value={[-6, -12]}
      rms={[-18, -30]}
      channelLabels={['left', 'right']}
      fallRate={0}
    />,
  );
  expect(
    screen.getByRole('progressbar', { name: 'Output, right' }).accessibility
      .value?.text,
  ).toBe('−30.0 dB RMS, peak −12.0 dB');
});

test('a kept clip shows as given, latches nothing, and a press reports its channel', async () => {
  const onClipReset = vi.fn<(channel: number) => void>();
  const user = userEvent.setup();
  const app = await render(
    <LevelMeter
      label="Output"
      value={[-12, -12]}
      channelLabels={['left', 'right']}
      clipped={[true, false]}
      onClipReset={onClipReset}
    />,
  );
  const left = screen.getByRole('togglebutton', { name: 'Output clip, left' });
  const right = screen.getByRole('togglebutton', {
    name: 'Output clip, right',
  });
  expect(left).toBeChecked();
  expect(right.accessibility.state?.checked).toBe(false);
  // Over the clip level: not latched here, the app says.
  await app.rerender(
    <LevelMeter
      label="Output"
      value={[-12, 3]}
      channelLabels={['left', 'right']}
      clipped={[true, false]}
      onClipReset={onClipReset}
    />,
  );
  expect(right.accessibility.state?.checked).toBe(false);
  await user.click(left);
  expect(onClipReset).toHaveBeenCalledExactlyOnceWith(0);
  // Still lit until the app clears it.
  expect(left).toBeChecked();
  await app.rerender(
    <LevelMeter
      label="Output"
      value={[-12, -12]}
      channelLabels={['left', 'right']}
      clipped={false}
      onClipReset={onClipReset}
    />,
  );
  expect(left.accessibility.state?.checked).toBe(false);
});

test('without clipped, the meter latches as before and still reports a reset', async () => {
  const onClipReset = vi.fn<(channel: number) => void>();
  const app = await render(
    <LevelMeter label="Output" value={-12} onClipReset={onClipReset} />,
  );
  await app.rerender(
    <LevelMeter label="Output" value={2} onClipReset={onClipReset} />,
  );
  const clip = screen.getByRole('togglebutton', { name: 'Output clip' });
  expect(clip).toBeChecked();
  await userEvent.setup().click(clip);
  expect(clip.accessibility.state?.checked).toBe(false);
  expect(onClipReset).toHaveBeenCalledExactlyOnceWith(0);
});

test('a live meter takes a kept clip too', async () => {
  const source = levelSource(-12);
  await render(<LevelMeter label="Output" source={source} clipped />);
  expect(
    screen.getByRole('togglebutton', { name: 'Output clip' }),
  ).toBeChecked();
});

test('rms goes with a value, not a source', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const both = { source: levelSource(-6), rms: -12 };
  await expect(
    render(
      <LevelMeter
        label="Output"
        {...(both as unknown as { source: ReturnType<typeof levelSource> })}
      />,
    ),
  ).rejects.toThrow(
    'LevelMeter takes rms with a value; a source gives it as { peak, rms }.',
  );
});

test('a live source gives a peak and an RMS level: the bar is the RMS, the tick the peak', async () => {
  const source = levelSource(-60);
  const renders = vi.fn();
  await render(
    <Profiler id="meter" onRender={renders}>
      <LevelMeter label="Output" source={source} fallRate={0} length={132} />
    </Profiler>,
  );
  renders.mockClear();
  source.publish({ peak: -6, rms: -18 });
  await advanceTime(20);
  expect(renders).not.toHaveBeenCalled();
  const meter = screen.getByRole('progressbar', { name: 'Output' });
  expect(meter.accessibility.value?.now).toBe(-18);
  expect(meter.accessibility.value?.text).toBe('−18.0 dB RMS, peak −6.0 dB');
  // As with value and rms: 84 of 132 px, and the tick at −6.
  expect(greenHeight('Output')).toBe(85);
  expect(peakAt('Output')).toBeCloseTo(54 / 66);
});

/** Frames by hand: `frame(ms)` moves the clock and runs what is waiting. */
function frameClock() {
  let now = 0;
  let waiting = new Map<number, (time: number) => void>();
  let id = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) => {
    waiting.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => {
    waiting.delete(handle);
  });
  return async (milliseconds: number) => {
    for (let t = 0; t < milliseconds; t += 50) {
      now += 50;
      const run = waiting;
      waiting = new Map();
      await act(() => run.forEach((callback) => callback(now)));
    }
  };
}

test('a live peak holds over the RMS bar, then falls to it', async () => {
  const frame = frameClock();
  const source = levelSource({ peak: -6, rms: -18 });
  await render(
    <LevelMeter label="Output" source={source} fallRate={0} peakHold={1} />,
  );
  await act(() => source.publish({ peak: -30, rms: -36 }));
  await frame(500);
  expect(peakAt('Output')).toBeCloseTo(54 / 66);
  await frame(600);
  expect(peakAt('Output')).toBeCloseTo(30 / 66);
});

test('a live peak and RMS level go with each channel, counted by the peaks', async () => {
  const source = levelSource({ peak: [-6, -12], rms: [-18, -30] });
  await render(
    <LevelMeter
      label="Output"
      source={source}
      channelLabels={['left', 'right']}
      fallRate={0}
    />,
  );
  expect(screen.getAllByRole('progressbar')).toHaveLength(2);
  expect(
    screen.getByRole('progressbar', { name: 'Output, right' }).accessibility
      .value?.text,
  ).toBe('−30.0 dB RMS, peak −12.0 dB');
});

test('a live peak latches the clip, though the RMS level is under it', async () => {
  const source = levelSource({ peak: -12, rms: -20 });
  await render(<LevelMeter label="Output" source={source} />);
  const clip = screen.getByRole('togglebutton', { name: 'Output clip' });
  expect(clip.accessibility.state?.checked).toBe(false);
  await act(() => source.publish({ peak: 1, rms: -10 }));
  expect(clip).toBeChecked();
});

test('a live source can give levels again after a peak and RMS level', async () => {
  const source = levelSource({ peak: -6, rms: -18 });
  await render(<LevelMeter label="Output" source={source} fallRate={0} />);
  await act(() => source.publish(-24));
  await advanceTime(20);
  expect(
    screen.getByRole('progressbar', { name: 'Output' }).accessibility.value
      ?.text,
  ).toBe('−24.0 dB');
});
