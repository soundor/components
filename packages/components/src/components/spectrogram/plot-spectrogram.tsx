import { Portal, View } from '@soundor/react';

import { usePlotSpace, usePlotUnderlay } from '../plot/controller';
import { fillBox } from '../shared/display';
import { SpectrogramCanvas, type SpectrogramProps } from './index';

export interface PlotSpectrogramProps extends Omit<
  SpectrogramProps,
  | 'width'
  | 'height'
  | 'frequencyRange'
  | 'frequencyScale'
  | 'orientation'
  | 'style'
  | 'styles'
> {
  /** The x axis whose frequencies it follows: the Plot's own by default. */
  xAxis?: string;
}

/**
 * A spectrogram in a Plot's frame, under its grid and series: frequency
 * across, on the Plot's x axis and its scale, and time down, the newest row
 * at the sweep's line. It takes no pointer events.
 */
export function PlotSpectrogram({ xAxis, ...props }: PlotSpectrogramProps) {
  const space = usePlotSpace('Plot.Spectrogram');
  const host = usePlotUnderlay('Plot.Spectrogram');
  const axis = space.resolve({ xAxis });
  if (!axis) return null;
  const { rect, x } = axis.coordinates;
  if (!(rect.width > 0 && rect.height > 0)) return null;
  // The frequencies at the frame's edges, past the axis's ends where a safe
  // zone insets it: each column is where the Plot maps its frequency. Rounded,
  // so that a render with the same frame keeps the history.
  const edge = (px: number) => Number(x.invert(px).toPrecision(9));
  const frequencyRange = [
    edge(rect.left),
    edge(rect.left + rect.width),
  ] as const;
  return (
    <Portal host={host}>
      <View
        accessible={false}
        style={{
          position: 'absolute',
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          pointerEvents: 'none',
        }}
      >
        <SpectrogramCanvas
          {...props}
          width={rect.width}
          height={rect.height}
          frequencyRange={frequencyRange}
          frequencyScale={axis.x.scale ?? 'linear'}
          orientation="vertical"
          style={{ ...fillBox, pointerEvents: 'none' }}
        />
      </View>
    </Portal>
  );
}
