import { View, usePressable } from '@soundor/react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { UiNode } from 'soundor:ui';

import type { ChoiceParameter } from '../../internal/choice';
import {
  extraActions,
  type HostProps,
  type OwnActions,
} from '../../internal/host';
import { defaultMixedLabel, type MixedProps } from '../../internal/mixed';
import { useControlValue } from '../../internal/range';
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
import { colorOf, controlIconSize, type IconType } from '../shared/icon';
import { Tooltip } from '../tooltip';

/** An icon segment's width, at every size. */
const iconSegmentWidth = 28;

export interface SegmentOption<T extends string> {
  value: T;
  /**
   * The segment's text, and its accessible name. With an `icon` it is the
   * accessible name and the tooltip only.
   */
  label: string;
  /**
   * An icon component, such as one from `@soundor/icons`, shown in place of
   * the label, in its colour, in a narrower segment.
   */
  icon?: IconType;
  disabled?: boolean;
  hint?: string;
}

/** A SegmentedControl's state: what its `root` style function is given. */
export interface SegmentedControlState {
  /** Disabled, or bound to a read-only parameter. */
  disabled: boolean;
  /** No segment is selected: the items edited disagree. */
  mixed: boolean;
}

/** A segment's state: what `segment` and `label` style functions are given. */
export interface SegmentState {
  /** The segment's option's value. */
  value: string;
  selected: boolean;
  hovered: boolean;
  pressed: boolean;
  /** It has keyboard focus and shows it, with its focus ring. */
  focusVisible: boolean;
  /** The option or the whole control is disabled. */
  disabled: boolean;
}

/** A generated choice parameter; see {@link ChoiceParameter}. */
export type SegmentedControlParameter<T extends string> = ChoiceParameter<T>;

interface SegmentedControlBaseProps
  extends ActionProps, HostProps, StyleProps<'SegmentedControl'>, MixedProps {
  label?: string;
  size?: ControlSize;
  fill?: boolean;
}

/**
 * Bound to a parameter. The parameter supplies the options, the value and the
 * label, so none of them can be passed here, and `T` is inferred from it.
 */
export interface SegmentedControlParameterProps<
  T extends string,
> extends SegmentedControlBaseProps {
  parameter: SegmentedControlParameter<T>;
  options?: never;
  value?: never;
  defaultValue?: never;
  onChange?: never;
}

/** Controlled (`value` + `onChange`) or uncontrolled (`defaultValue`). */
export interface SegmentedControlValueProps<
  T extends string,
> extends SegmentedControlBaseProps {
  parameter?: undefined;
  options: readonly SegmentOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
}

export type SegmentedControlProps<T extends string> =
  | SegmentedControlParameterProps<T>
  | SegmentedControlValueProps<T>;

interface SegmentProps<T extends string> {
  option: SegmentOption<T>;
  /** The caller's accessibility actions, on each option a screen reader lands on. */
  extra: OwnActions;
  selected: boolean;
  tabbable: boolean;
  disabled: boolean;
  remember: (node: UiNode | null) => void;
  select: () => void;
  styles: StyleProps<'SegmentedControl'>;
  size: ControlSize;
  fill?: boolean;
}

function Segment<T extends string>({
  option,
  selected,
  tabbable,
  disabled,
  remember,
  select,
  styles,
  size,
  fill,
  extra,
}: SegmentProps<T>) {
  const { theme, slot, styleOf } = useComponent('SegmentedControl', styles);
  const c = theme.color;
  const node = useRef<UiNode | null>(null);
  const { pressableProps, hovered, pressed, focusVisible } = usePressable({
    disabled,
    onPress: select,
    accessibilityState: { checked: selected, disabled },
    accessibilityActions: extra.accessibilityActions,
    ref: (value) => {
      node.current = value;
      remember(value);
    },
  });
  // usePressable's node attachment makes it focusable. Restore the radio
  // group's single tab stop after that effect (including its attach render).
  useEffect(() => {
    if (node.current) node.current.focusable = tabbable;
  });
  const state: SegmentState = {
    value: option.value,
    selected,
    hovered,
    pressed,
    focusVisible,
    disabled,
  };
  const Icon = option.icon;
  const foreground = selected ? c.selectedForeground : c.textSecondary;
  const segment = (
    <View
      {...pressableProps}
      onAccessibilityAction={extra.onAccessibilityAction}
      focusable={tabbable}
      accessibilityRole="radio"
      accessibilityLabel={option.label}
      // Without a hint of its own, the Tooltip would repeat the name as one.
      accessibilityHint={option.hint ?? (Icon ? '' : undefined)}
      style={slot(
        'segment',
        {
          height: controlHeight(theme, size),
          minWidth: Icon ? iconSegmentWidth : 48,
          paddingHorizontal: Icon ? 0 : theme.spacing.spaceLg,
          borderRadius: (theme.radius.radiusSm + theme.radius.radiusMd) / 2,
          // Narrower than its label where the container is: the label is cut.
          ...(fill ? { flex: 1 } : { flexShrink: 1 }),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected
            ? c.selected
            : hovered
              ? c.surfaceInset
              : 'transparent',
          opacity: disabled
            ? theme.opacity.opacityDisabled
            : pressed
              ? theme.opacity.opacityPressed
              : 1,
          cursor: disabled ? 'default' : 'pointer',
          ...ring(theme, focusVisible, -2),
        },
        state,
      )}
    >
      {Icon ? (
        // It follows the label: its colour, after the theme's and the
        // instance's label styles for the state.
        <Icon
          size={controlIconSize(size)}
          color={colorOf(styleOf('label', state)) ?? foreground}
        />
      ) : (
        <Content
          style={slot('label', textStyle(theme, 'button', foreground), state)}
        >
          {option.label}
        </Content>
      )}
    </View>
  );
  return Icon ? <Tooltip content={option.label}>{segment}</Tooltip> : segment;
}

export function SegmentedControl<T extends string>({
  parameter,
  options = parameter?.info.options ?? [],
  value,
  defaultValue,
  mixed = false,
  label = parameter?.info.label,
  onChange,
  size = 'md',
  fill,
  ref,
  accessibilityActions,
  onAccessibilityAction,
  ...props
}: SegmentedControlProps<T>) {
  const host = { accessibilityActions, onAccessibilityAction };
  const { theme, slot } = useComponent('SegmentedControl', props);
  const disabled = props.disabled || parameter?.info.access === 'readOnly';
  const available = options.filter((option) => !option.disabled && !disabled);
  const own = useControlValue<T | undefined>(
    parameter,
    value,
    defaultValue ?? available[0]?.value,
  );
  const selected = mixed ? undefined : own.value;
  const tabStop = available.find((o) => o.value === selected) ?? available[0];
  const nodes = useRef(new Map<T, UiNode>());
  const focusNext = useRef<T | undefined>(undefined);
  useLayoutEffect(() => {
    if (focusNext.current !== undefined)
      nodes.current.get(focusNext.current)?.focus();
    focusNext.current = undefined;
  });
  const select = (option: SegmentOption<T>) => {
    if (
      option.disabled ||
      disabled ||
      (!mixed && option.value === (parameter?.get() ?? own.value))
    )
      return;
    focusNext.current = option.value;
    parameter?.set(option.value, { history: true });
    own.setOwn(option.value);
    onChange?.(option.value);
  };
  const extra = extraActions(host, ['activate']);
  const state: SegmentedControlState = { disabled: !!disabled, mixed };
  return (
    <View
      // The group: what a popup is placed beside, and where the options'
      // keys and secondary presses arrive.
      ref={ref}
      accessibilityRole="radiogroup"
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityHint={
        mixed
          ? [defaultMixedLabel, props.accessibilityHint]
              .filter(Boolean)
              .join('. ')
          : props.accessibilityHint
      }
      debugId={props.debugId}
      accessibilityState={{ disabled }}
      style={slot(
        'root',
        {
          flexDirection: 'row',
          alignSelf: fill ? 'stretch' : 'flex-start',
          // Held to its container, where the labels are cut to fit.
          maxWidth: '100%',
          padding: theme.radius.radiusXs,
          borderRadius: theme.radius.radiusLg,
          backgroundColor: theme.color.surface,
          borderWidth: theme.size.borderHairline,
          borderColor: theme.color.border,
        },
        state,
      )}
      onKeyDown={(event) => {
        const prev = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
        const next = event.key === 'ArrowRight' || event.key === 'ArrowDown';
        if (
          !available.length ||
          (!prev && !next && event.key !== 'Home' && event.key !== 'End')
        )
          return;
        const index = tabStop ? available.indexOf(tabStop) : 0;
        const option =
          event.key === 'Home'
            ? available[0]
            : event.key === 'End'
              ? available.at(-1)
              : available[
                  (index + available.length + (prev ? -1 : 1)) %
                    available.length
                ];
        if (option) select(option);
        event.preventDefault();
      }}
    >
      {options.map((option) => (
        <Segment
          key={option.value}
          option={option}
          selected={selected === option.value}
          tabbable={tabStop === option}
          disabled={Boolean(disabled || option.disabled)}
          remember={(node) => {
            if (node) nodes.current.set(option.value, node);
            else nodes.current.delete(option.value);
          }}
          select={() => select(option)}
          styles={props}
          extra={extra}
          size={size}
          fill={fill}
        />
      ))}
    </View>
  );
}
