import { Pressable, Text, View } from '@soundor/react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import type { UiNode } from 'soundor:ui';

import type { PlotSource } from '../../chart/series';
import { formatters, trueMinus } from '../../internal/format';
import { clamp, createScale } from '../../internal/scale';
import {
  ring,
  textStyle,
  useComponent,
  type ControlSize,
  type StyleProps,
} from '../../theme';

/** A meter's levels in dB: one, or one per channel. */
export type LevelMeterLevels =
  | number
  | undefined
  | readonly (number | undefined)[];

/**
 * A peak level and an RMS level, measured together: each in dB, one or one
 * per channel. The bar is the RMS level and the tick the peak, as with
 * `value` and `rms`.
 */
export interface LevelMeterPeakAndRms {
  peak: LevelMeterLevels;
  rms: LevelMeterLevels;
}

/** What a meter's `source` gives: levels, or a peak and an RMS level. */
export type LevelMeterSourceLevels = LevelMeterLevels | LevelMeterPeakAndRms;

/**
 * The levels, as a value of React's, or a live `source` read as they come,
 * with no React render. One of the two.
 */
export type LevelMeterData =
  | {
      /**
       * The level in dB, or one per channel. With `rms`, the peak level,
       * drawn as the held tick over the RMS bar.
       */
      value: LevelMeterLevels;
      /**
       * The RMS level in dB, or one per channel, drawn as the bar, with
       * `value` as the peak tick. Without it the bar is `value`.
       */
      rms?: LevelMeterLevels;
      source?: never;
    }
  | {
      /**
       * Live levels, as a Plot series' `source`: each notification draws the
       * meter on the next frame, with no React render. `get()` gives the
       * levels, or `{ peak, rms }` for an RMS bar under a peak tick. The
       * number of channels is the number of levels (or peaks) it gives.
       */
      source: PlotSource<LevelMeterSourceLevels>;
      value?: never;
      rms?: never;
    };

export type LevelMeterProps = LevelMeterOptions & LevelMeterData;

export interface LevelMeterOptions extends StyleProps<'LevelMeter'> {
  label?: string;
  /**
   * Whether each channel's clip indicator is lit, for a clip you keep, such
   * as the processor's: one for every channel, or one per channel. Given,
   * the meter latches nothing itself and a press on an indicator calls
   * `onClipReset`. Without it, an indicator lights when the level reaches
   * `clipAt` and stays lit until pressed.
   */
  clipped?: boolean | readonly boolean[];
  /** A clip indicator was pressed: the channel's index, from 0. */
  onClipReset?: (channel: number) => void;
  /** Accessible channel names, in value order. Unnamed channels in a multi-channel meter are numbered. */
  channelLabels?: readonly string[];
  /** Returns the full accessible name of the clip-reset button. The channel is undefined for unnamed mono. */
  clipResetLabel?: (channel: string | undefined) => string;
  min?: number;
  max?: number;
  warningAt?: number;
  clipAt?: number;
  /** Fall speed in dB per second. Zero follows input without decay. */
  fallRate?: number;
  /** Peak hold in seconds. */
  peakHold?: number;
  ticks?: readonly number[];
  length?: number;
  orientation?: 'vertical' | 'horizontal';
  size?: ControlSize;
}

interface MeterState {
  level: number;
  peak: number;
  holdUntil: number;
  time: number;
}

/**
 * The next frame of a falling bar and its held peak. The peak follows the
 * bar, or `peakTarget` above it: a peak level over an RMS bar.
 */
function meterFrame(
  previous: MeterState,
  target: number,
  time: number,
  fallRate: number,
  hold: number,
  peakTarget?: number,
): MeterState {
  const level =
    fallRate <= 0
      ? target
      : Math.max(
          target,
          previous.level -
            (Math.max(0, time - previous.time) * fallRate) / 1000,
        );
  const top = peakTarget === undefined ? level : Math.max(level, peakTarget);
  if ((peakTarget ?? target) >= previous.peak)
    return { level, peak: top, holdUntil: time + hold * 1000, time };
  const decay = Math.max(0, time - Math.max(previous.time, previous.holdUntil));
  const peak =
    time < previous.holdUntil
      ? previous.peak
      : fallRate <= 0
        ? top
        : Math.max(top, previous.peak - (decay * fallRate) / 1000);
  return { level, peak, holdUntil: previous.holdUntil, time };
}

/** Where a peak rests once it has fallen. */
function restingPeak(target: number, peakTarget: number | undefined) {
  return peakTarget === undefined ? target : Math.max(target, peakTarget);
}

/** What a channel draws, from its level and peak in dB. */
function channelGeometry(
  shown: { level: number; peak: number },
  { min, max, warningAt, clipAt, length }: ChannelScale,
  c: {
    displayPositive: string;
    displayWarning: string;
    displayDanger: string;
    display: string;
  },
) {
  const n = createScale([min, max]);
  const fraction = (v: number) => clamp(n.map(v));
  const safe = fraction(warningAt);
  const warning = Math.max(safe, fraction(clipAt));
  const level = fraction(shown.level);
  const peak = fraction(shown.peak);
  // Whole pixels, so neighbouring segments meet without a seam.
  const px = (v: number) => Math.round(v * length);
  const filled = px(level);
  // The empty part is a segment of its own rather than the track's
  // background: under the fill, the dark would show through the softened
  // edge of each rounded end.
  const segments = [
    [0, Math.min(filled, px(safe)), c.displayPositive],
    [px(safe), Math.min(filled, px(warning)), c.displayWarning],
    [px(warning), filled, c.displayDanger],
    [filled, length, c.display],
  ] as const;
  return { segments, peak };
}

/** A segment's style, or null where it is empty. */
function segmentStyle(
  [segmentFrom, segmentTo, color]: readonly [number, number, string],
  length: number,
  vertical: boolean,
) {
  if (segmentTo - segmentFrom <= 0) return null;
  // The outermost segments run a pixel past the track's ends.
  // Snapped to whole device pixels, a segment's edge can fall short
  // of the rounded clip, which sits where layout put it, and leave a
  // flat sliver at fractional scales. The clip trims what goes past.
  const from = segmentFrom === 0 ? -1 : segmentFrom;
  const to = segmentTo === length ? length + 1 : segmentTo;
  const size = to - from;
  return {
    position: 'absolute',
    backgroundColor: color,
    ...(vertical
      ? { bottom: from, height: size, left: 0, right: 0 }
      : { left: from, width: size, top: 0, bottom: 0 }),
  } as const;
}

/** The peak tick's style, at `peak` of the track. */
function peakStyle(peak: number, vertical: boolean, color: string) {
  const at: `${number}%` = `${100 * peak}%`;
  return {
    position: 'absolute',
    backgroundColor: color,
    ...(vertical
      ? { bottom: at, height: 1, left: 0, right: 0, marginBottom: -1 }
      : { left: at, width: 1, top: 0, bottom: 0, marginLeft: -1 }),
  } as const;
}

/** A level in dB as the meter takes it: missing or NaN is its floor. */
function levelOf(value: number | undefined, min: number, max: number) {
  return clamp(
    value === undefined || Number.isNaN(value) ? min : value,
    min,
    max,
  );
}

/** The levels as a list, one per channel. */
function channelsOf(levels: LevelMeterLevels) {
  return typeof levels === 'number' || levels === undefined ? [levels] : levels;
}

/** Whether a source gave a peak and an RMS level, rather than levels. */
function isPeakAndRms(
  levels: LevelMeterSourceLevels,
): levels is LevelMeterPeakAndRms {
  return typeof levels === 'object' && 'peak' in levels;
}

/** The peaks of what a source gives, one per channel. */
function peaksOf(levels: LevelMeterSourceLevels) {
  return channelsOf(isPeakAndRms(levels) ? levels.peak : levels);
}

/** The accessible text of a level, and of its peak over an RMS bar. */
function levelText(target: number, peakTarget: number | undefined) {
  return peakTarget === undefined
    ? formatters.decibels(target)
    : `${formatters.decibels(target)} RMS, peak ${formatters.decibels(peakTarget)}`;
}

interface ChannelScale {
  min: number;
  max: number;
  warningAt: number;
  clipAt: number;
  length: number;
}

interface ChannelProps {
  value?: number;
  /** With an RMS bar: its level, and `value` the peak. */
  rms?: { level: number | undefined };
  /** The clip indicator as the app keeps it; undefined latches it here. */
  clipped: boolean | undefined;
  onClipReset: () => void;
  label: string;
  clipResetLabel: string;
  min: number;
  max: number;
  warningAt: number;
  clipAt: number;
  fallRate: number;
  peakHold: number;
  length: number;
  thickness: number;
  vertical: boolean;
  styles: StyleProps<'LevelMeter'>;
}

function Channel({
  value,
  rms,
  clipped: kept,
  onClipReset,
  label,
  clipResetLabel,
  min,
  max,
  warningAt,
  clipAt,
  fallRate,
  peakHold,
  length,
  thickness,
  vertical,
  styles,
}: ChannelProps) {
  const { theme } = useComponent('LevelMeter', styles);
  const target = levelOf(rms ? rms.level : value, min, max);
  const peakTarget = rms && levelOf(value, min, max);
  const resting = restingPeak(target, peakTarget);
  const overload = value !== undefined && value >= clipAt;
  const [shown, setShown] = useState({ level: target, peak: resting });
  const [latched, setClipped] = useState(overload);
  const clipped = kept ?? latched;
  const latestClip = useRef(overload);
  const state = useRef<MeterState | null>(null);
  useLayoutEffect(() => {
    if (overload && !latestClip.current) setClipped(true);
    latestClip.current = overload;
  }, [overload]);
  useLayoutEffect(() => {
    let frame: number | undefined;
    function tick(time: number) {
      const previous = state.current ?? {
        level: target,
        peak: resting,
        time,
        holdUntil: time + peakHold * 1000,
      };
      const next = meterFrame(
        previous,
        target,
        time,
        fallRate,
        peakHold,
        peakTarget,
      );
      state.current = next;
      setShown((current) =>
        current.level === next.level && current.peak === next.peak
          ? current
          : next,
      );
      if (next.level !== target || next.peak !== resting)
        frame = requestAnimationFrame(tick);
    }
    tick(performance.now());
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [target, peakTarget, resting, fallRate, peakHold]);

  const c = theme.color;
  const { segments, peak } = channelGeometry(
    shown,
    { min, max, warningAt, clipAt, length },
    c,
  );
  return (
    <ChannelView
      label={label}
      clipResetLabel={clipResetLabel}
      clipped={clipped}
      onClipReset={() => {
        if (kept === undefined) setClipped(false);
        onClipReset();
      }}
      accessibilityValue={{
        min,
        max,
        now: target,
        text: levelText(target, peakTarget),
      }}
      length={length}
      thickness={thickness}
      vertical={vertical}
      styles={styles}
    >
      {segments.map((segment, index) => {
        const style = segmentStyle(segment, length, vertical);
        return style && <View key={index} style={style} />;
      })}
      {peak > 0 && <View style={peakStyle(peak, vertical, c.displayText)} />}
    </ChannelView>
  );
}

/**
 * A channel of live levels: the same meter, drawn on the nodes themselves
 * as the source notifies, with no React render. Only the clip latching
 * renders.
 */
function LiveChannel({
  source,
  index,
  clipped: kept,
  onClipReset,
  label,
  clipResetLabel,
  min,
  max,
  warningAt,
  clipAt,
  fallRate,
  peakHold,
  length,
  thickness,
  vertical,
  styles,
}: Omit<ChannelProps, 'value' | 'rms'> & {
  source: PlotSource<LevelMeterSourceLevels>;
  index: number;
}) {
  const { theme } = useComponent('LevelMeter', styles);
  const [latched, setClipped] = useState(false);
  const clipped = kept ?? latched;
  const track = useRef<UiNode>(null);
  /** The four segments, then the peak tick. */
  const bars = useRef<(UiNode | null)[]>([]);
  // What a frame draws with, as of the last render.
  const props = useRef({
    label,
    min,
    max,
    warningAt,
    clipAt,
    fallRate,
    peakHold,
    length,
    vertical,
    theme,
  });
  useLayoutEffect(() => {
    props.current = {
      label,
      min,
      max,
      warningAt,
      clipAt,
      fallRate,
      peakHold,
      length,
      vertical,
      theme,
    };
  });
  const meter = useRef({
    state: null as MeterState | null,
    target: min,
    /** With an RMS bar, the peak over it; undefined without one. */
    peakTarget: undefined as number | undefined,
    overload: false,
    frame: undefined as number | undefined,
    /** The level text assistive technology was last given. */
    text: '',
  });

  /** Writes the meter to its nodes: a frame, with no React render. */
  const paint = () => {
    const m = meter.current;
    const { label, min, max, warningAt, clipAt, length, vertical, theme } =
      props.current;
    const { segments, peak } = channelGeometry(
      m.state ?? {
        level: m.target,
        peak: restingPeak(m.target, m.peakTarget),
      },
      { min, max, warningAt, clipAt, length },
      theme.color,
    );
    segments.forEach((segment, i) => {
      const node = bars.current[i];
      if (node)
        node.style = segmentStyle(segment, length, vertical) ?? {
          display: 'none',
        };
    });
    const tick = bars.current[segments.length];
    if (tick)
      tick.style =
        peak > 0
          ? peakStyle(peak, vertical, theme.color.displayText)
          : { display: 'none' };
    // Told again only when what is read changes.
    const text = levelText(m.target, m.peakTarget);
    if (track.current && text !== m.text) {
      m.text = text;
      track.current.accessibility = {
        role: 'progressbar',
        label,
        value: { min, max, now: m.target, text },
      };
    }
  };

  useLayoutEffect(() => {
    const m = meter.current;
    const step = (time: number) => {
      m.frame = undefined;
      const { fallRate, peakHold } = props.current;
      const resting = restingPeak(m.target, m.peakTarget);
      m.state = meterFrame(
        m.state ?? {
          level: m.target,
          peak: resting,
          time,
          holdUntil: time + peakHold * 1000,
        },
        m.target,
        time,
        fallRate,
        peakHold,
        m.peakTarget,
      );
      paint();
      // Falling or holding: on to the next frame.
      if (m.state.level !== m.target || m.state.peak !== resting)
        m.frame = requestAnimationFrame(step);
    };
    const read = () => {
      const { min, max, clipAt } = props.current;
      const levels = source.get();
      // The peak, which also latches the clip; and an RMS bar's level.
      const value = peaksOf(levels)[index];
      if (isPeakAndRms(levels)) {
        m.target = levelOf(channelsOf(levels.rms)[index], min, max);
        m.peakTarget = levelOf(value, min, max);
      } else {
        m.target = levelOf(value, min, max);
        m.peakTarget = undefined;
      }
      const overload = value !== undefined && value >= clipAt;
      // Latching the clip is the one change that renders.
      if (overload && !m.overload) setClipped(true);
      m.overload = overload;
      m.frame ??= requestAnimationFrame(step);
    };
    read();
    // The first frame now, as a value's meter draws on its first render.
    if (m.frame !== undefined) cancelAnimationFrame(m.frame);
    step(performance.now());
    const unsubscribe = source.subscribe(read);
    return () => {
      unsubscribe();
      if (m.frame !== undefined) cancelAnimationFrame(m.frame);
      m.frame = undefined;
    };
    // paint reads only refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, index]);
  // A render (a label, a scale, a colour) draws again, and tells again.
  useLayoutEffect(() => {
    meter.current.text = '';
    paint();
  });

  return (
    <ChannelView
      label={label}
      clipResetLabel={clipResetLabel}
      clipped={clipped}
      onClipReset={() => {
        if (kept === undefined) setClipped(false);
        onClipReset();
      }}
      trackRef={track}
      length={length}
      thickness={thickness}
      vertical={vertical}
      styles={styles}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          ref={(node) => {
            bars.current[i] = node;
          }}
        />
      ))}
    </ChannelView>
  );
}

/** A channel of a value, or of a source. */
function MeterChannel({
  source,
  index,
  ...props
}: ChannelProps & {
  source: PlotSource<LevelMeterSourceLevels> | undefined;
  index: number;
}) {
  return source ? (
    <LiveChannel {...props} source={source} index={index} />
  ) : (
    <Channel {...props} />
  );
}

/**
 * How many channels a source's levels have: read as it renders, and again
 * as it notifies, which renders only when the number changes.
 */
function useChannelCount(
  source: PlotSource<LevelMeterSourceLevels> | undefined,
) {
  const count = source ? peaksOf(source.get()).length : 1;
  const [, render] = useState(0);
  const counted = useRef(count);
  useLayoutEffect(() => {
    counted.current = count;
  });
  useLayoutEffect(
    () =>
      source?.subscribe(() => {
        if (peaksOf(source.get()).length !== counted.current)
          render((n) => n + 1);
      }),
    [source],
  );
  return count;
}

/** A channel's clip indicator and track, around what the track draws. */
function ChannelView({
  label,
  clipResetLabel,
  clipped,
  onClipReset,
  accessibilityValue,
  trackRef,
  length,
  thickness,
  vertical,
  styles,
  children,
}: {
  label: string;
  clipResetLabel: string;
  clipped: boolean;
  onClipReset: () => void;
  /** The level, for a value's meter; a live one sets it on the node. */
  accessibilityValue?: { min: number; max: number; now: number; text: string };
  trackRef?: RefObject<UiNode | null>;
  length: number;
  thickness: number;
  vertical: boolean;
  styles: StyleProps<'LevelMeter'>;
  children: ReactNode;
}) {
  const { theme, slot } = useComponent('LevelMeter', styles);
  const c = theme.color;
  return (
    <View
      style={slot('channel', {
        flexDirection: vertical ? 'column' : 'row-reverse',
        alignItems: 'center',
        gap: theme.spacing.spaceXxs,
      })}
    >
      <Pressable
        accessibilityLabel={clipResetLabel}
        accessibilityState={{ checked: clipped }}
        accessibilityRole="togglebutton"
        onPress={onClipReset}
        style={({ focusVisible }) =>
          slot('indicator', {
            width: vertical ? thickness : 4,
            height: vertical ? 4 : thickness,
            borderRadius: 1,
            backgroundColor: clipped ? c.displayDanger : c.displayGrid,
            ...ring(theme, focusVisible),
          })
        }
      />
      <View
        ref={trackRef}
        accessibilityRole={accessibilityValue && 'progressbar'}
        accessibilityLabel={accessibilityValue && label}
        accessibilityValue={accessibilityValue}
        style={slot('track', {
          width: vertical ? thickness : length,
          height: vertical ? length : thickness,
          borderRadius: theme.radius.radiusXs,
          overflow: 'hidden',
        })}
      >
        {children}
      </View>
    </View>
  );
}

export function LevelMeter({
  value,
  rms,
  source,
  clipped,
  onClipReset,
  label = 'Level',
  channelLabels,
  clipResetLabel,
  min = -60,
  max = 6,
  warningAt = -6,
  clipAt = 0,
  fallRate = 24,
  peakHold = 1,
  ticks,
  length = 140,
  orientation = 'vertical',
  size = 'md',
  ...styles
}: LevelMeterProps) {
  const { theme, slot } = useComponent('LevelMeter', styles);
  if (source !== undefined && value !== undefined)
    throw new Error('LevelMeter takes a value or a source, not both.');
  if (source !== undefined && rms !== undefined)
    throw new Error(
      'LevelMeter takes rms with a value; a source gives it as { peak, rms }.',
    );
  const rmsLevels = rms === undefined ? undefined : channelsOf(rms);
  const count = useChannelCount(source);
  const levels = source
    ? Array.from({ length: count }, () => undefined)
    : channelsOf(value);
  const vertical = orientation === 'vertical';
  const thickness = { sm: 4, md: 6, lg: 10 }[size];
  const scale = createScale([min, max], [0, length]);
  return (
    <View
      style={slot('root', {
        flexDirection: vertical ? 'row' : 'column',
        alignSelf: 'flex-start',
        gap: theme.spacing.spaceXxs,
      })}
    >
      {levels.map((level, index) => {
        const channel =
          channelLabels?.[index] ||
          (levels.length > 1 ? `channel ${index + 1}` : undefined);
        const channelSuffix = channel === undefined ? '' : `, ${channel}`;
        return (
          <MeterChannel
            key={index}
            value={level}
            rms={rmsLevels && { level: rmsLevels[index] }}
            clipped={
              typeof clipped === 'boolean'
                ? clipped
                : clipped && (clipped[index] ?? false)
            }
            onClipReset={() => onClipReset?.(index)}
            source={source}
            index={index}
            label={`${label}${channelSuffix}`}
            clipResetLabel={
              clipResetLabel?.(channel) ?? `${label} clip${channelSuffix}`
            }
            min={min}
            max={max}
            warningAt={warningAt}
            clipAt={clipAt}
            fallRate={fallRate}
            peakHold={peakHold}
            length={length}
            thickness={thickness}
            vertical={vertical}
            styles={styles}
          />
        );
      })}
      {ticks && (
        <View
          style={
            vertical
              ? { width: 20, height: length, marginTop: 6 }
              : { width: length, height: 12 }
          }
        >
          {ticks
            .filter((tick) => tick >= min && tick <= max)
            .map((tick, index) => (
              <Text
                key={index}
                accessible={false}
                style={slot('label', [
                  textStyle(theme, 'value', theme.color.textMuted),
                  { position: 'absolute', fontSize: 8 },
                  vertical
                    ? { right: 2, bottom: scale.map(tick) - 5 }
                    : {
                        left: clamp(
                          scale.map(tick) - 5,
                          0,
                          Math.max(0, length - 14),
                        ),
                        top: 0,
                      },
                ])}
              >
                {tick > 0 ? `+${tick}` : trueMinus(tick)}
              </Text>
            ))}
        </View>
      )}
    </View>
  );
}
