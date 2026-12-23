import { Canvas, View } from '@soundor/react';
import { useMemo } from 'react';

import { createScale, type Domain } from '../../internal/scale';
import { useComponent, type StyleProps } from '../../theme';
import { usePlotSpace } from '../plot/controller';
import {
  colorFor,
  fillBox,
  numericFont,
  useCanvasBox,
  useDrawing,
} from '../shared/display';
import { keyboardNotes } from './notes';

/** The smallest size a label shrinks to, to fit its key. */
const SMALLEST_LABEL = 7.5;
/** Between a label and its key's edges. */
const LABEL_INSET = 0.25;

/** A white key as drawn, and its label. */
interface Key {
  left: number;
  right: number;
  /** The line at its right, inside `right`. */
  gap: number;
  color: string;
  name: string;
}

interface KeyboardProps extends StyleProps<'FrequencyKeyboard'> {
  height?: number;
  tuning?: number;
  showOctaves?: boolean;
  showNotes?: boolean;
  /** Equal-tempered note numbers, where A4 is 69. */
  highlightedNotes?: readonly number[];
  highlightedRange?: Domain;
  /**
   * The highlighted keys' colour: one of the theme's accents, or any colour.
   * `lime` by default.
   */
  highlightColor?: string;
  accessibilityLabel?: string;
}

export interface FrequencyKeyboardProps extends KeyboardProps {
  width: number;
  frequencyRange?: Domain;
}

export interface PlotFrequencyKeyboardProps extends KeyboardProps {
  xAxis?: string;
}

/** Standalone keyboard, logarithmically spread between the given frequencies. */
export function FrequencyKeyboard({
  width,
  frequencyRange = [20, 20000],
  ...props
}: FrequencyKeyboardProps) {
  return <Keyboard {...props} width={width} frequencyRange={frequencyRange} />;
}

/** An aligned, non-interactive strip at the bottom of a Plot's frame. */
export function PlotFrequencyKeyboard({
  xAxis,
  ...props
}: PlotFrequencyKeyboardProps) {
  const axis = usePlotSpace('Plot.FrequencyKeyboard').resolve({ xAxis });
  if (!axis) return null;
  const { rect, x } = axis.coordinates;
  const height = props.height ?? 30;
  return (
    <View
      accessible={false}
      style={{
        pointerEvents: 'box-none',
        position: 'absolute',
        left: rect.left,
        top: rect.top + rect.height - height,
        width: rect.width,
        height,
      }}
    >
      <Keyboard
        {...props}
        width={rect.width}
        frequencyRange={axis.x.domain}
        map={(hz) => x.map(hz) - rect.left}
      />
    </View>
  );
}

function Keyboard({
  width,
  height = 30,
  frequencyRange,
  tuning = 440,
  showOctaves = true,
  showNotes = false,
  highlightedNotes,
  highlightedRange,
  highlightColor = 'lime',
  accessibilityLabel = 'Musical pitch keyboard',
  map,
  ...styles
}: FrequencyKeyboardProps & {
  frequencyRange: Domain;
  map?: (hz: number) => number;
}) {
  const { theme, fontsReady, slot } = useComponent('FrequencyKeyboard', styles);
  const box = useCanvasBox(width, height);
  const { node } = box;
  const [low, high] = frequencyRange;
  const notes = useMemo(
    () => keyboardNotes([low, high], tuning),
    [low, high, tuning],
  );
  useDrawing(box, (ctx) => {
    const scale = map ?? createScale([low, high], [0, box.width], 'log').map;
    ctx.fillStyle = theme.color.display;
    ctx.fillRect(0, 0, box.width, box.height);
    const line = 1 / box.canvas.scaleX;
    const blackHeight = box.height * 0.58;
    const whites: Key[] = [];
    for (const black of [false, true]) {
      for (const note of notes) {
        if (note.black !== black) continue;
        // A white key extends below a neighbouring black key's lower edge.
        const start = scale(
          black
            ? note.low
            : note.low /
                (note.name === 'C' || note.name === 'F' ? 1 : 2 ** (0.43 / 12)),
        );
        const end = scale(
          black
            ? note.high
            : note.high *
                (note.name === 'E' || note.name === 'B' ? 1 : 2 ** (0.43 / 12)),
        );
        const left = Math.max(0, start);
        const right = Math.min(box.width, end);
        if (!(right > left)) continue;
        const highlighted =
          highlightedNotes?.includes(note.note) ||
          (highlightedRange &&
            note.hz >= highlightedRange[0] &&
            note.hz <= highlightedRange[1]);
        const color = highlighted
          ? colorFor(theme, highlightColor)
          : black
            ? theme.color.displayAxis
            : theme.color.displayText;
        const gap = Math.min(line, (right - left) / 3);
        ctx.fillStyle = color;
        ctx.fillRect(
          left,
          0,
          right - left - gap,
          black ? blackHeight : box.height,
        );
        if (black) continue;
        const name =
          note.name === 'C' && showOctaves
            ? `${note.name}${note.octave}`
            : showNotes
              ? note.name
              : '';
        // A key cut by the keyboard's end has no whole place for a label.
        const whole = start >= 0 && end <= box.width;
        whites.push({ left, right, gap, color, name: whole ? name : '' });
      }
    }

    const font = (size: number) => numericFont(theme, fontsReady, size);
    const largest = theme.typography.caption.fontSize;
    ctx.font = font(largest);
    ctx.textBaseline = 'middle';
    const labels = whites.flatMap((key, index) => {
      if (!key.name) return [];
      const width = ctx.measureText(key.name).width / largest;
      const room = key.right - key.left - key.gap - 2 * LABEL_INSET;
      return [{ key, index, width, fits: Math.min(largest, room / width) }];
    });
    // One size for all: the largest at which each that can fits its key.
    const smallest = Math.min(SMALLEST_LABEL, largest);
    const size = labels.reduce(
      (least, { fits }) => (fits >= smallest ? Math.min(least, fits) : least),
      labels.some(({ fits }) => fits >= smallest) ? largest : smallest,
    );
    ctx.font = font(size);
    let lastEnd = -Infinity;
    for (const { key, index, width, fits } of labels) {
      const inside = fits >= smallest;
      const left = inside
        ? (key.left + key.right - key.gap - width * size) / 2
        : key.left + LABEL_INSET;
      const right = left + width * size;
      if (left < lastEnd + theme.spacing.spaceXs || right > box.width) continue;
      lastEnd = right;
      // Wider than its key, it starts there and runs over the next ones, with
      // no line between them to cut it.
      if (!inside) {
        for (const under of whites.slice(index)) {
          const edge = under.right - under.gap;
          if (edge > right) break;
          ctx.fillStyle = under.color;
          ctx.fillRect(edge, blackHeight, under.gap, box.height - blackHeight);
        }
      }
      ctx.fillStyle = theme.color.display;
      ctx.textAlign = 'left';
      ctx.fillText(key.name, left, (blackHeight + box.height) / 2);
    }
  });
  return (
    <View
      style={slot('root', {
        width,
        height,
        overflow: 'hidden',
        pointerEvents: 'none',
      })}
    >
      <Canvas
        ref={node}
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={slot('canvas', fillBox)}
      />
    </View>
  );
}
