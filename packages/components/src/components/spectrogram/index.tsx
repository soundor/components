import { Canvas, View, type StyleProp } from '@soundor/react';
import { useLayoutEffect, useMemo, useRef } from 'react';

import type { PlotSource } from '../../chart/series';
import { clamp, type Domain, type ValueScale } from '../../internal/scale';
import { useComponent, useTheme, type StyleProps } from '../../theme';
import { fillBox, useCanvasBox, useDrawing } from '../shared/display';
import { createHistory, type SpectrumFrame } from './history';
import { createTexture, paletteOf, type SpectrogramTexture } from './texture';

export type { SpectrumFrame } from './history';

export interface SpectrogramProps extends StyleProps<'Spectrogram'> {
  width: number;
  height: number;
  source: PlotSource<SpectrumFrame>;
  frequencyRange?: Domain;
  frequencyScale?: 'linear' | 'log';
  amplitudeRange?: Domain;
  /** Number of columns or rows in the sweep (1–1024). */
  historyLength?: number;
  /** Number of displayed frequency samples (2–512). */
  bins?: number;
  /** Direction of time, with the oldest data overwritten on wrap. */
  orientation?: 'horizontal' | 'vertical';
  /** Called on a fixed palette of normalized values, not per pixel. */
  colorMap?: (fraction: number) => string;
  /** Change this key to clear accumulated frames. */
  resetKey?: string | number;
  accessibilityLabel?: string;
}

/** A bounded, incremental display of precomputed spectrum frames. */
export function Spectrogram({
  width,
  height,
  frequencyRange = [20, 20000],
  frequencyScale = 'log',
  orientation = 'horizontal',
  style,
  styles,
  ...props
}: SpectrogramProps) {
  const { theme, slot } = useComponent('Spectrogram', { style, styles });
  return (
    <View
      style={slot('root', {
        width,
        height,
        overflow: 'hidden',
        borderRadius: theme.radius.radiusLg,
        backgroundColor: theme.color.display,
      })}
    >
      <SpectrogramCanvas
        {...props}
        width={width}
        height={height}
        frequencyRange={frequencyRange}
        frequencyScale={frequencyScale}
        orientation={orientation}
        style={slot('canvas', { ...fillBox, pointerEvents: 'none' })}
      />
    </View>
  );
}

/** What a spectrogram's canvas takes: its own, or a Plot's frame and axis. */
export interface SpectrogramCanvasProps extends Omit<
  SpectrogramProps,
  'frequencyRange' | 'frequencyScale' | 'orientation' | 'style' | 'styles'
> {
  frequencyRange: Domain;
  frequencyScale: ValueScale;
  orientation: 'horizontal' | 'vertical';
  style: StyleProp;
}

/**
 * The sweep: its history and its canvas, drawn incrementally. The
 * standalone Spectrogram lays it in its own box, Plot.Spectrogram in the
 * Plot's frame.
 */
export function SpectrogramCanvas({
  width,
  height,
  source,
  frequencyRange,
  frequencyScale,
  amplitudeRange = [-90, 0],
  historyLength = 192,
  bins = 96,
  orientation,
  colorMap,
  resetKey,
  accessibilityLabel = 'Spectrogram',
  style,
}: SpectrogramCanvasProps) {
  const theme = useTheme();
  const box = useCanvasBox(width, height);
  const [low, high] = frequencyRange;
  const [floor, ceiling] = amplitudeRange;
  const capacity = clamp(Math.floor(historyLength) || 1, 1, 1024);
  const resolution = clamp(Math.floor(bins) || 2, 2, 512);
  const history = useMemo(
    () => createHistory(capacity, resolution, [low, high], frequencyScale),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- source and resetKey identify a new sweep
    [capacity, resolution, low, high, frequencyScale, source, resetKey],
  );
  const texture = useMemo(
    () => createTexture(capacity, resolution, orientation),
    // A new history is a new picture, as is a new orientation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, orientation],
  );
  const palette = useMemo(
    () => paletteOf(colorMap, theme.color.lime, theme.color.display),
    [colorMap, theme.color.lime, theme.color.display],
  );
  /** What the picture was last coloured with: a change colours it all again. */
  const coloured = useRef<{
    texture: SpectrogramTexture;
    palette: Uint32Array;
    floor: number;
    ceiling: number;
  } | null>(null);
  const invalidate = useDrawing(box, (ctx) => {
    if (!texture.ready) return;
    const last = coloured.current;
    const recolour =
      last?.texture !== texture ||
      last.palette !== palette ||
      last.floor !== floor ||
      last.ceiling !== ceiling;
    if (recolour) {
      texture.colour(palette, [floor, ceiling]);
      coloured.current = { texture, palette, floor, ceiling };
    }
    // Only the slots written since the last frame, or all of them.
    const count = recolour ? history.size : history.pending;
    const first = (history.next + capacity - count) % capacity;
    for (let i = 0; i < count; i++) {
      const slot = (first + i) % capacity;
      texture.write(slot, history.values, slot * resolution);
    }
    if (count === capacity || first + count > capacity) {
      texture.put(0, capacity - 1);
    } else if (count > 0) {
      texture.put(first, first + count - 1);
    }
    history.markDrawn();
    if (!history.size) return;
    const { width: w, height: h } = box;
    const horizontal = orientation === 'horizontal';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      texture.node,
      0,
      0,
      texture.width,
      texture.height,
      0,
      0,
      w,
      h,
    );
    // The line: the next slot, in whole device pixels.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const timePixels = horizontal ? box.canvas.width : box.canvas.height;
    const across = horizontal ? box.canvas.height : box.canvas.width;
    const a = Math.round((history.next * timePixels) / capacity);
    const b = Math.round(((history.next + 1) * timePixels) / capacity);
    ctx.fillStyle = theme.color.displayAxis;
    if (horizontal) ctx.fillRect(a, 0, b - a, across);
    else ctx.fillRect(0, a, across, b - a);
  });
  useLayoutEffect(() => {
    const append = () => {
      const frame = source.get();
      if (!frame) return;
      history.push(frame);
      invalidate();
    };
    const unsubscribe = source.subscribe(append);
    append();
    return unsubscribe;
  }, [source, history, invalidate]);
  return (
    <Canvas
      ref={box.node}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={style}
    />
  );
}
