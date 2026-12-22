import { expect, test } from 'vitest';

import { darkTheme, defaultTheme, lightTheme, type ColorTokens } from './index';
import { accents } from './index';

type Token = keyof ColorTokens;

/** The design's values: light, dark. They are final. */
const design: Record<Token, readonly [light: string, dark: string]> = {
  background: ['#eaece4', '#25272e'],
  surface: ['#dce0d4', '#1d1f25'],
  surfaceElevated: ['#f3f4ee', '#2e3038'],
  surfaceInset: ['#d5d9cd', '#17181e'],
  text: ['#262b2e', '#e6e9f3'],
  textSecondary: ['#5c6158', '#b2b5c3'],
  textMuted: ['#656a5e', '#9c9fae'],
  textDisabled: ['#a5a99e', '#60636d'],
  textInverse: ['#eef1e6', '#eef1e6'],
  border: ['#c5ccba', '#42454f'],
  borderStrong: ['#9eae86', '#6d738e'],
  divider: ['#cdd1c4', '#393b44'],
  accent: ['#c4e693', '#c4e693'],
  accentStrong: ['#afce80', '#afce80'],
  accentForeground: ['#243027', '#243027'],
  positive: ['#477028', '#a9d56a'],
  warning: ['#8a5e0c', '#e3c46c'],
  danger: ['#ad3f2e', '#f0907a'],
  dangerForeground: ['#eef1e6', '#45190f'],
  dangerStrong: ['#9a3727', '#e58a70'],
  focus: ['#9473ca', '#ab8ef0'],
  shadow: ['rgba(30, 34, 28, 0.22)', 'rgba(0, 0, 0, 0.45)'],
  shadowStrong: ['rgba(16, 18, 26, 0.38)', 'rgba(0, 0, 0, 0.6)'],
  backdrop: ['rgba(16, 18, 26, 0.28)', 'rgba(0, 0, 0, 0.45)'],
  backdropStacked: ['rgba(16, 18, 26, 0.22)', 'rgba(0, 0, 0, 0.35)'],
  selected: ['#30362f', '#4a4e5d'],
  selectedForeground: ['#e2f1c6', '#e2f1c6'],
  control: ['#2b2f31', '#494b54'],
  controlRim: ['#525556', '#7d808b'],
  track: ['#cecfc8', '#4d4f59'],
  trackFill: ['#5e6260', '#aeb0bc'],
  display: ['#10121a', '#10121a'],
  displayGrid: ['#232630', '#232630'],
  displayAxis: ['#3a3d4a', '#3a3d4a'],
  displayText: ['#acabb9', '#acabb9'],
  displayMuted: ['#7f8090', '#7f8090'],
  displayPositive: ['#bce977', '#bce977'],
  displayWarning: ['#e9cf7a', '#e9cf7a'],
  displayDanger: ['#f3a58e', '#f3a58e'],
  lime: ['#bce977', '#bce977'],
  limeStrong: ['#6b9a34', '#a3d05f'],
  limeSoft: ['#c4e693', '#b5d888'],
  limeForeground: ['#243027', '#243027'],
  lavender: ['#c0a5ff', '#c0a5ff'],
  lavenderStrong: ['#7a5bb3', '#a98be8'],
  lavenderSoft: ['#ddd2f5', '#c9b8f2'],
  lavenderForeground: ['#2a2140', '#2a2140'],
  coral: ['#f3a58e', '#f3a58e'],
  coralStrong: ['#c0583f', '#e58a70'],
  coralSoft: ['#f5d3c8', '#f0b9a8'],
  coralForeground: ['#45190f', '#45190f'],
};

test('both themes have the same tokens, with the values of the design', () => {
  const names = Object.keys(design).sort();
  expect(Object.keys(lightTheme.color).sort()).toEqual(names);
  expect(Object.keys(darkTheme.color).sort()).toEqual(names);
  for (const [name, [light, dark]] of Object.entries(design)) {
    expect(lightTheme.color[name as Token], `light ${name}`).toBe(light);
    expect(darkTheme.color[name as Token], `dark ${name}`).toBe(dark);
  }
});

test('dark is the default, and the themes share everything but colours', () => {
  expect(defaultTheme).toBe(darkTheme);
  expect({ ...lightTheme, color: null }).toEqual({ ...darkTheme, color: null });
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}

const grounds = [
  'background',
  'surface',
  'surfaceElevated',
  'surfaceInset',
] as const;

// textDisabled is exempt, as WCAG exempts disabled controls.
const pairs: readonly (readonly [Token, readonly Token[], number])[] = [
  ['text', grounds, 4.5],
  ['textSecondary', grounds, 4.5],
  ['textMuted', grounds, 4.5],
  ['positive', ['background', 'surfaceElevated', 'surface'], 4.5],
  ['warning', ['background', 'surfaceElevated'], 4.5],
  ['danger', ['background', 'surfaceElevated'], 4.5],
  ['dangerForeground', ['danger', 'dangerStrong'], 4.5],
  ['accentForeground', ['accent'], 4.5],
  ['selectedForeground', ['selected'], 4.5],
  ['limeForeground', ['lime', 'limeSoft'], 4.5],
  ['lavenderForeground', ['lavender', 'lavenderSoft'], 4.5],
  ['coralForeground', ['coral', 'coralSoft'], 4.5],
  ['focus', ['background', 'surfaceElevated', 'surfaceInset'], 3],
  ['controlRim', ['background', 'surfaceElevated'], 3],
  ['trackFill', ['track'], 3],
  // A switch's off thumb on its track.
  ['textSecondary', ['surfaceInset'], 3],
];

test.each(
  pairs.flatMap(([on, unders, least]) =>
    unders.map((under) => [on, under, least] as const),
  ),
)('in dark, %s on %s has a contrast of at least %s', (on, under, least) => {
  const c = darkTheme.color;
  expect(contrast(c[on], c[under])).toBeGreaterThanOrEqual(least);
});

test('accents come from the theme they are asked of', () => {
  expect(accents(lightTheme, 'coral').fill).toBe('#c0583f');
  expect(accents(darkTheme, 'coral').fill).toBe('#e58a70');
});
