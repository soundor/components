import { describe, expect, test } from 'vitest';

import {
  computePlacement,
  naturalSize,
  samePlacement,
  type PlacementOptions,
} from './placement';

const view = { x: 0, y: 0, width: 400, height: 300 };
const options: PlacementOptions = {
  side: 'bottom',
  align: 'start',
  offset: 4,
  alignOffset: 0,
  padding: 4,
  flip: true,
  scale: 1,
};
const field = { x: 40, y: 20, width: 120, height: 30 };

describe('popup placement', () => {
  test('sits on its side of the anchor, aligned to its start, centre or end', () => {
    const size = { width: 100, height: 80 };
    expect(computePlacement(field, size, view, options)).toMatchObject({
      x: 40,
      y: 54,
      side: 'bottom',
    });
    expect(
      computePlacement(field, size, view, { ...options, align: 'center' }).x,
    ).toBe(50);
    expect(
      computePlacement(field, size, view, { ...options, align: 'end' }).x,
    ).toBe(60);
    const right = computePlacement(field, size, view, {
      ...options,
      side: 'right',
      alignOffset: 3,
    });
    expect(right).toMatchObject({ x: 164, y: 23, side: 'right' });
  });

  test('flips to the other side only when it is short of room there and the other has more', () => {
    const low = { x: 40, y: 230, width: 120, height: 30 };
    const size = { width: 100, height: 80 };
    const flipped = computePlacement(low, size, view, options);
    expect(flipped.side).toBe('top');
    expect(flipped.y).toBe(230 - 4 - 80);
    expect(
      computePlacement(low, size, view, { ...options, flip: false }).side,
    ).toBe('bottom');
    // Short of room on both sides: the one with more, and a height to scroll in.
    const tall = computePlacement(
      { x: 40, y: 120, width: 120, height: 30 },
      { width: 100, height: 400 },
      view,
      options,
    );
    expect(tall.side).toBe('bottom');
    expect(tall.maxHeight).toBe(300 - 150 - 8);
    expect(tall.y + tall.maxHeight).toBeLessThanOrEqual(300 - 4);
    // Measured again at that height, it stays where it is: no flip back.
    const again = computePlacement(
      { x: 40, y: 120, width: 120, height: 30 },
      { width: 100, height: tall.maxHeight },
      view,
      options,
    );
    expect(samePlacement(tall, again)).toBe(true);
  });

  test('is held inside the bounds, whatever the anchor', () => {
    const size = { width: 160, height: 100 };
    // A context menu at the bottom-right corner.
    const corner = computePlacement(
      { x: 395, y: 298, width: 0, height: 0 },
      size,
      view,
      options,
    );
    expect(corner.side).toBe('top');
    expect(corner.x).toBe(400 - 4 - 160);
    expect(corner.y).toBe(298 - 4 - 100);
    // An anchor scrolled out of view to the left.
    const off = computePlacement(
      { x: -80, y: 20, width: 60, height: 20 },
      size,
      view,
      options,
    );
    expect(off.x).toBe(4);
    // A popup wider than the view is as wide as it can be.
    const wide = computePlacement(
      field,
      { width: 900, height: 50 },
      view,
      options,
    );
    expect(wide.x).toBe(4);
    expect(wide.maxWidth).toBe(392);
  });

  test('keeps to a safe area that is not the whole view', () => {
    const safe = { x: 50, y: 40, width: 300, height: 200 };
    const placed = computePlacement(
      { x: 20, y: 30, width: 0, height: 0 },
      { width: 100, height: 60 },
      safe,
      options,
    );
    expect(placed.x).toBe(54);
    expect(placed.y).toBe(44);
  });

  test('tracks the anchor centre even if movement is hidden by shifting and snapping', () => {
    const size = { width: 160, height: 80 };
    const anchor = { x: 4, y: 20, width: 40, height: 30 };
    const centred = { ...options, align: 'center' as const };
    const first = computePlacement(anchor, size, view, centred);
    const moved = computePlacement({ ...anchor, x: 4.5 }, size, view, centred);
    expect(first).toMatchObject({ x: 4, anchorOffset: 20 });
    expect(moved).toMatchObject({ x: 4, anchorOffset: 20.5 });
    expect(samePlacement(first, moved)).toBe(false);
  });

  test('lands on whole device pixels at any display scale', () => {
    const anchor = { x: 10.3, y: 10.3, width: 33.33, height: 20.2 };
    for (const scale of [1, 1.25, 1.5, 2]) {
      const placed = computePlacement(anchor, { width: 50, height: 50 }, view, {
        ...options,
        scale,
        align: 'center',
      });
      expect(Number.isInteger(Math.round(placed.x * scale * 1e9) / 1e9)).toBe(
        true,
      );
      expect(Number.isInteger(Math.round(placed.y * scale * 1e9) / 1e9)).toBe(
        true,
      );
    }
  });

  test('takes the edge padding rather than scroll when it is short by no more', () => {
    // 242 below the field, between its offset and the view's padding.
    const near = computePlacement(
      field,
      { width: 100, height: 245 },
      view,
      options,
    );
    expect(near).toMatchObject({ y: 54, side: 'bottom', maxHeight: 246 });
    const far = computePlacement(
      field,
      { width: 100, height: 247 },
      view,
      options,
    );
    expect(far).toMatchObject({ y: 54, side: 'bottom', maxHeight: 242 });
    // Above an anchor near the bottom: up to the top edge, not past it.
    const low = { x: 40, y: 250, width: 120, height: 30 };
    const above = computePlacement(low, { width: 100, height: 244 }, view, {
      ...options,
      side: 'top',
    });
    expect(above).toMatchObject({ y: 2, side: 'top', maxHeight: 246 });
    // Only along the side: across it, the padding stays.
    const wide = computePlacement(
      field,
      { width: 395, height: 80 },
      view,
      options,
    );
    expect(wide.x).toBe(4);
    expect(wide.maxWidth).toBe(392);
  });

  test('places by the size its content needs, not the maximum it is held to', () => {
    // 146 above the field, 142 below: neither fits 200.
    const middle = { x: 40, y: 154, width: 120, height: 30 };
    const view300 = { x: 0, y: 0, width: 400, height: 334 };
    const content = { width: 100, height: 200 };
    const first = computePlacement(middle, content, view300, options);
    expect(first).toMatchObject({ side: 'top', maxHeight: 146 });
    // Measured again, held to that maximum: still the content's 200.
    const measured = { width: 100, height: 146 };
    const size = naturalSize(measured, first, content);
    expect(size).toEqual(content);
    expect(computePlacement(middle, size, view300, options)).toEqual(first);
    // By the capped size it would have seemed to fit below, and flipped.
    expect(computePlacement(middle, measured, view300, options).side).toBe(
      'bottom',
    );
    // Under its maximum, a measure is the content's own: it shrank.
    expect(naturalSize({ width: 100, height: 90 }, first, content)).toEqual({
      width: 100,
      height: 90,
    });
  });

  test('is held to its own maximum where that is less than the room, never past the room', () => {
    const long = { width: 900, height: 900 };
    expect(
      computePlacement(field, long, view, {
        ...options,
        maxWidth: 150,
        maxHeight: 100,
      }),
    ).toMatchObject({
      width: 150,
      height: 100,
      maxWidth: 150,
      maxHeight: 100,
      side: 'bottom',
    });
    expect(
      computePlacement(field, long, view, {
        ...options,
        maxWidth: 5000,
        maxHeight: 5000,
      }),
    ).toEqual(computePlacement(field, long, view, options));
  });

  test('takes its side by the height it is held to, and stays there', () => {
    // 112 below, 152 above.
    const low = { x: 40, y: 160, width: 100, height: 20 };
    const content = { width: 100, height: 900 };
    const held = { ...options, maxHeight: 100 };
    // All its content would flip it; held to 100, it fits below.
    expect(computePlacement(low, content, view, options).side).toBe('top');
    const first = computePlacement(low, content, view, held);
    expect(first).toMatchObject({ side: 'bottom', maxHeight: 100 });
    // Measured again and again at its maximum, it is placed the same.
    let placed = first;
    let size = content;
    for (let i = 0; i < 4; i++) {
      size = naturalSize(placed, placed, size);
      placed = computePlacement(low, size, view, held);
      expect(placed).toEqual(first);
    }
  });

  test('held to a maximum neither side has room for, it flips once', () => {
    // 116 below, 146 above: neither has 200.
    const middle = { x: 40, y: 154, width: 100, height: 22 };
    const held = { ...options, maxHeight: 200 };
    // First measured at its own maximum, by its style.
    const first = computePlacement(
      middle,
      { width: 100, height: 200 },
      view,
      held,
    );
    expect(first).toMatchObject({ side: 'top', maxHeight: 146 });
    const size = naturalSize(first, first, { width: 100, height: 200 });
    expect(computePlacement(middle, size, view, held)).toEqual(first);
  });
});
