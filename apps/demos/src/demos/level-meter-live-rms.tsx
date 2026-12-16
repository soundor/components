import {
  LevelMeter,
  type LevelMeterPeakAndRms,
  type PlotSource,
} from '@soundor/components';
import { useEffect, useState } from 'react';

/**
 * Peak and RMS levels published together, as a processor measures them from
 * the same block, read by the meter without React.
 */
function createLevels(): PlotSource<LevelMeterPeakAndRms> & {
  publish(levels: LevelMeterPeakAndRms): void;
} {
  let current: LevelMeterPeakAndRms = { peak: [-60, -60], rms: [-60, -60] };
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    publish(levels) {
      current = levels;
      for (const listener of listeners) listener();
    },
  };
}

export default function Demo() {
  const [levels] = useState(createLevels);
  useEffect(() => {
    let t = 0;
    const timer = setInterval(() => {
      t += 0.14;
      const hit = Math.max(0, Math.sin(t * 2)) ** 4;
      const peak = [
        -18 + hit * 17 + (Math.random() - 0.5) * 3,
        -20 + hit * 15 + (Math.random() - 0.5) * 3,
      ];
      levels.publish({ peak, rms: peak.map((p) => p - 10 - hit * 4) });
    }, 50);
    return () => clearInterval(timer);
  }, [levels]);
  return (
    <LevelMeter
      label="Master"
      source={levels}
      channelLabels={['left', 'right']}
      ticks={[-48, -36, -24, -12, -6, 0]}
      peakHold={1.5}
      fallRate={18}
      length={190}
    />
  );
}
