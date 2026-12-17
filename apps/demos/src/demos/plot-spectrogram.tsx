import {
  Plot,
  formatters,
  type PlotSource,
  type SpectrumFrame,
} from '@soundor/components';
import { useEffect, useState } from 'react';

/** A sweeping tone and its harmonics, in 512 bins to 24 kHz. */
export function simulate() {
  const values = new Float32Array(512).fill(-90);
  const frame: SpectrumFrame = { values, frequencyRange: [0, 24_000] };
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
      for (let i = 1; i < values.length; i++) {
        const harmonic = (24_000 * i) / (values.length - 1) / pitch;
        values[i] =
          -83 +
          (66 * Math.exp(-((harmonic - Math.round(harmonic)) ** 2) * 64)) /
            Math.max(1, harmonic ** 0.55);
      }
      for (const listener of listeners) listener();
    },
  };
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
      <Plot.Line
        label="Response"
        points={[
          [20, cutoff.db],
          [cutoff.hz / 2, cutoff.db],
          [cutoff.hz, cutoff.db - 3],
          [Math.min(20_000, cutoff.hz * 4), cutoff.db - 24],
          [20_000, cutoff.db - 24],
        ]}
      />
      <Plot.Marker
        x={cutoff.hz}
        y={cutoff.db - 3}
        accessibilityLabel="Cutoff"
        onMove={([hz, db]) => setCutoff({ hz, db: db + 3 })}
      />
    </Plot>
  );
}
