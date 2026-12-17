import { Portal, View } from '@soundor/react';

import { usePlotSpace, usePlotUnderlay } from '../plot/controller';
import { fillBox } from '../shared/display';
import { checkMode, SpectrogramCanvas, type SpectrogramProps } from './index';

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
  /**
   * The Plot's axis that frequency follows, with its range and scale: `'x'`,
   * time running down, or `'y'`, time running across. Time ignores the
   * other axis and fills the frame.
   */
  frequencyAxis?: 'x' | 'y';
}

/**
 * A spectrogram in a Plot's frame, under its grid and series: frequency on
 * one of the Plot's axes, with its scale, and time across the frame the
 * other way, the newest row or column at the sweep's line. It takes no
 * pointer events.
 */
export function PlotSpectrogram({
  frequencyAxis = 'x',
  ...props
}: PlotSpectrogramProps) {
  if (frequencyAxis !== 'x' && frequencyAxis !== 'y')
    throw new Error(
      `Plot.Spectrogram takes a frequencyAxis of 'x' or 'y', not ${JSON.stringify(frequencyAxis)}.`,
    );
  checkMode('Plot.Spectrogram', props.mode);
  const space = usePlotSpace('Plot.Spectrogram');
  const host = usePlotUnderlay('Plot.Spectrogram');
  const across = frequencyAxis === 'x';
  const { coordinates, x, y } = space;
  const { rect } = coordinates;
  if (!(rect.width > 0 && rect.height > 0)) return null;
  // The frequencies at the frame's edges, past the axis's ends where a safe
  // zone insets it: each column (or row) is where the Plot maps its
  // frequency. Rounded, so that a render with the same frame keeps the
  // history.
  const edge = (px: number) =>
    Number((across ? coordinates.x : coordinates.y).invert(px).toPrecision(9));
  const frequencyRange = across
    ? ([edge(rect.left), edge(rect.left + rect.width)] as const)
    : ([edge(rect.top + rect.height), edge(rect.top)] as const);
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
          frequencyScale={(across ? x.scale : y.scale) ?? 'linear'}
          orientation={across ? 'vertical' : 'horizontal'}
          style={{ ...fillBox, pointerEvents: 'none' }}
        />
      </View>
    </Portal>
  );
}
