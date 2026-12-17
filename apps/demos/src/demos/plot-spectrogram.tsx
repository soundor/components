import {
  Plot,
  formatters,
  type PlotSource,
  type SpectrumFrame,
} from '@soundor/components';
import { useEffect, useState } from 'react';

/** The simulated frame's bins, equally spaced in octaves from 10 Hz to 24 kHz. */
const BINS = 512;
const LOW = 10;
const HIGH = 24_000;
const frequencies = Float32Array.from(
  { length: BINS },
  (_, i) => LOW * (HIGH / LOW) ** (i / (BINS - 1)),
);

/**
 * A sweeping tone and its harmonics, as a plugin's processor would send them
 * for a display: already reduced to log-spaced bins (each the loudest of the
 * FFT bins it covers), with `scale: 'log'`, so every column has a bin of its
 * own. The range reaches past the axis's ends, which the frame does too where
 * the marker insets the axis.
 */
export function simulate() {
  const values = new Float32Array(BINS).fill(-90);
  const frame: SpectrumFrame = {
    values,
    frequencyRange: [LOW, HIGH],
    scale: 'log',
  };
  const listeners = new Set<() => void>();
  const source: PlotSource<SpectrumFrame> = {
    get: () => frame,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return {
    source,
    step(t: number) {
      const pitch = 45 * 18 ** ((Math.sin(t) + 1) / 2);
      for (let i = 0; i < BINS; i++) {
        const harmonic = frequencies[i]! / pitch;
        // The nearest harmonic, the fundamental at least: nothing below it.
        const nearest = Math.max(1, Math.round(harmonic));
        values[i] =
          -83 +
          (66 * Math.exp(-((harmonic - nearest) ** 2) * 64)) /
            Math.max(1, harmonic ** 0.55);
      }
      for (const listener of listeners) listener();
    },
  };
}

/**
 * The response through the cutoff, as sorted points (a Plot.Line takes them
 * in order of x): flat to an octave below the cutoff, 3 dB down at it, 24 dB
 * down two octaves above. A corner past an end of the axis is left out, so a
 * cutoff near an end still draws one line through it.
 */
function response(hz: number, db: number): [number, number][] {
  const below: [number, number][] = [
    [20, db],
    [hz / 2, db],
  ];
  const above: [number, number][] = [
    [hz * 4, db - 24],
    [20_000, db - 24],
  ];
  return [
    ...below.filter(([x], i) => x < hz && (i === 0 || x > below[0]![0])),
    [hz, db - 3],
    ...above.filter(([x], i) => x > hz && (i === 1 || x < 20_000)),
  ];
}

export default function Demo() {
  const [simulation] = useState(simulate);
  const [cutoff, setCutoff] = useState({ hz: 4000, db: 0 });
  useEffect(() => {
    let t = 0;
    const timer = setInterval(() => simulation.step((t += 0.03)), 33);
    return () => clearInterval(timer);
  }, [simulation]);
  return (
    <Plot
      width={440}
      height={220}
      // Room for the handles past the frame.
      safeZone
      title="Spectrogram and filter"
      note="Simulated data"
    >
      <Plot.XAxis
        domain={[20, 20_000]}
        scale="log"
        ticks="decades"
        format={formatters.frequency}
      />
      <Plot.YAxis
        domain={[-24, 12]}
        ticks={[-24, -12, 0, 12]}
        format={formatters.decibels}
      />
      <Plot.Spectrogram source={simulation.source} />
      <Plot.Grid />
      <Plot.Line label="Response" points={response(cutoff.hz, cutoff.db)} />
      <Plot.Marker
        x={cutoff.hz}
        y={cutoff.db - 3}
        accessibilityLabel="Cutoff"
        onMove={([hz, db]) =>
          setCutoff({ hz: Math.min(20_000, Math.max(20, hz)), db: db + 3 })
        }
      />
    </Plot>
  );
}
