/**
 * The colours a theme gives, by role. Every theme has them all: a missing or
 * misspelled one does not compile.
 */
export interface ColorTokens {
  background: string;
  surface: string;
  /** What sits above the background: a Panel, a popup, a dialog. */
  surfaceElevated: string;
  /** Cut into a surface: a field, a switch's track. */
  surfaceInset: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textDisabled: string;
  textInverse: string;
  border: string;
  borderStrong: string;
  divider: string;
  accent: string;
  accentStrong: string;
  accentForeground: string;
  positive: string;
  warning: string;
  danger: string;
  /** A danger Button's label, on `danger` and `dangerStrong`. */
  dangerForeground: string;
  /** A danger Button's fill under the pointer. */
  dangerStrong: string;
  focus: string;
  /** Under a popup, menu or list: what lifts it off the editor. */
  shadow: string;
  /** Under a dialog: stronger than `shadow`, as a dialog is above menus. */
  shadowStrong: string;
  /** Over the editor, under a dialog: what dims what it blocks. */
  backdrop: string;
  /**
   * Under a dialog opened over another: lighter than `backdrop`, so the
   * two together dim the editor about as much as twice one would not.
   */
  backdropStacked: string;
  selected: string;
  selectedForeground: string;
  control: string;
  controlRim: string;
  track: string;
  trackFill: string;
  /** The ground of graphs, pads and meters. `display*` is the same in both themes. */
  display: string;
  displayGrid: string;
  displayAxis: string;
  displayText: string;
  displayMuted: string;
  displayPositive: string;
  displayWarning: string;
  displayDanger: string;
  lime: string;
  limeStrong: string;
  limeSoft: string;
  limeForeground: string;
  lavender: string;
  lavenderStrong: string;
  lavenderSoft: string;
  lavenderForeground: string;
  coral: string;
  coralStrong: string;
  coralSoft: string;
  coralForeground: string;
}

/** Light: warm neutral grounds. */
export const lightColors: ColorTokens = {
  background: '#eaece4',
  surface: '#dce0d4',
  surfaceElevated: '#f3f4ee',
  surfaceInset: '#d5d9cd',
  text: '#262b2e',
  textSecondary: '#5c6158',
  textMuted: '#656a5e',
  textDisabled: '#a5a99e',
  textInverse: '#eef1e6',
  border: '#c5ccba',
  borderStrong: '#9eae86',
  divider: '#cdd1c4',
  accent: '#c4e693',
  accentStrong: '#afce80',
  accentForeground: '#243027',
  positive: '#477028',
  warning: '#8a5e0c',
  danger: '#ad3f2e',
  dangerForeground: '#eef1e6',
  dangerStrong: '#9a3727',
  focus: '#9473ca',
  shadow: 'rgba(30, 34, 28, 0.22)',
  shadowStrong: 'rgba(16, 18, 26, 0.38)',
  backdrop: 'rgba(16, 18, 26, 0.28)',
  backdropStacked: 'rgba(16, 18, 26, 0.22)',
  selected: '#30362f',
  selectedForeground: '#e2f1c6',
  control: '#2b2f31',
  controlRim: '#525556',
  track: '#cecfc8',
  trackFill: '#5e6260',
  display: '#10121a',
  displayGrid: '#232630',
  displayAxis: '#3a3d4a',
  displayText: '#acabb9',
  displayMuted: '#7f8090',
  displayPositive: '#bce977',
  displayWarning: '#e9cf7a',
  displayDanger: '#f3a58e',
  lime: '#bce977',
  limeStrong: '#6b9a34',
  limeSoft: '#c4e693',
  limeForeground: '#243027',
  lavender: '#c0a5ff',
  lavenderStrong: '#7a5bb3',
  lavenderSoft: '#ddd2f5',
  lavenderForeground: '#2a2140',
  coral: '#f3a58e',
  coralStrong: '#c0583f',
  coralSoft: '#f5d3c8',
  coralForeground: '#45190f',
};

/**
 * Dark, "Ink": cool blue-charcoal grounds, chosen to match the display. The
 * display and the base voices are light's, `*Strong` is brighter than in
 * light, and `*Soft` stays light, for the dark `*Foreground` on it.
 */
export const darkColors: ColorTokens = {
  background: '#25272e',
  surface: '#1d1f25',
  surfaceElevated: '#2e3038',
  surfaceInset: '#17181e',
  text: '#e6e9f3',
  textSecondary: '#b2b5c3',
  textMuted: '#9c9fae',
  textDisabled: '#60636d',
  textInverse: '#eef1e6',
  border: '#42454f',
  borderStrong: '#6d738e',
  divider: '#393b44',
  accent: '#c4e693',
  accentStrong: '#afce80',
  accentForeground: '#243027',
  positive: '#a9d56a',
  warning: '#e3c46c',
  danger: '#f0907a',
  dangerForeground: '#45190f',
  dangerStrong: '#e58a70',
  focus: '#ab8ef0',
  shadow: 'rgba(0, 0, 0, 0.45)',
  shadowStrong: 'rgba(0, 0, 0, 0.6)',
  backdrop: 'rgba(0, 0, 0, 0.45)',
  backdropStacked: 'rgba(0, 0, 0, 0.35)',
  selected: '#4a4e5d',
  selectedForeground: '#e2f1c6',
  control: '#494b54',
  controlRim: '#7d808b',
  track: '#4d4f59',
  trackFill: '#aeb0bc',
  display: '#10121a',
  displayGrid: '#232630',
  displayAxis: '#3a3d4a',
  displayText: '#acabb9',
  displayMuted: '#7f8090',
  displayPositive: '#bce977',
  displayWarning: '#e9cf7a',
  displayDanger: '#f3a58e',
  lime: '#bce977',
  limeStrong: '#a3d05f',
  limeSoft: '#b5d888',
  limeForeground: '#243027',
  lavender: '#c0a5ff',
  lavenderStrong: '#a98be8',
  lavenderSoft: '#c9b8f2',
  lavenderForeground: '#2a2140',
  coral: '#f3a58e',
  coralStrong: '#e58a70',
  coralSoft: '#f0b9a8',
  coralForeground: '#45190f',
};

/** The tokens that do not depend on the theme. */
export const tokens = {
  spacing: {
    spaceXxs: 2,
    spaceXs: 4,
    spaceSm: 6,
    spaceMd: 8,
    spaceLg: 12,
    spaceXl: 16,
    spaceXxl: 24,
    spaceXxxl: 32,
  },
  radius: {
    radiusXs: 3,
    radiusSm: 4,
    radiusMd: 6,
    radiusLg: 8,
    radiusXl: 12,
    radiusFull: 999,
  },
  size: {
    knobSm: 48,
    knobMd: 64,
    knobLg: 84,
    controlHeightSm: 24,
    controlHeightMd: 30,
    controlHeightLg: 40,
    trackSm: 3,
    trackMd: 4,
    trackLg: 6,
    arcWidth: 3,
    borderHairline: 1,
    focusRing: 2,
  },
  opacity: {
    opacityPressed: 0.82,
    opacityDisabled: 0.45,
  },
  font: {
    sans: 'Geist',
    mono: 'Geist Mono',
  },
  typography: {
    display: {
      fontSize: 34,
      lineHeight: 40,
      fontWeight: 'bold',
      letterSpacing: -1.8,
    },
    section: {
      fontSize: 9,
      fontWeight: 'normal',
      letterSpacing: 1.8,
    },
    technical: {
      fontSize: 8,
      fontWeight: 'normal',
      letterSpacing: 1.4,
    },
    controlLabel: {
      fontSize: 12,
      fontWeight: 'bold',
      letterSpacing: 0.3,
    },
    title: {
      fontSize: 12,
      fontWeight: 'bold',
      letterSpacing: 0.3,
    },
    body: {
      fontSize: 11,
      lineHeight: 15,
      fontWeight: 'normal',
    },
    caption: {
      fontSize: 10,
      lineHeight: 13,
      fontWeight: 'normal',
    },
    button: {
      fontSize: 11,
      fontWeight: 'bold',
      letterSpacing: 0.4,
    },
    value: {
      fontSize: 11,
      fontWeight: 'normal',
    },
  },
} as const;
