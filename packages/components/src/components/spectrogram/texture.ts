import { createCanvas, type UiNode } from 'soundor:ui';

import { clamp, type Domain } from '../../internal/scale';

/** Colours in a palette: a level's fraction of the amplitude range, in 128 steps. */
export const PALETTE_SIZE = 128;

/**
 * A spectrogram's picture: one pixel per bin and time slot, on a canvas of
 * its own that is not in the tree, drawn onto the display stretched. Time
 * runs down it (`vertical`) or across it (`horizontal`, frequency up), as on
 * the display, so a frame is one row or one column of it. `reversed` lays
 * the slots bottom to top, so that a scroll's newest-first order down the
 * display is a run of rows.
 */
export interface SpectrogramTexture {
  node: UiNode;
  width: number;
  height: number;
  /** False where the runtime gives the canvas no 2D context. */
  ready: boolean;
  /** Colours a slot's levels into the picture (not yet put onto the canvas). */
  write(slot: number, levels: Float32Array, offset: number): void;
  /** Puts slots `from` to `to` (inclusive, not wrapping) onto the canvas. */
  put(from: number, to: number): void;
  /** Colours with a new palette and amplitude range from now on. */
  colour(palette: Uint32Array, amplitudeRange: Domain): void;
}

export function createTexture(
  slots: number,
  bins: number,
  orientation: 'horizontal' | 'vertical',
  reversed = false,
): SpectrogramTexture {
  const vertical = orientation === 'vertical';
  const width = vertical ? bins : slots;
  const height = vertical ? slots : bins;
  const node = createCanvas();
  node.width = width;
  node.height = height;
  const ctx = node.getContext('2d');
  const image = ctx?.createImageData(width, height);
  const pixels = image && new Uint32Array(image.data.buffer);
  let palette: Uint32Array = new Uint32Array(PALETTE_SIZE);
  let floor = 0;
  let span = 0;
  return {
    node,
    width,
    height,
    ready: !!(ctx && image && pixels),
    write(slot, levels, offset) {
      if (!pixels) return;
      const at = reversed ? slots - 1 - slot : slot;
      for (let i = 0; i < bins; i++) {
        const value = levels[offset + i]!;
        const n =
          span > 0 && Number.isFinite(value)
            ? clamp((value - floor) / span)
            : 0;
        const colour = palette[Math.round(n * (PALETTE_SIZE - 1))]!;
        // Frequency runs across a vertical picture, and up a horizontal one.
        pixels[vertical ? at * width + i : (bins - 1 - i) * width + at] =
          colour;
      }
    },
    put(first, last) {
      if (!ctx || !image) return;
      const from = reversed ? slots - 1 - last : first;
      const to = reversed ? slots - 1 - first : last;
      if (vertical)
        ctx.putImageData(image, 0, 0, 0, from, width, to - from + 1);
      else ctx.putImageData(image, 0, 0, from, 0, to - from + 1, height);
    },
    colour(next, [low, high]) {
      palette = next;
      floor = low;
      span = high - low;
    },
  };
}

/**
 * The colours a level takes, as packed RGBA (the byte order ImageData has):
 * drawn by the runtime itself, so any CSS colour a `colorMap` returns works.
 * Without a map, the theme's colour over the display's ground at the level's
 * strength, as a cell was once drawn with its alpha.
 */
export function paletteOf(
  colorMap: ((fraction: number) => string) | undefined,
  color: string,
  ground: string,
): Uint32Array {
  const node = createCanvas();
  node.width = PALETTE_SIZE;
  node.height = 1;
  const ctx = node.getContext('2d');
  if (!ctx) return new Uint32Array(PALETTE_SIZE);
  for (let i = 0; i < PALETTE_SIZE; i++) {
    const fraction = i / (PALETTE_SIZE - 1);
    ctx.globalAlpha = 1;
    if (colorMap) {
      ctx.fillStyle = colorMap(fraction);
      ctx.fillRect(i, 0, 1, 1);
    } else {
      ctx.fillStyle = ground;
      ctx.fillRect(i, 0, 1, 1);
      ctx.globalAlpha = fraction;
      ctx.fillStyle = color;
      ctx.fillRect(i, 0, 1, 1);
    }
  }
  const { data } = ctx.getImageData(0, 0, PALETTE_SIZE, 1);
  return new Uint32Array(data.slice().buffer);
}
