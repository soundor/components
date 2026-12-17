import { Canvas, View, type StyleProp } from '@soundor/react';
import { useLayoutEffect, useMemo, useRef } from 'react';

import type { PlotSource } from '../../chart/series';
import { clamp, type Domain, type ValueScale } from '../../internal/scale';
import { useComponent, useTheme, type StyleProps } from '../../theme';
import { fillBox, useCanvasBox, useDrawing } from '../shared/display';
import { createFilm } from './film';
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

/** Slots a scroll keeps past those it shows. */
const spare = 2;

/**
 * A scroll's position, in frames, the newest's end at `total`: it moves on
 * at the rate frames arrive, so a frame slides in over about as long as the
 * next takes to come, whenever the display is drawn.
 */
function createMotion() {
  let shown = 0;
  let drawn = 0;
  let pushed = -Infinity;
  /** How long frames take to arrive, on average (ms); 0 until known. */
  let interval = 0;
  return {
    /**
     * Times a frame's arrival, `total` frames before it. Where the scroll
     * had caught up, it moves on from now: the time it waited is not motion.
     */
    arrived(now: number, total: number) {
      const gap = now - pushed;
      // Not after a pause: a source that stops and starts is no slower.
      if (gap > 0 && gap < 500)
        interval = interval ? interval * 0.8 + gap * 0.2 : gap;
      pushed = now;
      if (shown >= total) drawn = now;
    },
    /**
     * Where the scroll is now: on from where it was, up to the newest frame
     * and never more than the spare slots behind it. Until a rate is known,
     * at the newest frame.
     */
    advance(total: number, now: number) {
      const since = Math.max(0, now - drawn);
      drawn = now;
      const moved = interval
        ? shown + since / Math.min(250, Math.max(4, interval))
        : total;
      shown = Math.min(total, Math.max(total - spare, moved));
      return shown;
    },
  };
}

/** `value` within `[0, length)`. */
function wrap(value: number, length: number) {
  return ((value % length) + length) % length;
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
  const scroll = mode === 'scroll';
  // A scroll keeps two slots more than it shows: the frame sliding in and the
  // one sliding out are both partly on screen.
  const slots = scroll ? capacity + spare : capacity;
  const history = useMemo(
    () => createHistory(slots, resolution, [low, high], frequencyScale),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- source and resetKey identify a new sweep
    [slots, resolution, low, high, frequencyScale, source, resetKey],
  );
  const texture = useMemo(
    () =>
      createTexture(
        slots,
        resolution,
        orientation,
        // Down a scroll, newest first: the slots in reverse.
        scroll && orientation === 'vertical',
      ),
    // A new history is a new picture, as is a new orientation or mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, orientation, scroll],
  );
  const film = useMemo(
    () => (scroll ? createFilm(texture, slots, capacity, orientation) : null),
    [texture, slots, capacity, orientation, scroll],
  );
  /** Where a scroll is: in frames, moving at the rate they arrive. */
  const motion = useMemo(
    () => createMotion(),
    // A new history starts again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history],
  );
  /** Draws again: while a scroll is still sliding toward its newest frame. */
  const again = useRef<() => void>(() => {});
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
    const first = (history.next + slots - count) % slots;
    for (let i = 0; i < count; i++) {
      const slot = (first + i) % slots;
      texture.write(slot, history.values, slot * resolution);
    }
    if (count === slots || first + count > slots) {
      texture.put(0, slots - 1);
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
    if (!film?.ready) return;
    // The slots at the display's size, painted once each: all of them for a
    // new size or colours, else only those written since the last frame.
    const reversed = !horizontal;
    if (film.fit(timePixels, across) || recolour)
      for (let i = 0; i < slots; i++) film.paint(i);
    else
      for (let i = 0; i < count; i++) {
        const slot = (first + i) % slots;
        film.paint(reversed ? slots - 1 - slot : slot);
      }
    const shown = motion.advance(history.total, performance.now());
    if (shown < history.total) again.current();
    // Where the window starts, in the picture's slots: the oldest shown at
    // the left, or, down the reversed picture, the newest at the top. It runs
    // on into the second run, and is copied unscaled at a whole pixel.
    const from = film.pixelAt(
      horizontal ? wrap(shown - capacity, slots) : wrap(-shown, slots),
    );
    if (horizontal)
      ctx.drawImage(
        film.node,
        from,
        0,
        timePixels,
        across,
        0,
        0,
        timePixels,
        across,
      );
    else
      ctx.drawImage(
        film.node,
        0,
        from,
        across,
        timePixels,
        0,
        0,
        across,
        timePixels,
      );
  });
  useLayoutEffect(() => {
    again.current = invalidate;
  }, [invalidate]);
  useLayoutEffect(() => {
    const append = () => {
      const frame = source.get();
      if (!frame) return;
      const before = history.total;
      history.push(frame);
      // A frame refused (no range, say) is not timed.
      if (history.total > before) motion.arrived(performance.now(), before);
      invalidate();
    };
    const unsubscribe = source.subscribe(append);
    append();
    return unsubscribe;
  }, [source, history, motion, invalidate]);
  return (
    <Canvas
      ref={box.node}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={style}
    />
  );
}
