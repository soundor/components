import { PlotFrequencyKeyboard } from '../frequency-keyboard';
import { PlotSpectrogram } from '../spectrogram/plot-spectrogram';
import { parts } from './parts';
import { PlotRoot } from './plot';

/**
 * A canvas chart for responses and measurements: `<Plot>` and its parts,
 * `Plot.XAxis`, `Plot.Line`, `Plot.Marker` and the rest.
 */
export const Plot = Object.assign(PlotRoot, parts, {
  FrequencyKeyboard: PlotFrequencyKeyboard,
  Spectrogram: PlotSpectrogram,
});

export type { PlotAxis, PlotProps, PlotSafeZone } from './plot';
export type { PlotSpectrogramProps } from '../spectrogram/plot-spectrogram';
export type { PlotAxisReference } from './controller';
export type { PlotSelection, PlotGroupDrag } from './selection';
export type {
  PlotBackgroundProps,
  PlotBackgroundEvent,
  PlotBackgroundDragEvent,
} from './background';
export {
  usePlotCoordinates,
  type PlotAreaProps,
  type PlotAxisProps,
  type PlotBandProps,
  type PlotBarsProps,
  type PlotGuideProps,
  type PlotLineProps,
  type PlotMarkerProps,
  type PlotMarkerState,
  type PlotPointsProps,
  type PlotSeriesSamples,
  type PlotStepsProps,
} from './parts';
