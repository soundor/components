import { Canvas, Portal, View, createPortalHost } from '@soundor/react';
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { UiNode } from 'soundor:ui';

import {
  clipToViewport,
  drawAxes,
  drawGrid,
  drawMarker,
  drawSelection,
  drawSeries,
} from '../../chart/drawing';
import {
  axisTicks,
  contains,
  createCoordinates,
  edgeSlop,
  grow,
  hitTest,
  viewport,
  type Axis,
  type Coordinates,
  type Point,
} from '../../chart/geometry';
import {
  formatTickValue,
  seriesValueAt,
  type PlotSeries,
  type PlotSeriesData,
} from '../../chart/series';
import type { Domain } from '../../internal/scale';
import { useComponent, type StyleProps, type Theme } from '../../theme';
import {
  DisplayHeader,
  colorFor,
  fillBox,
  numericFont,
  position,
  useCanvasBox,
  useDrawing,
  voices,
  type DisplayCaption,
} from '../shared/display';
import {
  PlotBackground,
  type PlotBackgroundProps,
  type PlotBackgroundDragEvent,
} from './background';
import {
  ControllerContext,
  PlotController,
  SpaceContext,
  UnderlayContext,
  type SeriesLayer,
  type PlotAxisReference,
  type AxisSide,
} from './controller';
import {
  combineSelection,
  sameSelection,
  selectionOperation,
  type PlotSelection,
  type SelectionOperation,
} from './selection';

export type PlotAxis = Axis;

/** `Plot`'s `safeZone`: none, a built-in marker's, or pixels all round or per side. */
export type PlotSafeZone =
  | boolean
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

/** How far a labelled `Plot.Marker` reaches: its radius, 8, and its halo, 5. */
const markerReach = 13;
const sides = ['top', 'right', 'bottom', 'left'] as const;

/** The room on each side, in pixels; a value no type rules out throws. */
function safeZoneRoom(zone: PlotSafeZone): Record<AxisSide, number> {
  const pixels = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0;
  const each =
    typeof zone === 'boolean'
      ? zone
        ? markerReach
        : 0
      : typeof zone === 'number'
        ? zone
        : undefined;
  if (
    each === undefined
      ? zone === null ||
        typeof zone !== 'object' ||
        Object.entries(zone).some(
          ([key, value]) =>
            !(sides as readonly string[]).includes(key) ||
            (value !== undefined && !pixels(value)),
        )
      : !pixels(each)
  )
    throw new Error(
      `Plot takes a safeZone of true, false, or pixels all round or per side, not ${JSON.stringify(zone)}.`,
    );
  if (each !== undefined)
    return { top: each, right: each, bottom: each, left: each };
  const side = zone as Exclude<PlotSafeZone, boolean | number>;
  return {
    top: side.top ?? 0,
    right: side.right ?? 0,
    bottom: side.bottom ?? 0,
    left: side.left ?? 0,
  };
}

/** Pixels an axis's labels move out to clear a handle reaching `room`. */
const labelGapFor = (room: number) => Math.max(0, room - 1);

export interface PlotProps
  extends DisplayCaption, StyleProps<'Plot'>, PlotBackgroundProps {
  width: number;
  height: number;
  /**
   * What it shows: axes, a grid, series, markers, a legend and a readout
   * (`Plot.XAxis`, `Plot.Line`, `Plot.Marker`…), and components of yours
   * that render them, in any order. Series are drawn in the order they are
   * in the tree, the first at the bottom; markers and guide lines over
   * every series. Views of your own are laid over the canvas, in the plot's
   * coordinates with `usePlotCoordinates()`.
   */
  children?: ReactNode;
  /**
   * Room for handles at the ends of the axes, so that a handle dragged to
   * the frame is whole and clear of the axis labels. The data still maps to
   * the frame: an axis's labels move out past the handle, and a side with no
   * axis gets a margin as wide as it.
   *
   * `true` makes room for `Plot.Marker`'s own handle; a number is how far
   * your handles reach from their centre, in pixels (a custom `radius`, or
   * views of your own); an object gives it per side. The room is what you
   * give, never measured from the markers, so adding the first one does not
   * move the plot. `false` by default: no room.
   */
  safeZone?: PlotSafeZone;
  selection?: PlotSelection;
  accessibilityLabel?: string;
  debugId?: string;
}

/** An axis with no `Plot.XAxis` or `Plot.YAxis`: the extent of the static data. */
function fallbackDomain(
  series: Iterable<SeriesLayer>,
  name: 'x' | 'y',
): Domain {
  let lo = Infinity;
  let hi = -Infinity;
  for (const layer of series) {
    const range = layer.extent?.[name];
    if (layer[name === 'x' ? 'xAxis' : 'yAxis'] !== undefined) continue;
    if (!range) continue;
    lo = Math.min(lo, range[0]);
    hi = Math.max(hi, range[1]);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (lo === hi) return [lo - 1, hi + 1];
  return [lo, hi];
}

/** A series' colour: its own, or the theme's voices in turn. */
export function seriesColor(theme: Theme, config: PlotSeries, index: number) {
  return colorFor(theme, config.color ?? voices[index % voices.length]!);
}

/**
 * A canvas chart for responses and measurements, built from its parts:
 *
 *   <Plot width={440} height={220}>
 *     <Plot.XAxis domain={[20, 20_000]} scale="log" format={formatters.frequency} />
 *     <Plot.YAxis domain={[-24, 24]} format={formatters.decibels} />
 *     <Plot.Grid />
 *     <Plot.Area source={spectrum} opacity={0.4} />
 *     <Plot.Line points={response} />
 *     <Plot.Marker x={band.hz} y={band.db} onMove={moveBand} />
 *     <Plot.Readout />
 *   </Plot>
 *
 * Every series, guide and marker is drawn on one canvas, once per frame at
 * most: a live source's update draws, with no React render.
 */
export function PlotRoot({
  width,
  height,
  children,
  safeZone = false,
  title,
  note,
  indicator,
  accessibilityLabel,
  debugId,
  onBackgroundPress,
  onBackgroundDoubleClick,
  onBackgroundPointerMove,
  onBackgroundPointerEnter,
  onBackgroundPointerLeave,
  onBackgroundContextMenu,
  onBackgroundDrag,
  selection,
  ...styles
}: PlotProps) {
  const { theme, slot, fontsReady } = useComponent('Plot', styles);
  const c = theme.color;
  const [controller] = useState(() => new PlotController());
  const version = useSyncExternalStore(
    controller.subscribe,
    controller.getVersion,
    controller.getVersion,
  );
  // A render of the Plot's: what is under it may have moved.
  controller.reorder();
  const declaredX = controller.axis('x');
  const declaredY = controller.axis('y');
  const legend = controller.has('legend');
  const readout = controller.has('readout');
  const interactive = controller.interactive();
  // `version` stands for what the controller holds: these change with it.
  const x = useMemo(
    () => declaredX ?? { domain: fallbackDomain(controller.series, 'x') },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [declaredX, controller, version],
  );
  const y = useMemo(
    () => declaredY ?? { domain: fallbackDomain(controller.series, 'y') },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [declaredY, controller, version],
  );
  const box = useCanvasBox(width, height);
  const { node, width: logicalWidth, height: logicalHeight } = box;
  const header = Boolean(title || note || indicator || legend);
  // Room for handles at the ends of the axes: the axes' labels and the
  // margins make it, and the values still map to the frame.
  const room = safeZoneRoom(safeZone);
  const {
    top: roomTop,
    right: roomRight,
    bottom: roomBottom,
    left: roomLeft,
  } = room;
  const geometry = useMemo(() => {
    const entries = [
      ...controller.namedAxes('x').map(([, axis]) => ({
        name: 'x' as const,
        axis,
      })),
      ...controller.namedAxes('y').map(([, axis]) => ({
        name: 'y' as const,
        axis,
      })),
    ];
    const lanes: Record<AxisSide, number> = {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    };
    // A y lane keeps 51 pixels for its labels, past the line and the gap.
    const yLane = (gap: number) => Math.min(56 + gap, logicalWidth * 0.24);
    // Only the lane next to the frame makes room for a handle. Where a y lane
    // is too narrow for its labels to move out that far, the rest is an
    // inset of the values on that side, so that a handle is still whole.
    const inset: Record<AxisSide, number> = {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    };
    const captionRoom = header
      ? Math.max(legend && (title || note) ? 48 : 28, logicalHeight * 0.2)
      : 0;
    const visible = entries
      .filter(({ axis }) => !axis.hidden)
      .map((entry) => {
        const side = entry.axis.side;
        const offset = lanes[side];
        let gap = offset === 0 ? labelGapFor(room[side]) : 0;
        if (entry.name === 'x') lanes[side] += 20 + gap;
        else {
          const lane = yLane(gap);
          const fits = Math.min(gap, Math.max(0, lane - 56));
          if (offset === 0) inset[side] = gap - fits;
          gap = fits;
          lanes[side] += lane;
        }
        return { ...entry, offset, gap };
      });
    const coordinates = createCoordinates(
      viewport(logicalWidth, logicalHeight, {
        left: lanes.left || Math.max(14, roomLeft),
        right: lanes.right || Math.max(14, roomRight),
        // Under a caption, which has room of its own, the handle's alone.
        top:
          captionRoom +
          (lanes.top || (header ? roomTop : Math.max(10, roomTop))),
        bottom: lanes.bottom || Math.max(10, roomBottom),
      }),
      x,
      y,
      inset,
    );
    const primary = { coordinates, x, y };
    const maps = {
      x: new Map<Axis, Coordinates['x']>(),
      y: new Map<Axis, Coordinates['y']>(),
    };
    maps.x.set(x, coordinates.x);
    maps.y.set(y, coordinates.y);
    for (const { name, axis } of entries) {
      if (!maps[name].has(axis))
        maps[name].set(
          axis,
          createCoordinates(coordinates.rect, axis, axis, inset)[name],
        );
    }
    const cache = new Map<Axis, Map<Axis, typeof primary>>();
    const resolve = (refs?: PlotAxisReference): typeof primary | undefined => {
      const horizontal = refs?.xAxis === undefined ? x : namedX.get(refs.xAxis);
      const vertical = refs?.yAxis === undefined ? y : namedY.get(refs.yAxis);
      if (!horizontal || !vertical) return undefined;
      if (horizontal === x && vertical === y) return primary;
      let pairs = cache.get(horizontal);
      if (!pairs) cache.set(horizontal, (pairs = new Map()));
      let pair = pairs.get(vertical);
      if (!pair) {
        pair = {
          x: horizontal,
          y: vertical,
          coordinates: {
            ...coordinates,
            x: maps.x.get(horizontal)!,
            y: maps.y.get(vertical)!,
          },
        };
        pairs.set(vertical, pair);
      }
      return pair;
    };
    const namedX = new Map(controller.axes.x);
    const namedY = new Map(controller.axes.y);
    const ticks = (
      axis: Axis,
      name: 'x' | 'y',
      map: Coordinates['x']['map'],
    ) => {
      const { major, minor } = axisTicks(
        axis,
        Math.max(
          2,
          Math.floor(
            name === 'x'
              ? coordinates.rect.width / 75
              : coordinates.rect.height / 36,
          ),
        ),
      );
      return {
        major: major.map(map),
        minor: minor.map(map),
        labels: major.map((value) => ({
          at: map(value),
          text: (axis.format ?? formatTickValue)(value),
        })),
      };
    };
    const grids = [...controller.grids].flatMap((refs) => {
      const grid = resolve(refs);
      if (!grid) return [];
      return [
        {
          x: ticks(grid.x, 'x', grid.coordinates.x.map),
          y: ticks(grid.y, 'y', grid.coordinates.y.map),
        },
      ];
    });
    return {
      coordinates,
      resolve,
      grids,
      axes: visible.map(({ name, axis, offset, gap }) => ({
        name,
        side: axis.side,
        offset,
        gap,
        labels: ticks(axis, name, maps[name].get(axis)!.map).labels,
      })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- registered parts change with the version
  }, [
    logicalWidth,
    logicalHeight,
    header,
    legend,
    title,
    note,
    controller,
    version,
    x,
    y,
    roomTop,
    roomRight,
    roomBottom,
    roomLeft,
  ]);
  const { coordinates, resolve } = geometry;
  const captioned = Boolean(title || note);
  const space = useMemo(
    () => ({ coordinates, x, y, captioned, resolve, selection }),
    [coordinates, x, y, captioned, resolve, selection],
  );
  const pointer = useRef<Point | null>(null);
  // Views under the canvas (Plot.Spectrogram), only while there are some.
  const [underlays, setUnderlays] = useState(0);
  const [underlay] = useState(() => ({
    host: createPortalHost(),
    attach: () => {
      setUnderlays((count) => count + 1);
      return () => setUnderlays((count) => count - 1);
    },
  }));
  const marquee = useRef<{
    origin: Point;
    point: Point;
    initial: readonly string[];
    last: readonly string[];
    operation: SelectionOperation;
  } | null>(null);
  const currentSelection = useRef(selection);
  useLayoutEffect(() => {
    currentSelection.current = selection;
  }, [selection]);
  const rectangle = Boolean(selection?.multiple && selection.rectangle);
  const invalidate = useDrawing(box, (ctx) => {
    const { rect } = coordinates;
    if (!rect.width || !rect.height) return;
    const { series, guides } = controller.order();
    const hovered = pointer.current;
    const points = guides.map((guide): Point => {
      const axes = resolve(guide)?.coordinates;
      return [
        axes?.x.map(guide.marker.x ?? NaN) ?? NaN,
        axes?.y.map(guide.marker.y ?? NaN) ?? NaN,
      ];
    });
    const selected = hovered
      ? hitTest(points, hovered[0], hovered[1], 14, grow(rect, edgeSlop))
      : -1;
    const font = numericFont(theme, fontsReady, 9);
    const samples = series.map((layer) => layer.data());
    const colors = series.map((layer, i) =>
      seriesColor(theme, layer.config, i),
    );
    const inside = hovered && contains(rect, hovered[0], hovered[1]);
    clipToViewport(ctx, rect, () => {
      for (const grid of geometry.grids) {
        drawGrid(ctx, rect, grid.x.minor, grid.y.minor, c.displayGrid, 0.45);
        drawGrid(ctx, rect, grid.x.major, grid.y.major, c.displayGrid);
      }
      for (let i = 0; i < series.length; i++) {
        const data = samples[i];
        const axes = resolve(series[i]!);
        if (!data || !axes) continue;
        drawSeries(
          ctx,
          axes.coordinates,
          axes.x.domain,
          series[i]!.config,
          data,
          colors[i]!,
          axes.y.domain[0],
        );
      }
      if (readout && inside) {
        drawSelection(ctx, rect, hovered[0], hovered[1], c.displayText);
      }
      const drag = marquee.current;
      if (drag) {
        ctx.save();
        const area = [
          drag.origin[0],
          drag.origin[1],
          drag.point[0] - drag.origin[0],
          drag.point[1] - drag.origin[1],
        ] as const;
        ctx.fillStyle = ctx.strokeStyle = c.focus;
        const alpha = ctx.globalAlpha;
        ctx.globalAlpha = alpha * 0.12;
        ctx.fillRect(...area);
        ctx.globalAlpha = alpha;
        ctx.strokeRect(...area);
        ctx.restore();
      }
    });
    // The axes under the handles, which reach past the frame over them.
    for (const axis of geometry.axes)
      drawAxes(
        ctx,
        rect,
        axis.name === 'x' ? axis.labels : [],
        axis.name === 'y' ? axis.labels : [],
        { axis: c.displayAxis, label: c.displayMuted, background: c.display },
        font,
        { x: axis.name === 'x', y: axis.name === 'y' },
        axis.side,
        axis.offset,
        axis.gap,
      );
    // Not clipped, so a handle at the end of an axis is whole.
    for (let i = 0; i < guides.length; i++) {
      const guide = guides[i]!;
      if (guide.marker.custom) continue;
      const axes = resolve(guide);
      if (!axes) continue;
      ctx.save();
      if (guide.marker.disabled)
        ctx.globalAlpha = theme.opacity.opacityDisabled;
      drawMarker(
        ctx,
        axes.coordinates,
        guide.marker,
        colorFor(theme, guide.marker.color ?? c.displayMuted),
        c.display,
        numericFont(theme, fontsReady, 10, true),
        guide.marker.selected ||
          (!guide.marker.disabled && (selected === i || guide.focused)),
      );
      ctx.restore();
    }
    if (readout && inside) {
      paintReadout(
        ctx,
        hovered,
        coordinates,
        x,
        resolve,
        series,
        samples,
        colors,
        theme,
        fontsReady,
        box.width,
      );
    }
  });
  useLayoutEffect(
    () => controller.bindFrame(invalidate),
    [controller, invalidate],
  );
  const rectangleDrag = (drag: PlotBackgroundDragEvent) => {
    const owner = currentSelection.current;
    if (drag.phase === 'start' && owner) {
      const initial = [...owner.selectedIds];
      marquee.current = {
        origin: drag.origin,
        point: drag.point,
        initial,
        last: initial,
        operation: selectionOperation(drag.event),
      };
    }
    const area = marquee.current;
    if (!area) return;
    if (drag.phase === 'end' || drag.phase === 'cancel') marquee.current = null;
    area.point = drag.point;
    let next = area.initial;
    if (drag.phase !== 'cancel') {
      const box = {
        left: Math.min(area.origin[0], drag.point[0]),
        top: Math.min(area.origin[1], drag.point[1]),
        width: Math.abs(drag.point[0] - area.origin[0]),
        height: Math.abs(drag.point[1] - area.origin[1]),
      };
      const ids = new Set<string>();
      for (const guide of controller.order().guides) {
        if (guide.id === undefined || guide.marker.disabled) continue;
        const axes = drag.coordinatesFor(guide);
        if (!axes) continue;
        const x = axes.x.map(guide.marker.x ?? NaN);
        const y = axes.y.map(guide.marker.y ?? NaN);
        if (contains(drag.coordinates.rect, x, y) && contains(box, x, y))
          ids.add(guide.id);
      }
      next = combineSelection(area.initial, [...ids], area.operation);
    }
    if (!sameSelection(area.last, next)) {
      area.last = next;
      owner?.onSelectionChange(next);
    }
    invalidate();
  };
  const canHover = readout || interactive;
  return (
    <View
      ref={(value: UiNode | null) => controller.setRoot(value)}
      debugId={debugId}
      style={slot('root', {
        width,
        height,
        overflow: 'hidden',
        backgroundColor: c.display,
        borderRadius: theme.radius.radiusXl,
        cursor: readout ? 'crosshair' : undefined,
      })}
      onPointerMove={
        canHover
          ? (event) => {
              pointer.current = position(event);
              invalidate();
            }
          : undefined
      }
      onPointerLeave={
        canHover
          ? () => {
              pointer.current = null;
              invalidate();
            }
          : undefined
      }
    >
      {underlays > 0 && (
        <Portal.Host
          host={underlay.host}
          style={{ ...fillBox, pointerEvents: 'none' }}
        />
      )}
      <Canvas
        ref={node}
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel ?? title ?? 'Plot'}
        style={slot('canvas', { ...fillBox, pointerEvents: 'none' })}
      />
      {(onBackgroundPress ||
        onBackgroundDoubleClick ||
        onBackgroundPointerMove ||
        onBackgroundPointerEnter ||
        onBackgroundPointerLeave ||
        onBackgroundContextMenu ||
        onBackgroundDrag ||
        selection) && (
        <PlotBackground
          space={space}
          threshold={rectangle}
          onBackgroundPress={(event) => {
            if (
              selection &&
              selection.clearOnBackgroundPress !== false &&
              selection.selectedIds.length
            )
              selection.onSelectionChange([]);
            onBackgroundPress?.(event);
          }}
          onBackgroundDoubleClick={onBackgroundDoubleClick}
          onBackgroundPointerMove={onBackgroundPointerMove}
          onBackgroundPointerEnter={onBackgroundPointerEnter}
          onBackgroundPointerLeave={onBackgroundPointerLeave}
          onBackgroundContextMenu={onBackgroundContextMenu}
          onBackgroundDrag={rectangle ? rectangleDrag : onBackgroundDrag}
        />
      )}
      <ControllerContext.Provider value={controller}>
        <SpaceContext.Provider value={space}>
          <UnderlayContext.Provider value={underlay}>
            {children}
          </UnderlayContext.Provider>
        </SpaceContext.Provider>
      </ControllerContext.Provider>
      <DisplayHeader
        title={title}
        note={note}
        indicator={indicator}
        theme={theme}
        titleStyle={slot('title')}
        noteStyle={slot('note')}
      />
    </View>
  );
}

function paintReadout(
  ctx: CanvasRenderingContext2D,
  pointer: Point,
  coordinates: Coordinates,
  x: Axis,
  resolve: (
    refs: PlotAxisReference,
  ) => { coordinates: Coordinates; x: Axis; y: Axis } | undefined,
  series: readonly SeriesLayer[],
  samples: readonly (PlotSeriesData | undefined)[],
  colors: readonly string[],
  theme: Theme,
  ready: boolean,
  width: number,
) {
  const xValue = coordinates.x.invert(pointer[0]);
  const xLabel = (x.format ?? formatTickValue)(xValue);
  ctx.save();
  ctx.font = numericFont(theme, ready, 10);
  ctx.textBaseline = 'middle';
  let textWidth = ctx.measureText(xLabel).width;
  const labels: { text: string; color: string }[] = [];
  for (let i = 0; i < series.length; i++) {
    const { config } = series[i]!;
    const data = samples[i];
    const axes = resolve(series[i]!);
    if (!config.label || config.hideInReadout || !data || !axes) continue;
    const value = seriesValueAt(
      config,
      data,
      axes.coordinates.x.invert(pointer[0]),
      axes.x.domain,
    );
    if (value === null) continue;
    const color = colors[i]!;
    const text = `${config.label}  ${(axes.y.format ?? formatTickValue)(value)}`;
    const at = axes.coordinates.y.map(value);
    if (contains(coordinates.rect, pointer[0], at)) {
      ctx.beginPath();
      ctx.arc(pointer[0], at, 3, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }
    textWidth = Math.max(textWidth, ctx.measureText(text).width);
    labels.push({ text, color });
  }
  const panelWidth = textWidth + 16;
  const left = Math.max(
    0,
    Math.min(
      width - panelWidth,
      pointer[0] +
        (pointer[0] + panelWidth + 10 > width ? -panelWidth - 10 : 10),
    ),
  );
  // Inside the plot, under the header: the title and the legend are views
  // above the canvas, and would cover a panel up there.
  const top = coordinates.rect.top + 6;
  ctx.fillStyle = theme.color.display;
  ctx.strokeStyle = theme.color.displayGrid;
  ctx.fillRect(left, top, panelWidth, (labels.length + 1) * 12 + 8);
  ctx.strokeRect(left, top, panelWidth, (labels.length + 1) * 12 + 8);
  ctx.fillStyle = theme.color.displayMuted;
  ctx.fillText(xLabel, left + 8, top + 10);
  for (let i = 0; i < labels.length; i++) {
    const line = labels[i]!;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, left + 8, top + 22 + i * 12);
  }
  ctx.restore();
}
