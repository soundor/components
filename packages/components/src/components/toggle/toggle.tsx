import { Pressable, View } from '@soundor/react';

import { extraActions, type HostProps } from '../../internal/host';
import type { MixedProps } from '../../internal/mixed';
import { useControlValue, type ComponentParameter } from '../../internal/range';
import {
  accents,
  controlHeight,
  isControlColor,
  ring,
  textStyle,
  useComponent,
  type ControlColor,
  type ControlSize,
  type StyleProps,
} from '../../theme';
import type { ActionProps } from '../shared/action';
import { Content } from '../shared/content';
import {
  colorOf,
  drawIcon,
  type IconRenderer,
  type IconType,
} from '../shared/icon';

/**
 * A Toggle's state: what its slot style functions and its `renderIcon` are
 * given.
 */
export interface ToggleState {
  /** On, and not mixed. */
  on: boolean;
  mixed: boolean;
  hovered: boolean;
  pressed: boolean;
  /** It has keyboard focus and shows it, with its focus ring. */
  focusVisible: boolean;
  /** Disabled, or bound to a read-only parameter. */
  disabled: boolean;
}

export interface ToggleProps
  extends ActionProps, HostProps, StyleProps<'Toggle'>, MixedProps {
  parameter?: ComponentParameter<boolean>;
  /**
   * The visible label, and the accessible name. With `iconOnly` it is the
   * accessible name only.
   */
  label?: string;
  /**
   * An icon component, such as one from `@soundor/icons`, drawn at the
   * toggle's icon size in its label's colour. The button variant shows it in
   * place of the indicator, the chip before the label. Not used by the
   * switch variant.
   */
  icon?: IconType;
  /**
   * Draws the icon's place for the toggle's state, in place of drawing
   * `icon`: given the state, the props to spread (the icon's size and the
   * label's colour), and `icon`. It may draw any other glyph of that size.
   */
  renderIcon?: IconRenderer<ToggleState>;
  /**
   * Show the icon alone, in a square of the size's height. `label` stays the
   * accessible name. Needs `icon` or `renderIcon`; button and chip variants
   * only.
   */
  iconOnly?: boolean;
  offLabel?: string;
  value?: boolean;
  defaultValue?: boolean;
  onChange?: (on: boolean) => void;
  /** What a press applies while mixed. Defaults to 'on'. */
  mixedPress?: 'on' | 'off';
  variant?: 'button' | 'chip' | 'switch';
  size?: ControlSize;
  /**
   * The colour while on: one of the theme's accents, or any colour. An
   * accent fills a button with its soft shade and colours its label and
   * edge; any other colour is used for the label, icon and edge, over the
   * selected surface, and for a chip's label in place of positive green.
   */
  color?: ControlColor | (string & {});
}

export function Toggle({
  parameter,
  label = parameter?.info.label,
  icon,
  renderIcon,
  iconOnly = false,
  offLabel,
  value,
  defaultValue = false,
  mixed = false,
  mixedPress = 'on',
  onChange,
  variant = 'button',
  size = 'md',
  color = 'neutral',
  ref,
  accessibilityActions,
  onAccessibilityAction,
  ...props
}: ToggleProps) {
  const hasIcon = icon != null || renderIcon !== undefined;
  if (variant === 'switch' && (hasIcon || iconOnly))
    throw new Error(
      'Toggle: `icon`, `renderIcon` and `iconOnly` are for the button and chip variants, not variant="switch".',
    );
  if (iconOnly && !hasIcon)
    throw new Error('Toggle: `iconOnly` needs an `icon` or a `renderIcon`.');
  const host = { accessibilityActions, onAccessibilityAction };
  const { theme, slot, styleOf } = useComponent('Toggle', props);
  const c = theme.color;
  const accent = accents(theme, color);
  const own = useControlValue(parameter, value, defaultValue);
  const on = !mixed && own.value;
  const disabled = props.disabled || parameter?.info.access === 'readOnly';
  const shown = mixed || on ? label : (offLabel ?? label);
  const height =
    size === 'lg'
      ? controlHeight(theme, size) + 10
      : controlHeight(theme, size);
  const foreground =
    variant === 'chip'
      ? on
        ? isControlColor(color)
          ? c.positive
          : color
        : c.textSecondary
      : on
        ? accent.foreground
        : c.text;
  const iconSize =
    variant === 'chip' ? 12 : size === 'sm' ? 12 : size === 'lg' ? 16 : 14;
  const labelStyle =
    variant === 'chip'
      ? [
          textStyle(theme, 'button', foreground),
          { fontSize: 9, letterSpacing: 0.8 },
        ]
      : variant === 'switch'
        ? [textStyle(theme, 'body'), { fontWeight: 500 }]
        : [
            textStyle(theme, 'button', foreground),
            { fontSize: size === 'lg' ? 12 : 11, letterSpacing: 1 },
          ];
  const square = iconOnly && { width: height, height, paddingHorizontal: 0 };
  return (
    <Pressable
      {...extraActions(host, ['activate'])}
      ref={ref}
      // ARIA switches do not support an indeterminate checked state.
      accessibilityRole={
        mixed ? 'checkbox' : variant === 'switch' ? 'switch' : 'togglebutton'
      }
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityHint={props.accessibilityHint}
      accessibilityState={{ checked: mixed ? 'mixed' : on }}
      debugId={props.debugId}
      disabled={disabled}
      onPress={() => {
        const next = mixed ? mixedPress === 'on' : !(parameter?.get() ?? on);
        parameter?.set(next, { history: true });
        own.setOwn(next);
        onChange?.(next);
      }}
      style={({ hovered, pressed, focusVisible }) =>
        slot(
          'root',
          [
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.spaceMd,
              alignSelf: 'flex-start',
              // Held to its container, where the label is cut to fit.
              maxWidth: '100%',
              cursor: disabled ? 'default' : 'pointer',
              opacity: disabled
                ? theme.opacity.opacityDisabled
                : pressed
                  ? theme.opacity.opacityPressed
                  : 1,
              borderRadius: theme.radius.radiusSm,
              ...ring(theme, focusVisible),
            },
            variant === 'button' && {
              height,
              minWidth: iconOnly ? undefined : height * 2.4,
              paddingHorizontal: theme.spacing.spaceLg,
              borderRadius:
                size === 'lg' ? theme.radius.radiusLg : theme.radius.radiusMd,
              borderWidth: theme.size.borderHairline,
              borderColor: hovered
                ? c.borderStrong
                : on
                  ? accent.edge
                  : c.border,
              backgroundColor: on ? accent.soft : c.surface,
            },
            variant === 'chip' && {
              paddingVertical: theme.spacing.spaceXs,
              paddingHorizontal: theme.spacing.spaceMd,
              backgroundColor: hovered
                ? c.surfaceInset
                : on
                  ? c.surface
                  : 'transparent',
            },
            square,
          ],
          { on, mixed, hovered, pressed, focusVisible, disabled },
        )
      }
    >
      {({ hovered, pressed, focusVisible }) => {
        const state: ToggleState = {
          on,
          mixed,
          hovered,
          pressed,
          focusVisible,
          disabled,
        };
        // The icon follows the label: its colour, after the theme's and the
        // instance's label styles for the state.
        const iconColor = colorOf(styleOf('label', state)) ?? foreground;
        return (
          <>
            {hasIcon && (
              <View
                accessible={false}
                style={slot(
                  'icon',
                  { alignItems: 'center', justifyContent: 'center' },
                  state,
                )}
              >
                {drawIcon(icon, renderIcon, state, {
                  size: iconSize,
                  color: iconColor,
                })}
              </View>
            )}
            {!hasIcon &&
              (variant === 'button' || (variant === 'chip' && mixed)) && (
                <View
                  style={slot(
                    'indicator',
                    [
                      {
                        width: 6,
                        height: 6,
                        borderRadius: theme.radius.radiusFull,
                        backgroundColor: on
                          ? accent.foreground
                          : c.textDisabled,
                      },
                      mixed &&
                        slot(
                          'mixed',
                          {
                            height: theme.size.borderHairline,
                            backgroundColor: c.textMuted,
                          },
                          state,
                        ),
                    ],
                    state,
                  )}
                />
              )}
            {variant === 'switch' && (
              <View
                style={slot(
                  'track',
                  {
                    width: 28,
                    height: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: mixed
                      ? 'center'
                      : on
                        ? 'flex-end'
                        : 'flex-start',
                    paddingHorizontal: 2,
                    borderRadius: theme.radius.radiusLg,
                    borderWidth: theme.size.borderHairline,
                    // Any colour fills the track itself, for the thumb to show.
                    backgroundColor: on
                      ? isControlColor(color)
                        ? accent.soft
                        : accent.fill
                      : c.surfaceInset,
                    borderColor: on ? accent.edge : c.border,
                  },
                  state,
                )}
              >
                <View
                  style={slot(
                    'indicator',
                    [
                      {
                        width: 10,
                        height: 10,
                        borderRadius: theme.radius.radiusFull,
                        // Off, `control` would sink into the track in dark.
                        backgroundColor: on ? c.control : c.textSecondary,
                      },
                      mixed &&
                        slot('mixed', { backgroundColor: c.textMuted }, state),
                    ],
                    state,
                  )}
                />
              </View>
            )}
            {!iconOnly && (
              <Content style={slot('label', labelStyle, state)}>
                {variant === 'switch' ? shown : shown?.toUpperCase()}
              </Content>
            )}
          </>
        );
      }}
    </Pressable>
  );
}
