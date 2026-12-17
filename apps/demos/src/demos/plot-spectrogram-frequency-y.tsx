import { Plot, formatters } from '@soundor/components';
import { useEffect, useState } from 'react';

import { simulate } from './plot-spectrogram';

export default function Demo() {
  const [simulation] = useState(simulate);
  useEffect(() => {
    let t = 0;
    const timer = setInterval(() => simulation.step((t += 0.03)), 33);
    return () => clearInterval(timer);
  }, [simulation]);
  return (
    <Plot
      width={440}
      height={260}
      title="Frequency up, time across"
      note="Simulated data"
    >
      <Plot.XAxis domain={[0, 1]} hidden />
      <Plot.YAxis
        domain={[20, 20_000]}
        scale="log"
        ticks="decades"
        format={formatters.frequency}
      />
      <Plot.Spectrogram source={simulation.source} frequencyAxis="y" />
      <Plot.Grid />
      <Plot.HorizontalLine value={1000} label="1 kHz" dash={[3, 3]} />
    </Plot>
  );
}
