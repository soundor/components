import type { Style, StyleProp } from '@soundor/react';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { ButtonState } from '../components/button/button';
import type { FaderState } from '../components/fader/fader';
import type { KnobState } from '../components/knob/knob';
import type { MenuItemState } from '../components/menu/menu';
import type {
  SegmentedControlState,
  SegmentState,
} from '../components/segmented-control/segmented-control';
import type {
  SelectOptionState,
  SelectState,
} from '../components/select/select';
import type {
  SelectableListActionState,
  SelectableListItemState,
} from '../components/selectable-list';
import type { SliderState } from '../components/slider/slider';
import type { TextFieldState } from '../components/text-field/text-field';
import type { ToggleState } from '../components/toggle/toggle';
import type { ValueFieldState } from '../components/value-field/value-field';
import { registerFonts } from './fonts';
import { darkColors, lightColors, tokens, type ColorTokens } from './tokens';

export { registerFonts } from './fonts';
export type { ColorTokens } from './tokens';

export type ControlSize = 'sm' | 'md' | 'lg';
export type AccentColor = 'lime' | 'lavender' | 'coral';
export type ControlColor = 'neutral' | AccentColor;

type Variable<T> = T extends string
  ? string
  : T extends number
    ? number
    : {
        -readonly [K in keyof T]: K extends 'fontWeight'
          ? Style['fontWeight']
          : Variable<T[K]>;
      };

type Override<T> = T extends object ? { [K in keyof T]?: Override<T[K]> } : T;

export interface ComponentSlots {
  Button: 'root' | 'label';
  Toggle: 'root' | 'label' | 'indicator' | 'track' | 'mixed' | 'icon';
  SegmentedControl: 'root' | 'segment' | 'label';
  Select:
    | 'root'
    | 'label'
    | 'control'
    | 'value'
    | 'icon'
    | 'description'
    | 'popup'
    | 'option';
  /**
   * DropdownMenu's and ContextMenu's menu, and its submenus: `root` is a
   * surface, `heading` a `Menu.Label`, `chevron` a `Menu.SubTrigger`'s
   * trailing chevron, `itemOpen` a `Menu.SubTrigger` while its submenu is
   * open, over `item`, and `footer` the `Menu.Footer` with its divider.
   */
  Menu:
    | 'root'
    | 'item'
    | 'itemOpen'
    | 'label'
    | 'icon'
    | 'chevron'
    | 'separator'
    | 'heading'
    | 'footer';
  Popover: 'root';
  /**
   * A Dialog's and an AlertDialog's parts: `root` is the surface, `header`
   * holds the title, description and `close` (Dialog.Close), `body` is the
   * content that scrolls, inside its hairlines, and `backdrop` dims the
   * editor under it.
   */
  Dialog:
    | 'backdrop'
    | 'root'
    | 'header'
    | 'title'
    | 'description'
    | 'body'
    | 'actions'
    | 'close';
  Tooltip: 'root' | 'label';
  PopupArrow: 'root';
  Knob: 'root' | 'control' | 'label' | 'value' | 'mixed';
  Slider: 'root' | 'control' | 'label' | 'value' | 'track' | 'thumb' | 'mixed';
  Fader: 'root' | 'control' | 'label' | 'value' | 'track' | 'thumb' | 'mixed';
  ValueField: 'root' | 'control' | 'label' | 'input' | 'mixed';
  TextField: 'root' | 'control' | 'label' | 'input' | 'message';
  LevelMeter: 'root' | 'channel' | 'track' | 'indicator' | 'label';
  Plot: 'root' | 'canvas' | 'title' | 'note';
  PlotMarker: 'root';
  Spectrogram: 'root' | 'canvas';
  FrequencyKeyboard: 'root' | 'canvas';
  SelectableList:
    | 'root'
    | 'item'
    | 'label'
    | 'section'
    | 'heading'
    | 'actions'
    | 'action';
  XYPad: 'root' | 'canvas' | 'title' | 'note' | 'value';
  EnvelopeEditor: 'root' | 'plot' | 'handle' | 'values' | 'label' | 'value';
  Panel: 'root' | 'header' | 'title' | 'content';
  ControlGroup: 'root' | 'title' | 'content';
  EmptyState: 'root' | 'icon' | 'title' | 'description' | 'actions';
  Divider: 'root';
  ResizeGrip: 'root' | 'icon';
}

type ComponentName = keyof ComponentSlots;

/**
 * The state a slot's style function is given, by component and slot. A
 * component's slots missing here take styles only.
 */
export interface ComponentStates {
  Toggle: Record<ComponentSlots['Toggle'], ToggleState>;
  Button: Record<ComponentSlots['Button'], ButtonState>;
  /** Dialog.Close is a Button: its `close` slot is given the Button's state. */
  Dialog: { close: ButtonState };
  Knob: Record<ComponentSlots['Knob'], KnobState>;
  Slider: Record<ComponentSlots['Slider'], SliderState>;
  Fader: Record<ComponentSlots['Fader'], FaderState>;
  ValueField: Record<ComponentSlots['ValueField'], ValueFieldState>;
  TextField: Record<ComponentSlots['TextField'], TextFieldState>;
  SegmentedControl: {
    root: SegmentedControlState;
    segment: SegmentState;
    label: SegmentState;
  };
  Select: Record<
    'root' | 'label' | 'control' | 'value' | 'icon' | 'description',
    SelectState
  > & { option: SelectOptionState };
  /** A row's parts, for the row: `Menu.Item`, `Menu.SubTrigger`, an option. */
  Menu: Record<
    'item' | 'itemOpen' | 'label' | 'icon' | 'chevron',
    MenuItemState
  >;
  SelectableList: Record<
    'item' | 'label' | 'actions',
    SelectableListItemState
  > & { action: SelectableListActionState };
}

type SlotState<K extends ComponentName, S> = K extends keyof ComponentStates
  ? S extends keyof ComponentStates[K]
    ? ComponentStates[K][S]
    : never
  : never;

/**
 * A slot's style: a style, or a function of the component's state that
 * returns one, called on each render. A property the function leaves
 * undefined keeps the style under it.
 */
export type SlotStyle<State> =
  | Style
  | ((state: State) => Style | false | null | undefined);

export type SlotStyles<K extends ComponentName> = {
  [S in ComponentSlots[K]]?: [SlotState<K, S>] extends [never]
    ? Style
    : SlotStyle<SlotState<K, S>>;
};
export interface StyleProps<K extends ComponentName> {
  /** Root styles applied after design tokens and theme slots. */
  style?: StyleProp;
  /**
   * Styles for individual component parts: a style, or, for a component
   * with a state, a function of it.
   */
  styles?: SlotStyles<K>;
}

type AnySlotStyle = SlotStyle<never> | undefined;

/**
 * A slot style for a state: the style, or the function's result, without
 * the properties it leaves undefined, so they keep the style under them.
 */
function resolve(style: AnySlotStyle, state: unknown): Style | undefined {
  if (typeof style !== 'function') return style;
  const result = (
    style as (state: unknown) => Style | false | null | undefined
  )(state);
  if (!result) return undefined;
  const set: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(result))
    if (value !== undefined) set[key] = value;
  return set as Style;
}

/**
 * A slot style over another: two styles merge property by property; with a
 * function on either side, both are called and their results merged.
 */
function compose(under: AnySlotStyle, over: AnySlotStyle): AnySlotStyle {
  if (under === undefined) return over;
  if (over === undefined) return under;
  if (typeof under !== 'function' && typeof over !== 'function')
    return { ...under, ...over };
  return (state: never) => ({
    ...resolve(under, state),
    ...resolve(over, state),
  });
}

export type Theme = Variable<typeof tokens> & {
  color: ColorTokens;
  components: { [K in ComponentName]?: SlotStyles<K> };
};
export type ThemeOverrides = Override<Omit<Theme, 'components'>> & {
  components?: Theme['components'];
};

/** The themes the library has, by name. */
export type ThemeName = 'light' | 'dark';

/** Warm neutral grounds, with dark displays. */
export const lightTheme: Theme = {
  ...tokens,
  color: lightColors,
  components: {},
};

/** Cool blue-charcoal grounds that match the displays: the default. */
export const darkTheme: Theme = {
  ...tokens,
  color: darkColors,
  components: {},
};

const themes: Readonly<Record<ThemeName, Theme>> = {
  light: lightTheme,
  dark: darkTheme,
};

/** What components use without a ThemeProvider: dark. */
export const defaultTheme: Theme = darkTheme;

/**
 * A theme's colours, by name, over what a parent sets otherwise: its
 * spacing, type and component slots stay.
 */
function named(name: ThemeName): ThemeOverrides {
  if (!Object.hasOwn(themes, name))
    throw new Error(
      `ThemeProvider: there is no theme ${JSON.stringify(name)}; use 'light', 'dark' or a theme object.`,
    );
  return { color: themes[name].color };
}

export function createTheme(
  overrides: ThemeOverrides = {},
  parent = defaultTheme,
): Theme {
  const typography = { ...parent.typography };
  for (const key of Object.keys(
    overrides.typography ?? {},
  ) as (keyof Theme['typography'])[]) {
    Object.assign(typography, {
      [key]: { ...typography[key], ...overrides.typography?.[key] },
    });
  }
  const components = { ...parent.components };
  for (const component of Object.keys(
    overrides.components ?? {},
  ) as ComponentName[]) {
    const inherited = parent.components[component] as
      | Record<string, AnySlotStyle>
      | undefined;
    const changes = overrides.components?.[component] as
      | Record<string, AnySlotStyle>
      | undefined;
    const slots = { ...inherited };
    for (const [slot, style] of Object.entries(changes ?? {})) {
      slots[slot] = compose(inherited?.[slot], style);
    }
    Object.assign(components, { [component]: slots });
  }
  return {
    color: { ...parent.color, ...overrides.color },
    font: { ...parent.font, ...overrides.font },
    typography,
    spacing: { ...parent.spacing, ...overrides.spacing },
    radius: { ...parent.radius, ...overrides.radius },
    size: { ...parent.size, ...overrides.size },
    opacity: { ...parent.opacity, ...overrides.opacity },
    components,
  };
}

const ThemeContext = createContext(defaultTheme);

export interface ThemeProviderProps {
  /**
   * A theme by name, which sets every colour and keeps the rest of the
   * theme around it; or overrides of that theme, such as `createTheme`'s.
   * It can change at any time: what is mounted stays, in the new theme.
   */
  theme: ThemeName | ThemeOverrides;
  children: ReactNode;
}

/** The theme of the components inside it. The nearest provider wins. */
export function ThemeProvider({ theme, children }: ThemeProviderProps) {
  const parent = useContext(ThemeContext);
  const resolved = useMemo(
    () => createTheme(typeof theme === 'string' ? named(theme) : theme, parent),
    [theme, parent],
  );
  return (
    <ThemeContext.Provider value={resolved}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

function useFontsReady(theme: Theme) {
  const usesDefaultFonts =
    theme.font.sans === defaultTheme.font.sans ||
    theme.font.mono === defaultTheme.font.mono;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!usesDefaultFonts) return;
    let mounted = true;
    void registerFonts().then(
      () => {
        if (mounted) setReady(true);
      },
      () => {},
    );
    return () => {
      mounted = false;
    };
  }, [usesDefaultFonts]);
  return !usesDefaultFonts || ready;
}

/** The state argument a slot takes: one for a slot with a state, else none. */
type StateArgs<K extends ComponentName, S> = [SlotState<K, S>] extends [never]
  ? []
  : [state: SlotState<K, S>];

export function useComponent<K extends ComponentName>(
  name: K,
  props: StyleProps<K>,
) {
  const theme = useTheme();
  const fontsReady = useFontsReady(theme);
  const themed = theme.components[name] as
    | Record<string, AnySlotStyle>
    | undefined;
  const own = props.styles as Record<string, AnySlotStyle> | undefined;
  /** The theme's and the instance's style of a slot, for the state. */
  const styleOf = <S extends ComponentSlots[K]>(
    key: S,
    ...[state]: StateArgs<K, S>
  ): Style => ({
    ...resolve(themed?.[key], state),
    ...resolve(own?.[key], state),
  });
  return {
    theme,
    fontsReady,
    styleOf,
    slot: <S extends ComponentSlots[K]>(
      key: S,
      base?: StyleProp,
      ...[state]: StateArgs<K, S>
    ): StyleProp => [
      base,
      resolve(themed?.[key], state),
      resolve(own?.[key], state),
      key === 'root' && props.style,
    ],
  };
}

export type TextToken = keyof Theme['typography'];

export function textStyle(
  theme: Theme,
  token: TextToken,
  color?: string,
): Style {
  return {
    ...theme.typography[token],
    fontFamily: token === 'value' ? theme.font.mono : theme.font.sans,
    color:
      color ??
      (token === 'value' || token === 'caption'
        ? theme.color.textSecondary
        : token === 'technical' || token === 'section'
          ? theme.color.textMuted
          : theme.color.text),
  };
}

export function controlHeight(theme: Theme, size: ControlSize) {
  return {
    sm: theme.size.controlHeightSm,
    md: theme.size.controlHeightMd,
    lg: theme.size.controlHeightLg,
  }[size];
}

export function ring(theme: Theme, visible: boolean, offset = 2): Style {
  return {
    outlineWidth: visible ? theme.size.focusRing : 0,
    outlineOffset: offset,
    outlineColor: theme.color.focus,
  };
}

/** Whether a control's `color` names one of the theme's accents. */
export function isControlColor(color: string): color is ControlColor {
  return (
    color === 'neutral' ||
    color === 'lime' ||
    color === 'lavender' ||
    color === 'coral'
  );
}

/**
 * The shades a control's `color` resolves to: an accent's, from the theme,
 * or one colour for each but `soft`, which is the selected surface.
 */
export function accents(theme: Theme, color: ControlColor | (string & {})) {
  const c = theme.color;
  if (!isControlColor(color))
    return {
      fill: color,
      mark: color,
      soft: c.selected,
      edge: color,
      foreground: color,
    };
  if (color === 'neutral')
    return {
      fill: c.trackFill,
      mark: c.accent,
      soft: c.accent,
      edge: c.accentStrong,
      foreground: c.accentForeground,
    };
  return {
    fill: c[`${color}Strong`],
    mark: c[color],
    soft: c[`${color}Soft`],
    edge: c[`${color}Strong`],
    foreground: c[`${color}Foreground`],
  };
}
