import { Text, View } from '@soundor/react';
import { Children, type ReactNode } from 'react';

import { textStyle, useComponent, type StyleProps } from '../../theme';
import { colorOf, type IconType } from '../shared/icon';

export interface EmptyStateProps extends StyleProps<'EmptyState'> {
  /** What is empty, or what to do: "No user presets yet". */
  title: string;
  /** Why, or how to fill it. */
  description?: string;
  /** An icon component, such as one from `@soundor/icons`. A picture only. */
  icon?: IconType;
  /** `vertical` (default), or `horizontal` for a low, wide area. */
  orientation?: 'vertical' | 'horizontal';
  /** Actions, usually one or two `Button`s. */
  children?: ReactNode;
}

/**
 * A text's least width in a row. The engine has no automatic one, as CSS's
 * `min-width: auto`, so a text that shrinks can come to nothing: this keeps
 * `most` pixels, or about the text's own width when it is shorter.
 */
function leastWidth(text: string, fontSize: number, most: number) {
  return Math.min(most, text.length * fontSize * 0.4);
}

export function EmptyState({
  title,
  description,
  icon: Icon,
  orientation = 'vertical',
  children,
  ...styles
}: EmptyStateProps) {
  const { theme, slot, styleOf } = useComponent('EmptyState', styles);
  const c = theme.color;
  const s = theme.spacing;
  const horizontal = orientation === 'horizontal';
  // `{canImport && <Button />}` that is false is no action.
  const hasActions = Children.toArray(children).length > 0;
  return (
    <View
      style={slot('root', {
        // Fills a column or a row parent. The basis stays the content's, so
        // a parent with no height of its own is as tall as the content.
        flexGrow: 1,
        flexShrink: 1,
        alignSelf: 'stretch',
        flexDirection: horizontal ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: horizontal ? 14 : s.spaceMd,
        // A word longer than the width does not break: keep it inside.
        overflow: 'hidden',
      })}
    >
      {Icon && (
        <View
          accessible={false}
          style={slot('icon', [
            { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
            !horizontal && {
              width: 40,
              height: 40,
              borderRadius: theme.radius.radiusFull,
              backgroundColor: c.surface,
            },
          ])}
        >
          <Icon
            size={horizontal ? 16 : 18}
            color={
              colorOf(styleOf('icon')) ??
              (horizontal ? c.textMuted : c.textSecondary)
            }
          />
        </View>
      )}
      <Text
        accessibilityRole="header"
        style={slot('title', [
          textStyle(theme, 'title'),
          horizontal
            ? {
                flexShrink: 1,
                // A long word stays off what follows, too.
                overflow: 'hidden',
                minWidth: leastWidth(
                  title,
                  theme.typography.title.fontSize,
                  64,
                ),
              }
            : { textAlign: 'center' },
        ])}
      >
        {title}
      </Text>
      {description && (
        <Text
          style={slot('description', [
            textStyle(theme, horizontal ? 'caption' : 'body', c.textSecondary),
            horizontal
              ? {
                  // So much more than the title's that the title keeps its
                  // width, to the pixel, until this is at its least.
                  flexShrink: 1e6,
                  overflow: 'hidden',
                  minWidth: leastWidth(
                    description,
                    theme.typography.caption.fontSize,
                    72,
                  ),
                }
              : { maxWidth: 300, textAlign: 'center' },
          ])}
        >
          {description}
        </Text>
      )}
      {hasActions && (
        <View
          style={slot('actions', [
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: s.spaceMd,
            },
            horizontal
              ? { flexShrink: 0 }
              : { flexWrap: 'wrap', marginTop: s.spaceMd },
          ])}
        >
          {children}
        </View>
      )}
    </View>
  );
}
