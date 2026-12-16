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
 * gives, and each canvas's context records its fills.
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
  const context = () =>
    new Proxy({} as Record<string | symbol, unknown>, {
      get(target, key) {
        if (key in target) return target[key];
        if (key === 'measureText') return () => ({ width: 5 });
        if (key === 'fillRect')
          return (x: number, y: number, w: number, h: number) =>
            fills.push({ color: String(target['fillStyle']), x, y, w, h });
        if (key === 'createImageData' || key === 'getImageData')
          return (w: number, h: number) => ({
            width: w,
            height: h,
            data: new Uint8ClampedArray(w * h * 4),
          });
        return () => {};
      },
      set(target, key, value) {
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
  return { fills, resize };
}
