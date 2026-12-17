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
  /**
   * How time moves: `'sweep'` (the default) writes each frame at a line that
   * moves along and wraps, over the oldest; `'scroll'` keeps the newest frame
   * at one edge, the top or the right, and moves the history away from it.
   */
  mode?: 'sweep' | 'scroll';
  /** Called on a fixed palette of normalized values, not per pixel. */
  colorMap?: (fraction: number) => string;
  /** Change this key to clear accumulated frames. */
  resetKey?: string | number;
  accessibilityLabel?: string;
}

/** A bounded, incremental display of precomputed spectrum frames. */
/** Throws where `mode` is neither of the two, naming the part. */
export function checkMode(part: string, mode: unknown) {
  if (mode !== undefined && mode !== 'sweep' && mode !== 'scroll')
    throw new Error(
      `${part} takes a mode of 'sweep' or 'scroll', not ${JSON.stringify(mode)}.`,
    );
}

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
  checkMode('Spectrogram', props.mode);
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
  mode = 'sweep',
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
  const scroll = mode === 'scroll';
  const texture = useMemo(
    () =>
      createTexture(
        capacity,
        resolution,
        orientation,
        // Down a scroll, newest first: the slots in reverse.
        scroll && orientation === 'vertical',
      ),
    // A new history is a new picture, as is a new orientation or mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, orientation, scroll],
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
    const horizontal = orientation === 'horizontal';
    ctx.imageSmoothingEnabled = false;
    // In whole device pixels, so that strips and the line meet without seams.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const timePixels = horizontal ? box.canvas.width : box.canvas.height;
    const across = horizontal ? box.canvas.height : box.canvas.width;
    const at = (slots: number) => Math.round((slots * timePixels) / capacity);
    /** Draws the picture's slots `from` to `to` (exclusive) at time pixels `a` to `b`. */
    const strip = (from: number, to: number, a: number, b: number) => {
      if (to <= from || b <= a) return;
      if (horizontal)
        ctx.drawImage(
          texture.node,
          from,
          0,
          to - from,
          texture.height,
          a,
          0,
          b - a,
          across,
        );
      else
        ctx.drawImage(
          texture.node,
          0,
          from,
          texture.width,
          to - from,
          0,
          a,
          across,
          b - a,
        );
    };
    if (!scroll) {
      strip(0, capacity, 0, timePixels);
      // The line: the next slot.
      ctx.fillStyle = theme.color.displayAxis;
      const a = at(history.next);
      const b = at(history.next + 1);
      if (horizontal) ctx.fillRect(a, 0, b - a, across);
      else ctx.fillRect(0, a, across, b - a);
      return;
    }
    if (horizontal) {
      // Oldest to newest, left to right: the slots from the next one, then
      // those before it, the newest at the right edge.
      const older = capacity - history.next;
      strip(history.next, capacity, 0, at(older));
      strip(0, history.next, at(older), timePixels);
    } else {
      // Newest to oldest, top to bottom: the reversed picture's rows from the
      // newest slot's down, then those above it.
      const newest = capacity - 1 - ((history.next + capacity - 1) % capacity);
      strip(newest, capacity, 0, at(capacity - newest));
      strip(0, newest, at(capacity - newest), timePixels);
    }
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
