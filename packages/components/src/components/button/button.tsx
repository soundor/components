import { Pressable, View, type AccessibilityState } from '@soundor/react';
import { type ReactNode } from 'react';

import { extraActions, type HostProps } from '../../internal/host';
import {
  controlHeight,
  ring,
  textStyle,
  useComponent,
  type ControlSize,
  type StyleProps,
} from '../../theme';
import type { ActionProps } from '../shared/action';
import { Content } from '../shared/content';
import {
  colorOf,
  controlIconSize,
  drawIcon,
  type IconRenderer,
  type IconType,
} from '../shared/icon';
import { givesWay } from '../shared/one-line';
import { Spinner } from '../shared/spinner';

/**
 * A Button's state: what its slot style functions and its icon renderers are
 * given.
 */
export interface ButtonState {
  hovered: boolean;
  pressed: boolean;
  /** It has keyboard focus and shows it, with its focus ring. */
  focusVisible: boolean;
  disabled: boolean;
  loading: boolean;
}

export interface ButtonProps
  extends ActionProps, HostProps, StyleProps<'Button'> {
  children?: ReactNode;
  onPress?: () => void;
  /**
   * `surface` by default; `accent` for the primary action; `ghost` for a
   * quiet one, such as an icon in a header; `danger` for an action that
   * removes or replaces something, such as an AlertDialog's Delete.
   */
  variant?: 'surface' | 'accent' | 'ghost' | 'danger';
  size?: ControlSize;
  /**
   * An icon before the label: an icon component, such as one from
   * `@soundor/icons`, drawn at the button's icon size in its label's colour.
   */
  leadingIcon?: IconType;
  /** Draws the leading icon's place for the button's state, in place of drawing `leadingIcon`. */
  renderLeadingIcon?: IconRenderer<ButtonState>;
  /** An icon after the label, drawn as `leadingIcon` is. */
  trailingIcon?: IconType;
  /** Draws the trailing icon's place for the button's state, in place of drawing `trailingIcon`. */
  renderTrailingIcon?: IconRenderer<ButtonState>;
  /**
   * An action is under way. The label gives way to a spinner of the same
   * width, presses are ignored, and assistive technology hears it is busy.
   * The button stays focusable.
   */
  loading?: boolean;
  /**
   * State for assistive technology, beside `disabled` and `loading`: a
   * DropdownMenu sets `expanded` on its trigger while its menu is open.
   */
  accessibilityState?: AccessibilityState;
}

export function Button({
  children,
  onPress,
  variant = 'surface',
  size = 'md',
  leadingIcon,
  renderLeadingIcon,
  trailingIcon,
  renderTrailingIcon,
  loading = false,
  disabled,
  accessibilityLabel,
  accessibilityState,
  ref,
  accessibilityActions,
  onAccessibilityAction,
  ...props
}: ButtonProps) {
  const host = { accessibilityActions, onAccessibilityAction };
  const { theme, slot, styleOf } = useComponent('Button', props);
  const c = theme.color;
  const label =
    accessibilityLabel ?? (typeof children === 'string' ? children : undefined);
  const height = controlHeight(theme, size);
  const labelColor = disabled
    ? c.textDisabled
    : variant === 'accent'
      ? c.accentForeground
      : variant === 'danger'
        ? c.dangerForeground
        : variant === 'ghost'
          ? c.textSecondary
          : c.text;
  const labelStyle = textStyle(theme, 'button', labelColor);
  const labelSize =
    size === 'sm' ? { fontSize: 10 } : size === 'lg' ? { fontSize: 12 } : {};
  const padding = {
    sm: theme.spacing.spaceMd,
    md: theme.spacing.spaceLg,
    lg: theme.spacing.spaceXl,
  }[size];
  return (
    <Pressable
      {...extraActions(host, ['activate'])}
      ref={ref}
      accessibilityLabel={label}
      accessibilityHint={props.accessibilityHint}
      debugId={props.debugId}
      disabled={disabled}
      accessibilityState={
        loading ? { ...accessibilityState, busy: true } : accessibilityState
      }
      onPress={loading ? undefined : onPress}
      style={({ hovered, pressed, focusVisible }) =>
        slot(
          'root',
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.spaceMd,
            height,
            minWidth: height,
            // Held to its container, where the label is cut to fit.
            maxWidth: '100%',
            paddingHorizontal: padding,
            borderRadius:
              size === 'lg' ? theme.radius.radiusLg : theme.radius.radiusMd,
            borderWidth: theme.size.borderHairline,
            borderColor:
              variant === 'danger'
                ? hovered
                  ? c.dangerStrong
                  : c.danger
                : hovered
                  ? variant === 'accent'
                    ? c.accentForeground
                    : c.borderStrong
                  : variant === 'accent'
                    ? c.accentStrong
                    : variant === 'ghost'
                      ? 'transparent'
                      : c.border,
            backgroundColor:
              variant === 'accent'
                ? c.accent
                : variant === 'danger'
                  ? hovered
                    ? c.dangerStrong
                    : c.danger
                  : variant === 'ghost' && !hovered
                    ? 'transparent'
                    : c.surface,
            opacity: disabled
              ? theme.opacity.opacityDisabled
              : pressed
                ? theme.opacity.opacityPressed
                : 1,
            cursor: disabled || loading ? 'default' : 'pointer',
            ...ring(theme, focusVisible),
          },
          { hovered, pressed, focusVisible, disabled: !!disabled, loading },
        )
      }
    >
      {({ hovered, pressed, focusVisible }) => {
        const state: ButtonState = {
          hovered,
          pressed,
          focusVisible,
          disabled: !!disabled,
          loading,
        };
        // The icons follow the label: its colour, after the theme's and the
        // instance's label styles for the state.
        const icon = {
          size: controlIconSize(size),
          color: colorOf(styleOf('label', state)) ?? labelColor,
        };
        return (
          <>
            <View
              accessible={false}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.spaceMd,
                ...givesWay,
                opacity: loading ? 0 : 1,
              }}
            >
              {drawIcon(leadingIcon, renderLeadingIcon, state, icon)}
              {children != null && (
                <Content style={slot('label', [labelStyle, labelSize], state)}>
                  {children}
                </Content>
              )}
              {drawIcon(trailingIcon, renderTrailingIcon, state, icon)}
            </View>
            {loading && (
              <View
                accessible={false}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <Spinner
                  color={
                    variant === 'accent'
                      ? c.accentForeground
                      : variant === 'danger'
                        ? c.dangerForeground
                        : c.textSecondary
                  }
                />
              </View>
            )}
          </>
        );
      }}
    </Pressable>
  );
}
