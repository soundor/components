import { LevelMeter } from '@soundor/components';
import { useEffect, useState } from 'react';

export default function Demo() {
  const [peak, setPeak] = useState<[number, number]>([-12, -14]);
  const [rms, setRms] = useState<[number, number]>([-24, -26]);
  // As a processor keeps it: lit from the first clip until reset.
  const [clipped, setClipped] = useState<[boolean, boolean]>([false, false]);
  useEffect(() => {
    let t = 0;
    const timer = setInterval(() => {
      t += 0.14;
      const hit = Math.max(0, Math.sin(t * 2)) ** 4;
      const next: [number, number] = [
        -18 + hit * 19 + (Math.random() - 0.5) * 3,
        -20 + hit * 16 + (Math.random() - 0.5) * 3,
      ];
      setPeak(next);
      setRms([next[0] - 10 - hit * 4, next[1] - 10 - hit * 4]);
      setClipped(([left, right]) => [
        left || next[0] >= 0,
        right || next[1] >= 0,
      ]);
    }, 50);
    return () => clearInterval(timer);
  }, []);
  return (
    <LevelMeter
      label="Master"
      value={peak}
      rms={rms}
      clipped={clipped}
      onClipReset={(channel) =>
        setClipped(([left, right]) =>
          channel === 0 ? [false, right] : [left, false],
        )
      }
      channelLabels={['left', 'right']}
      ticks={[-48, -36, -24, -12, -6, 0]}
      peakHold={1.5}
      fallRate={18}
      length={190}
    />
  );
}
