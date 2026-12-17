import { createCanvas, type UiNode } from 'soundor:ui';

import type { SpectrogramTexture } from './texture';

/**
 * A scroll's picture at the display's size: each of the texture's slots
 * stretched once to a fixed run of whole device pixels, and the run laid out
 * twice, one after the other, so that the history across the ring's wrap is
 * one stretch of it. The display copies a window of it, unscaled, at a whole
 * pixel: the picture moves without a slot ever changing width, as it would
 * if the texture were stretched again for each position.
 */
export function createFilm(
  texture: SpectrogramTexture,
  slots: number,
  shown: number,
  orientation: 'horizontal' | 'vertical',
) {
  const horizontal = orientation === 'horizontal';
  const node: UiNode = createCanvas();
  let ctx = node.getContext('2d');
  let time = 0;
  let across = 0;
  /** Where the texture's slot `i` starts, in device pixels, for `i` up to `slots`. */
  let starts = new Float64Array(slots + 1);
  /** The run's length: where the second begins. */
  let period = 0;
  return {
    node,
    get ready() {
      return !!ctx;
    },
    /**
     * Sizes it for `time` device pixels showing `shown` slots, `across`
     * pixels wide: true where it had another size, and must be painted whole.
     */
    fit(nextTime: number, nextAcross: number) {
      if (nextTime === time && nextAcross === across) return false;
      time = nextTime;
      across = nextAcross;
      starts = new Float64Array(slots + 1);
      for (let i = 0; i <= slots; i++)
        starts[i] = Math.round((i * time) / shown);
      period = starts[slots]!;
      if (horizontal) {
        node.width = period * 2;
        node.height = across;
      } else {
        node.width = across;
        node.height = period * 2;
      }
      // The same context, for a canvas resized; asked again all the same.
      ctx = node.getContext('2d');
      return true;
    },
    /** Paints the texture's slot `i` (a column, or a row of a vertical one) in both runs. */
    paint(i: number) {
      if (!ctx || !period) return;
      ctx.imageSmoothingEnabled = false;
      const a = starts[i]!;
      const size = starts[i + 1]! - a;
      for (const at of [a, a + period]) {
        if (horizontal) {
          ctx.clearRect(at, 0, size, across);
          ctx.drawImage(
            texture.node,
            i,
            0,
            1,
            texture.height,
            at,
            0,
            size,
            across,
          );
        } else {
          ctx.clearRect(0, at, across, size);
          ctx.drawImage(
            texture.node,
            0,
            i,
            texture.width,
            1,
            0,
            at,
            across,
            size,
          );
        }
      }
    },
    /**
     * The whole device pixel in the first run at `slot`, a texture slot with
     * a fraction, within `[0, slots)`: between two slots' starts as far as
     * the fraction is.
     */
    pixelAt(slot: number) {
      const i = Math.floor(slot);
      const a = starts[i]!;
      return Math.round(a + (slot - i) * (starts[i + 1]! - a));
    },
  };
}

export type SpectrogramFilm = ReturnType<typeof createFilm>;
