import {
  LevelMeter,
  type LevelMeterLevels,
  type PlotSource,
} from '@soundor/components';
import { useEffect, useState } from 'react';

/** Levels published as they are measured, read by the meter without React. */
function createLevels(): PlotSource<LevelMeterLevels> & {
  publish(levels: LevelMeterLevels): void;
} {
  let current: LevelMeterLevels = [-60, -60];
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
      levels.publish([
        -30 + hit * 28 + (Math.random() - 0.5) * 4,
        -32 + hit * 26 + (Math.random() - 0.5) * 4,
      ]);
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
