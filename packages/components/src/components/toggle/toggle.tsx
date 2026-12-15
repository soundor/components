import { Pressable, View } from '@soundor/react';
import type { ReactNode } from 'react';

import { extraActions, type HostProps } from '../../internal/host';
import type { MixedProps } from '../../internal/mixed';
import { useControlValue, type ComponentParameter } from '../../internal/range';
import {
  accents,
  controlHeight,
  ring,
  textStyle,
  useComponent,
  type ControlColor,
  type ControlSize,
  type StyleProps,
} from '../../theme';
import type { ActionProps } from '../shared/action';
import { Content } from '../shared/content';

/** What a Toggle's `icon` function is given. */
export interface ToggleIconState {
  /** The label's foreground: `onColor` while on, when it is given. */
  color: string;
  on: boolean;
  mixed: boolean;
  hovered: boolean;
  pressed: boolean;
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
   * An icon, or a function of the toggle's state that draws one, as
   * `Menu.Item`'s does. The button variant shows it in place of the
   * indicator, the chip before the label. Not used by the switch variant.
   */
  icon?: ReactNode | ((state: ToggleIconState) => ReactNode);
  /**
   * Show the icon alone, in a square of the size's height. `label` stays the
   * accessible name. Needs `icon`; button and chip variants only.
   */
  iconOnly?: boolean;
  /**
   * Any colour for the on state, in place of `color`'s: the label's and
   * icon's foreground while on, and for a button its edge, over the selected
   * surface rather than the accent's fill. By default a button is filled
   * with `color`'s accent and a chip's label is positive.
   */
  onColor?: string;
  offLabel?: string;
  value?: boolean;
  defaultValue?: boolean;
  onChange?: (on: boolean) => void;
  /** What a press applies while mixed. Defaults to 'on'. */
  mixedPress?: 'on' | 'off';
  variant?: 'button' | 'chip' | 'switch';
  size?: ControlSize;
  color?: ControlColor;
}

export function Toggle({
  parameter,
  label = parameter?.info.label,
  icon,
  iconOnly = false,
  onColor,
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
  if (variant === 'switch' && (icon != null || iconOnly))
    throw new Error(
      'Toggle: `icon` and `iconOnly` are for the button and chip variants, not variant="switch".',
    );
  if (iconOnly && icon == null)
    throw new Error('Toggle: `iconOnly` needs an `icon`.');
  const host = { accessibilityActions, onAccessibilityAction };
  const { theme, slot } = useComponent('Toggle', props);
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
        ? (onColor ?? c.positive)
        : c.textSecondary
      : on
        ? (onColor ?? accent.foreground)
        : c.text;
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
        slot('root', [
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.spaceMd,
            alignSelf: 'flex-start',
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
                ? (onColor ?? accent.edge)
                : c.border,
            // With its own colour, on is that colour on the selected surface,
            // not the accent's fill, which it may not show on.
            backgroundColor: on
              ? onColor === undefined
                ? accent.soft
                : c.selected
              : c.surface,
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
        ])
      }
    >
      {({ hovered, pressed }) => (
        <>
          {icon != null && (
            <View
              accessible={false}
              style={slot('icon', {
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              {typeof icon === 'function'
                ? icon({
                    color: foreground,
                    on,
                    mixed,
                    hovered,
                    pressed,
                    disabled,
                  })
                : icon}
            </View>
          )}
          {icon == null &&
            (variant === 'button' || (variant === 'chip' && mixed)) && (
              <View
                style={slot('indicator', [
                  {
                    width: 6,
                    height: 6,
                    borderRadius: theme.radius.radiusFull,
                    backgroundColor: on ? accent.foreground : c.textDisabled,
                  },
                  mixed &&
                    slot('mixed', {
                      height: theme.size.borderHairline,
                      backgroundColor: c.textMuted,
                    }),
                ])}
              />
            )}
          {variant === 'switch' && (
            <View
              style={slot('track', {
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
                backgroundColor: on ? accent.soft : c.surfaceInset,
                borderColor: on ? accent.edge : c.border,
              })}
            >
              <View
                style={slot('indicator', [
                  {
                    width: 10,
                    height: 10,
                    borderRadius: theme.radius.radiusFull,
                    backgroundColor: c.control,
                  },
                  mixed && slot('mixed', { backgroundColor: c.textMuted }),
                ])}
              />
            </View>
          )}
          {!iconOnly && (
            <Content style={slot('label', labelStyle)}>
              {variant === 'switch' ? shown : shown?.toUpperCase()}
            </Content>
          )}
        </>
      )}
    </Pressable>
  );
}
