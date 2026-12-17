import {
  createScale,
  type Domain,
  type ValueScale,
} from '../../internal/scale';

export interface SpectrumFrame {
  /** Frequency bins, including both ends, spaced as `scale` says. */
  values: ArrayLike<number>;
  frequencyRange: Domain;
  /**
   * How the bins are spaced between the ends: `'linear'`, equally in Hz, as
   * an FFT's are (the default), or `'log'`, equally in octaves, as a
   * processor may reduce them for a display. A frame with the display's
   * range, scale and as many values as its `bins` is copied as it is.
   */
  scale?: 'linear' | 'log';
}

/** Fixed-size sweep history; incoming arrays may be reused by the producer. */
export function createHistory(
  capacity: number,
  bins: number,
  frequencyRange: Domain,
  scale: ValueScale,
) {
  const values = new Float32Array(capacity * bins);
  const frequencies = new Float64Array(bins);
  const mapping = createScale(frequencyRange, [0, bins - 1], scale);
  for (let i = 0; i < bins; i++) frequencies[i] = mapping.invert(i);
  frequencies[0] = frequencyRange[0];
  frequencies[bins - 1] = frequencyRange[1];
  /**
   * Which of a frame's bins each displayed bin reads, -1 for none: worked
   * out once for each shape of frame, so a frame is only read, or copied
   * where its bins are the display's.
   */
  let reading: {
    length: number;
    lo: number;
    hi: number;
    scale: 'linear' | 'log';
    /** null where the frame's bins are the display's. */
    indices: Int32Array | null;
  } | null = null;
  const readingFor = (
    length: number,
    lo: number,
    hi: number,
    frameScale: 'linear' | 'log',
  ) => {
    if (
      reading?.length === length &&
      reading.lo === lo &&
      reading.hi === hi &&
      reading.scale === frameScale
    )
      return reading;
    const same =
      length === bins &&
      lo === frequencyRange[0] &&
      hi === frequencyRange[1] &&
      frameScale === scale;
    let indices: Int32Array | null = null;
    if (!same) {
      const last = length - 1;
      const position = createScale([lo, hi], [0, last], frameScale);
      indices = new Int32Array(bins);
      for (let i = 0; i < bins; i++) {
        const hz = frequencies[i]!;
        indices[i] =
          hz < lo || hz > hi
            ? -1
            : Math.min(last, Math.max(0, Math.round(position.map(hz))));
      }
    }
    reading = { length, lo, hi, scale: frameScale, indices };
    return reading;
  };
  let next = 0;
  let size = 0;
  let pending = 0;
  let total = 0;
  return {
    values,
    get next() {
      return next;
    },
    /** Frames pushed since the history began: the newest is `total - 1`, in slot `(total - 1) % capacity`. */
    get total() {
      return total;
    },
    get size() {
      return size;
    },
    get pending() {
      return pending;
    },
    markDrawn() {
      pending = 0;
    },
    push(frame: SpectrumFrame) {
      const [lo, hi] = frame.frequencyRange;
      const frameScale = frame.scale ?? 'linear';
      const length = frame.values.length;
      if (!(hi > lo) || !Number.isFinite(hi - lo) || length < 1) return;
      if (frameScale === 'log' && !(lo > 0)) return;
      const { indices } = readingFor(length, lo, hi, frameScale);
      const row = next * bins;
      if (indices === null) {
        for (let i = 0; i < bins; i++) values[row + i] = frame.values[i]!;
      } else {
        for (let i = 0; i < bins; i++) {
          const at = indices[i]!;
          values[row + i] = at < 0 ? NaN : (frame.values[at] ?? NaN);
        }
      }
      next = (next + 1) % capacity;
      total++;
      size = Math.min(size + 1, capacity);
      pending = Math.min(pending + 1, capacity);
    },
  };
}
