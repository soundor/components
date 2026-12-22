import { createCanvas } from 'soundor:ui';
import { vi } from 'vitest';

import { formatters, parsers, type RangeParameter } from './index';

export function parameter(initial = 0.5) {
  let value = initial;
  const listeners = new Set<(value: number) => void>();
  return {
    info: { label: 'Gain', min: 0, max: 1, default: initial },
    get: () => value,
    set: vi.fn<RangeParameter['set']>((next) => {
      value = next;
      for (const listener of listeners) listener(next);
    }),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    beginGesture: vi.fn<RangeParameter['beginGesture']>(),
    endGesture: vi.fn<RangeParameter['endGesture']>(),
    toNormalized: (next = value) => next ** 0.5,
    fromNormalized: (normalized) => normalized ** 2,
    format: formatters.percent,
    parse: parsers.number,
  } satisfies RangeParameter;
}

/** A choice parameter, as generated: options with labels, set with history. */
export function choice<const T extends string>(
  options: readonly { value: T; label: string }[],
  initial: T,
  access: 'automatable' | 'manual' | 'readOnly' = 'automatable',
) {
  let value = initial;
  const listeners = new Set<(value: T) => void>();
  return {
    info: { label: 'Filter Type', default: initial, options, access },
    get: () => value,
    set: vi.fn<(next: T, options?: { history?: unknown }) => void>((next) => {
      value = next;
      for (const listener of listeners) listener(next);
    }),
    subscribe: (listener: (value: T) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Canvases that draw, for a display's tests: the simulated runtime has no
 * layout and no 2D context, so a ResizeObserver reports the size `resize`
 * gives, and each canvas's context records its fills, the colours it is set
 * to paint with and the images it draws. A canvas that is not in the tree (a picture a display draws from)
 * keeps its pixels: flat `#rrggbb` fills, at their `globalAlpha`,
 * `putImageData`, `clearRect`, and another such canvas drawn with
 * `drawImage` (nearest pixel, unblended), read back with `pixelsOf`. Restore with
 * `vi.restoreAllMocks()`.
 */
export function stubCanvases() {
  const observers = new Map<unknown, ResizeObserverCallback>();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly callback: ResizeObserverCallback) {}
      observe(node: unknown) {
        observers.set(node, this.callback);
      }
      unobserve() {}
      disconnect() {}
    },
  );
  /** Each rectangle filled: its colour and place, in the canvas's units. */
  const fills: { color: string; x: number; y: number; w: number; h: number }[] =
    [];
  /** Each colour a canvas in the tree was set to fill or stroke with. */
  const paints: string[] = [];
  /** Each image drawn: its source, the part of it, and where it went. */
  const draws: {
    source: unknown;
    from: [number, number, number, number];
    to: [number, number, number, number];
  }[] = [];
  /** The pixels of each canvas not in the tree, RGBA row by row. */
  const rasters = new WeakMap<
    object,
    { width: number; height: number; data: Uint8ClampedArray }
  >();
  const offscreen = Object.getPrototypeOf(createCanvas()) as {
    getContext: (type: string) => unknown;
  };
  vi.spyOn(offscreen, 'getContext').mockImplementation(function (this: {
    width?: number;
    height?: number;
  }) {
    const width = Number(this.width ?? 300);
    const height = Number(this.height ?? 150);
    const raster = {
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    };
    rasters.set(this, raster);
    return rasterContext(raster, (node) => rasters.get(node as object));
  });
  const context = () =>
    new Proxy({} as Record<string | symbol, unknown>, {
      get(target, key) {
        if (key in target) return target[key];
        if (key === 'measureText') return () => ({ width: 5 });
        if (key === 'fillRect')
          return (x: number, y: number, w: number, h: number) =>
            fills.push({ color: String(target['fillStyle']), x, y, w, h });
        if (key === 'drawImage')
          return (source: unknown, ...args: number[]) => {
            const [sx, sy, sw, sh, dx, dy, dw, dh] =
              args.length === 8 ? args : [0, 0, 0, 0, ...args, 0, 0];
            draws.push({
              source,
              from: [sx!, sy!, sw!, sh!],
              to: [dx!, dy!, dw!, dh!],
            });
          };
        if (key === 'createImageData' || key === 'getImageData')
          return (w: number, h: number) => ({
            width: w,
            height: h,
            data: new Uint8ClampedArray(w * h * 4),
          });
        return () => {};
      },
      set(target, key, value) {
        if (key === 'fillStyle' || key === 'strokeStyle')
          paints.push(String(value));
        target[key] = value;
        return true;
      },
    });
  /** Lays a canvas out at a size, and gives it a context. */
  const resize = (
    node: { getContext?: unknown },
    width: number,
    height: number,
  ) => {
    const ctx = context();
    Object.defineProperty(node, 'getContext', {
      value: () => ctx,
      configurable: true,
    });
    const size = [{ inlineSize: width, blockSize: height }];
    observers.get(node)?.(
      [
        {
          target: node,
          contentRect: { x: 0, y: 0, width, height, top: 0, left: 0 },
          borderBoxSize: size,
          contentBoxSize: size,
          devicePixelContentBoxSize: size,
        },
      ] as unknown as ResizeObserverEntry[],
      {} as ResizeObserver,
    );
  };
  /** A canvas's pixel at (x, y), as 'r,g,b,a', if it is not in the tree. */
  const pixelsOf = (node: unknown) => {
    const raster = rasters.get(node as object);
    return (
      raster && {
        width: raster.width,
        height: raster.height,
        at: (x: number, y: number) =>
          [
            ...raster.data.slice(
              (y * raster.width + x) * 4,
              (y * raster.width + x) * 4 + 4,
            ),
          ].join(),
      }
    );
  };
  return { fills, paints, draws, pixelsOf, resize };
}

interface Raster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** A 2D context over pixels, for the few calls displays make off screen. */
function rasterContext(
  raster: Raster,
  rasterOf: (node: unknown) => Raster | undefined,
) {
  const { width, height, data } = raster;
  const state = { fillStyle: '#000000', globalAlpha: 1 };
  const rgb = (color: string) => {
    const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
    if (!hex)
      throw new Error(`The test canvas fills #rrggbb only, not ${color}`);
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };
  return {
    ...state,
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(value: string) {
      state.fillStyle = value;
    },
    get globalAlpha() {
      return state.globalAlpha;
    },
    set globalAlpha(value: number) {
      state.globalAlpha = value;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      const [r, g, b] = rgb(state.fillStyle);
      const alpha = state.globalAlpha;
      for (let py = Math.max(0, y); py < Math.min(height, y + h); py++)
        for (let px = Math.max(0, x); px < Math.min(width, x + w); px++) {
          const i = (py * width + px) * 4;
          const under = data[i + 3]! / 255;
          const out = alpha + under * (1 - alpha);
          const mix = (c: number, k: number) =>
            out ? (c * alpha + data[i + k]! * under * (1 - alpha)) / out : 0;
          data[i] = mix(r!, 0);
          data[i + 1] = mix(g!, 1);
          data[i + 2] = mix(b!, 2);
          data[i + 3] = out * 255;
        }
    },
    clearRect(x: number, y: number, w: number, h: number) {
      for (let py = Math.max(0, y); py < Math.min(height, y + h); py++)
        data.fill(
          0,
          (py * width + Math.max(0, x)) * 4,
          (py * width + Math.min(width, x + w)) * 4,
        );
    },
    drawImage(
      source: unknown,
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
    ) {
      const from = rasterOf(source);
      if (!from || dw <= 0 || dh <= 0) return;
      for (let py = Math.max(0, dy); py < Math.min(height, dy + dh); py++)
        for (let px = Math.max(0, dx); px < Math.min(width, dx + dw); px++) {
          const col = Math.floor(sx + ((px - dx + 0.5) * sw) / dw);
          const row = Math.floor(sy + ((py - dy + 0.5) * sh) / dh);
          const at = (row * from.width + col) * 4;
          data.set(from.data.subarray(at, at + 4), (py * width + px) * 4);
        }
    },
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    getImageData: (x: number, y: number, w: number, h: number) => {
      const out = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++)
        out.set(
          data.subarray(
            ((y + row) * width + x) * 4,
            ((y + row) * width + x + w) * 4,
          ),
          row * w * 4,
        );
      return { width: w, height: h, data: out };
    },
    putImageData(
      image: { width: number; data: Uint8ClampedArray },
      dx: number,
      dy: number,
      dirtyX = 0,
      dirtyY = 0,
      dirtyWidth = image.width,
      dirtyHeight = image.data.length / 4 / image.width,
    ) {
      for (let row = dirtyY; row < dirtyY + dirtyHeight; row++)
        for (let col = dirtyX; col < dirtyX + dirtyWidth; col++) {
          const from = (row * image.width + col) * 4;
          const to = ((dy + row) * width + dx + col) * 4;
          data.set(image.data.subarray(from, from + 4), to);
        }
    },
  };
}
