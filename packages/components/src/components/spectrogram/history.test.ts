import { expect, test } from 'vitest';

import { createHistory } from './history';

test('measures spectrum history ingestion', () => {
  const history = createHistory(192, 96, [20, 20000], 'log');
  const frame = {
    values: new Float32Array(1024).fill(-35),
    frequencyRange: [0, 24000] as const,
  };
  for (let i = 0; i < 10000; i++) history.push(frame);
  const start = performance.now();
  for (let i = 0; i < 100000; i++) history.push(frame);
  console.info(
    `100,000 frame ingests: ${(performance.now() - start).toFixed(2)} ms`,
  );
});

test('log mapping samples equal frequency ratios and owns a bounded copy of reused frames', () => {
  const history = createHistory(2, 3, [100, 400], 'log');
  const values = Float32Array.from([1, 2, 3, 4]);
  const frame = { values, frequencyRange: [100, 400] as const };
  history.push(frame);
  values.fill(6);
  expect([...history.values.slice(0, 3)]).toEqual([1, 2, 4]);
  history.markDrawn();
  history.push(frame);
  values.fill(9);
  history.push(frame);
  expect(history.size).toBe(2);
  expect(history.pending).toBe(2);
  expect(history.next).toBe(1);
  expect([...history.values]).toEqual([9, 9, 9, 6, 6, 6]);
});

test('a log frame on the display grid is copied as it is', () => {
  const history = createHistory(1, 4, [100, 800], 'log');
  // 100, 200, 400 and 800 Hz: equally spaced in octaves.
  const values = Float32Array.from([-10, -20, -30, -40]);
  history.push({ values, frequencyRange: [100, 800], scale: 'log' });
  expect([...history.values]).toEqual([-10, -20, -30, -40]);
});

test('a log frame on another grid is read where its own bins are', () => {
  // Display bins at 100, 200, 400 and 800 Hz; the frame's at 100, 200, 400,
  // 800 and 1600 Hz.
  const history = createHistory(1, 4, [100, 800], 'log');
  const values = Float32Array.from([-10, -20, -30, -40, -50]);
  history.push({ values, frequencyRange: [100, 1600], scale: 'log' });
  expect([...history.values]).toEqual([-10, -20, -30, -40]);
});

test('without a scale a frame is linear, as before', () => {
  // Display bins at 100, 200, 400 and 800 Hz; the frame's every 100 Hz.
  const history = createHistory(1, 4, [100, 800], 'log');
  const values = Float32Array.from({ length: 9 }, (_, i) => -10 * i);
  history.push({ values, frequencyRange: [0, 800] });
  expect([...history.values]).toEqual([-10, -20, -40, -80]);
});

test('a log frame that starts at 0 Hz or below is ignored', () => {
  const history = createHistory(1, 2, [100, 800], 'log');
  history.push({
    values: Float32Array.from([-10, -20]),
    frequencyRange: [0, 800],
    scale: 'log',
  });
  expect(history.size).toBe(0);
});
