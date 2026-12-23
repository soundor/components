import { Text, TextInput, View } from '@soundor/react';
import { useRef, useState } from 'react';
import { isFocused } from 'soundor:ui';
import type { KeyboardEvent, UiNode } from 'soundor:ui';

import {
  extraActions,
  useMergedRef,
  withActions,
  type HostProps,
} from '../../internal/host';
import { useControlValue } from '../../internal/range';
import {
  controlHeight,
  ring,
  textStyle,
  useComponent,
  useTheme,
  type ControlSize,
  type StyleProps,
} from '../../theme';
import type { ActionProps } from '../shared/action';
import { drawIcon, type IconRenderer, type IconType } from '../shared/icon';
import { CloseIcon } from '../shared/icons';
import { oneLine } from '../shared/one-line';

/**
 * A TextField's state: what its slot style functions, `renderLeadingIcon`
 * and `renderTrailingIcon` are given.
 */
export interface TextFieldState {
  focused: boolean;
  hovered: boolean;
  /** It has an `error` to show. */
  invalid: boolean;
  disabled: boolean;
  /** It has no text. */
  empty: boolean;
}

/**
 * Before the text: an icon, or a short text such as a currency sign. One of
 * the two.
 */
export type TextFieldLeading =
  | {
      /**
       * An icon before the text, such as a search icon: an icon component,
       * such as one from `@soundor/icons`, drawn at the field's icon size in
       * muted text. It is a picture only: not focusable, not pressable (a
       * press on it focuses the field), and not perceived by assistive
       * technology.
       */
      leadingIcon?: IconType;
      /**
       * Draws the leading icon's place for the field's state, in place of
       * drawing `leadingIcon`: given the state, the props to spread (the
       * icon's size and colour), and `leadingIcon`.
       */
      renderLeadingIcon?: IconRenderer<TextFieldState>;
      leadingText?: never;
    }
  | {
      /**
       * A short text before the field's text, such as `$` or `https://`, in
       * muted text. It is not part of the value and is not editable; a press
       * on it focuses the field. Assistive technology reads it in the
       * field's hint.
       */
      leadingText: string;
      leadingIcon?: never;
      renderLeadingIcon?: never;
    };

/**
 * After the text: an icon, or a short text such as a unit. One of the two.
 */
export type TextFieldTrailing =
  | {
      /**
       * An icon after the text, such as a status or lock icon: drawn as
       * `leadingIcon` is, at the field's icon size in muted text, and like
       * it a picture only. It is not a button: put a reveal or browse button
       * beside the field, and use `clearable` for a clear button.
       */
      trailingIcon?: IconType;
      /**
       * Draws the trailing icon's place for the field's state, in place of
       * drawing `trailingIcon`: given the state, the props to spread (the
       * icon's size and colour), and `trailingIcon`.
       */
      renderTrailingIcon?: IconRenderer<TextFieldState>;
      trailingText?: never;
    }
  | {
      /**
       * A short text after the field's text, such as a unit (`ms`, `Hz`), in
       * muted text. It is not part of the value and is not editable; a press
       * on it focuses the field. Assistive technology reads it in the
       * field's hint.
       */
      trailingText: string;
      trailingIcon?: never;
      renderTrailingIcon?: never;
    };

export type TextFieldProps = TextFieldOptions &
  TextFieldLeading &
  TextFieldTrailing;

export interface TextFieldOptions
  extends ActionProps, HostProps, StyleProps<'TextField'> {
  /** Shown above the field, and what assistive technology calls it. */
  label?: string;
  /** Controlled text; pair it with `onChange`. */
  value?: string;
  /** The initial text of an uncontrolled field. */
  defaultValue?: string;
  /** Shown, dimmed, while the field is empty. */
  placeholder?: string;
  /** After every edit, with the new text. */
  onChange?: (text: string) => void;
  /** On Enter, with the text. */
  onSubmit?: (text: string) => void;
  /** Help shown below the field; replaced by `error` while there is one. */
  description?: string;
  /** Marks the text as wrong and says why, below the field. */
  error?: string;
  size?: ControlSize;
  /** Width in pixels; the text scrolls inside it. */
  width?: number;
  /**
   * For a search field: a small × after the text, before a trailing icon or
   * text, that empties the field while it has text, calling `onChange` with
   * '' and keeping focus in the field. Esc does the same; in an empty field
   * it goes on to the views around it, to close a popover, for example. The
   * × is not a Tab stop: assistive technology has a "Clear" action on the
   * field instead. Off by default: no ×, and Esc is never the field's.
   */
  clearable?: boolean;
  /**
   * For a name that is usually replaced, as in Save as or Rename: all the
   * text is selected when the field gets focus from the keyboard or from
   * code (Tab, `ref.focus()`, a Dialog's `initialFocus`), so typing replaces
   * it. A pointer press keeps placing the caret, and selects nothing. Off by
   * default.
   */
  selectOnFocus?: boolean;
  /**
   * Keys pressed in the field that it does not use itself, such as
   * ArrowDown to move into a list of results. Call `preventDefault()` on
   * one you handle.
   */
  onKeyDown?: (event: KeyboardEvent) => void;
}

export function TextField({
  label,
  value,
  defaultValue = '',
  placeholder,
  onChange,
  onSubmit,
  description,
  error,
  size = 'md',
  width = 160,
  leadingIcon,
  renderLeadingIcon,
  trailingIcon,
  renderTrailingIcon,
  leadingText,
  trailingText,
  clearable = false,
  selectOnFocus = false,
  onKeyDown,
  disabled = false,
  ...props
}: TextFieldProps) {
  if (
    leadingText !== undefined &&
    (leadingIcon !== undefined || renderLeadingIcon !== undefined)
  ) {
    throw new Error(
      'TextField takes a `leadingText` or a `leadingIcon` (or `renderLeadingIcon`), not both.',
    );
  }
  if (
    trailingText !== undefined &&
    (trailingIcon !== undefined || renderTrailingIcon !== undefined)
  ) {
    throw new Error(
      'TextField takes a `trailingText` or a `trailingIcon` (or `renderTrailingIcon`), not both.',
    );
  }
  const { theme, slot } = useComponent('TextField', props);
  const c = theme.color;
  const own = useControlValue(undefined, value, defaultValue);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const input = useRef<UiNode>(null);
  const inputRef = useMergedRef(input, props.ref);
  // While the pointer presses the field: focus it gets then is the press's.
  const pressing = useRef(false);
  // It lost focus with the whole window, which gives it back on return.
  const windowLeft = useRef(false);
  const invalid = error !== undefined && error !== '';
  const lineHeight = Math.ceil(theme.typography.body.fontSize * 1.3);
  const text = { ...textStyle(theme, 'body', c.text), lineHeight };
  const message = invalid ? error : description;
  const name = props.accessibilityLabel ?? label ?? 'Text';
  // A leading or trailing text, a unit say, means something: it is read
  // with the field's hint, after the help or the error.
  const hint =
    [
      invalid ? error : (props.accessibilityHint ?? description),
      leadingText,
      trailingText,
    ]
      .filter((part) => part !== undefined && part !== '')
      .join(', ') || undefined;
  const state: TextFieldState = {
    focused,
    hovered,
    invalid,
    disabled,
    empty: own.value === '',
  };
  const style = slot(
    'control',
    {
      height: controlHeight(theme, size),
      paddingHorizontal: theme.spacing.spaceMd,
      borderRadius: theme.radius.radiusSm,
      backgroundColor: c.surfaceInset,
      borderWidth: theme.size.borderHairline,
      borderColor: invalid
        ? c.danger
        : focused || hovered
          ? c.borderStrong
          : c.border,
      flexDirection: 'row',
      alignItems: 'center',
      overflow: 'hidden',
      cursor: disabled ? 'default' : 'text',
      ...ring(theme, false),
    },
    state,
  );
  const iconProps = {
    size: size === 'sm' ? 10 : size === 'lg' ? 14 : 12,
    color: c.textMuted,
  };
  // How far the ×'s press area reaches past the icon on every side.
  const clearReach = theme.spacing.spaceXs;
  const canClear = clearable && !disabled && own.value !== '';
  const clear = () => {
    own.setOwn('');
    onChange?.('');
  };
  // A text beside the field's own, in its type and muted: like an icon, not
  // an element of its own, and a press on it focuses the input.
  const textBox = (
    content: string | undefined,
    side: 'marginRight' | 'marginLeft',
  ) =>
    content !== undefined && (
      <Text
        accessible={false}
        numberOfLines={1}
        style={{
          ...text,
          color: c.textMuted,
          flexShrink: 0,
          [side]: theme.spacing.spaceXs,
          pointerEvents: 'none',
        }}
      >
        {content}
      </Text>
    );
  // An icon is a picture beside the text: not perceived, and a press on it
  // goes to the field around it, which focuses the input.
  const iconBox = (
    Icon: IconType | undefined,
    render: IconRenderer<TextFieldState> | undefined,
    side: 'marginRight' | 'marginLeft',
  ) =>
    (Icon !== undefined || render !== undefined) && (
      <View
        accessible={false}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          [side]: theme.spacing.spaceSm,
          pointerEvents: 'none',
        }}
      >
        {drawIcon(Icon, render, state, iconProps)}
      </View>
    );
  return (
    <View
      style={slot(
        'root',
        {
          width,
          alignSelf: 'flex-start',
          gap: theme.spacing.spaceXs,
          opacity: disabled ? theme.opacity.opacityDisabled : 1,
        },
        state,
      )}
    >
      {label && (
        <Text
          accessible={false}
          {...oneLine}
          style={slot('label', textStyle(theme, 'technical'), state)}
        >
          {label.toUpperCase()}
        </Text>
      )}
      <View
        style={style}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onPointerDown={(event) => {
          if (disabled) return;
          pressing.current = true;
          const node = input.current;
          // A press in the text is the input's own: the caret, a selection.
          if (!node || event.target === node) return;
          // Around it, on the padding, an icon or the ×, it focuses the
          // input, and not the press's own focus change, which would take
          // focus back.
          event.preventDefault();
          if (node.focused) return;
          node.focus();
          // An input keeps its selection while it has no focus: all of it,
          // from an earlier Tab, would show again. A press leaves a caret.
          if (selectOnFocus)
            node.setSelectionRange(node.selectionEnd, node.selectionEnd);
        }}
        onPointerUp={() => {
          pressing.current = false;
        }}
        onPointerCancel={() => {
          pressing.current = false;
        }}
      >
        {textBox(leadingText, 'marginRight')}
        {iconBox(leadingIcon, renderLeadingIcon, 'marginRight')}
        {disabled ? (
          // There is no disabled input: the text is shown, and can be neither
          // focused nor edited.
          <Text
            accessibilityLabel={name}
            accessibilityState={{ disabled: true }}
            {...oneLine}
            style={slot(
              'input',
              [
                text,
                { flex: 1, minWidth: 0 },
                own.value === '' && { color: c.textMuted },
              ],
              state,
            )}
          >
            {own.value === '' ? (placeholder ?? '') : own.value}
          </Text>
        ) : (
          <TextInput
            {...withActions(
              canClear
                ? {
                    accessibilityActions: [{ name: 'clear', label: 'Clear' }],
                    onAccessibilityAction: (event) => {
                      if (event.actionName !== 'clear') return;
                      event.preventDefault();
                      clear();
                    },
                  }
                : {},
              extraActions(props, ['setValue', 'activate', 'focus', 'blur']),
            )}
            ref={inputRef}
            value={own.value}
            placeholder={placeholder}
            accessibilityLabel={name}
            accessibilityHint={hint}
            style={slot(
              'input',
              [
                text,
                {
                  flex: 1,
                  minWidth: 0,
                  height: lineHeight,
                  backgroundColor: 'transparent',
                },
              ],
              state,
            )}
            onChangeText={(next) => {
              own.setOwn(next);
              onChange?.(next);
            }}
            onSubmitEditing={(next) => onSubmit?.(next)}
            onKeyDown={(event) => {
              if (
                canClear &&
                event.key === 'Escape' &&
                !event.shiftKey &&
                !event.ctrlKey &&
                !event.altKey &&
                !event.metaKey
              ) {
                // Used here: not passed on, to close what holds the field.
                event.preventDefault();
                event.stopPropagation();
                clear();
                return;
              }
              onKeyDown?.(event);
            }}
            onFocus={(event) => {
              setFocused(true);
              // Back from another window, the text is as it was left: selected
              // now, the next key would replace what was being typed.
              const returning = windowLeft.current;
              windowLeft.current = false;
              if (selectOnFocus && !pressing.current && !returning)
                event.currentTarget?.select();
            }}
            onBlur={(event) => {
              setFocused(false);
              windowLeft.current = event.relatedTarget === null && !isFocused();
            }}
          />
        )}
        {clearable && (
          // The ×'s room is kept while it is hidden, so the text's never
          // changes. Its press area reaches past the icon into the field's
          // padding and gaps, so the icon sits where a trailing icon does.
          <View
            accessible={false}
            style={{
              width: iconProps.size + 2 * clearReach,
              height: iconProps.size + 2 * clearReach,
              flexShrink: 0,
              marginLeft: theme.spacing.spaceSm - clearReach,
              marginRight: -clearReach,
            }}
          >
            {canClear && (
              <ClearButton iconSize={iconProps.size} onPress={clear} />
            )}
          </View>
        )}
        {iconBox(trailingIcon, renderTrailingIcon, 'marginLeft')}
        {textBox(trailingText, 'marginLeft')}
      </View>
      {message && (
        <Text
          accessible={false}
          style={slot(
            'message',
            [textStyle(theme, 'caption', invalid ? c.danger : c.textMuted)],
            state,
          )}
        >
          {message}
        </Text>
      )}
    </View>
  );
}

/**
 * The × of a `clearable` field, filling its room: for the pointer only, so
 * not a Pressable, which would take focus from the input and be a Tab stop.
 * The input offers its action to assistive technology. A press on it is also
 * one on the field around it, which keeps focus in the input.
 */
function ClearButton({
  iconSize,
  onPress,
}: {
  iconSize: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  return (
    <View
      accessible={false}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={onPress}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? theme.opacity.opacityPressed : 1,
        cursor: 'pointer',
      }}
    >
      <CloseIcon
        size={iconSize}
        color={hovered ? theme.color.text : theme.color.textMuted}
      />
    </View>
  );
}
