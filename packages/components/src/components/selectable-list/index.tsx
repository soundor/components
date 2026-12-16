import { Pressable, Text, View } from '@soundor/react';
import type { ReactNode } from 'react';

import {
  useSelection,
  type SelectionItem,
  type SelectionOptions,
} from '../../internal/selection';
import { ring, textStyle, useComponent, type StyleProps } from '../../theme';

export interface SelectableListItemState {
  selected: boolean;
  disabled: boolean;
  focused: boolean;
  hovered: boolean;
}

/** An item of a SelectableList: a selectable choice, in an optional section. */
export interface SelectableListItem<T extends string> extends SelectionItem<T> {
  /**
   * The heading of the section the item is in. A section is a run of
   * consecutive items with the same `section`; keep its items together.
   */
  section?: string;
}

export interface SelectableListProps<T extends string>
  extends SelectionOptions<T>, StyleProps<'SelectableList'> {
  /** The choices, in order; with `section`, under headings. */
  items: readonly SelectableListItem<T>[];
  accessibilityLabel: string;
  renderItem?: (
    item: SelectableListItem<T>,
    state: SelectableListItemState,
  ) => ReactNode;
}

/** A controlled selection of named items in a row or column. */
export function SelectableList<T extends string>({
  accessibilityLabel,
  renderItem,
  style,
  styles,
  ...options
}: SelectableListProps<T>) {
  const { items, selectedIds, orientation = 'vertical' } = options;
  const selection = useSelection(options);
  const { theme, slot } = useComponent('SelectableList', { style, styles });
  const option = (item: SelectableListItem<T>) => {
    const selected = selectedIds.includes(item.id);
    const disabled = Boolean(item.disabled);
    return (
      <Pressable
        key={item.id}
        ref={(node) => selection.attach(item.id, node)}
        accessibilityRole="option"
        accessibilityLabel={item.label}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        tabStop={selection.tabStop(item.id)}
        onFocus={() => selection.onFocus(item.id)}
        onPress={(event) => selection.select(item, event)}
        onKeyDown={(event) => selection.onKeyDown(item.id, event)}
        style={({ focusVisible, hovered }) =>
          slot('item', {
            justifyContent: 'center',
            padding: theme.spacing.spaceSm,
            borderRadius: theme.radius.radiusSm,
            backgroundColor: selected
              ? theme.color.surfaceInset
              : hovered
                ? theme.color.surface
                : undefined,
            borderWidth: theme.size.borderHairline,
            borderColor: selected
              ? theme.color.borderStrong
              : theme.color.border,
            opacity: disabled ? theme.opacity.opacityDisabled : 1,
            ...ring(theme, focusVisible),
          })
        }
      >
        {({ focusVisible, hovered }) =>
          renderItem ? (
            renderItem(item, {
              selected,
              disabled,
              focused: focusVisible,
              hovered,
            })
          ) : (
            <Text
              accessible={false}
              style={slot('label', {
                ...textStyle(theme, 'body'),
                // Like Button, use the font's natural metrics for control labels.
                lineHeight: undefined,
              })}
            >
              {item.label}
            </Text>
          )
        }
      </Pressable>
    );
  };
  return (
    <View
      accessibilityRole="listbox"
      accessibilityLabel={accessibilityLabel}
      style={slot('root', {
        flexDirection: orientation === 'horizontal' ? 'row' : 'column',
        gap: theme.spacing.spaceXs,
      })}
    >
      {sections(items).flatMap(({ section, items: run }) =>
        section === undefined
          ? run.map(option)
          : [
              <View
                key={`section:${section}`}
                accessibilityLabel={section}
                style={slot('section', {
                  flexDirection:
                    orientation === 'horizontal' ? 'row' : 'column',
                  gap: theme.spacing.spaceXs,
                })}
              >
                <Text
                  accessible={false}
                  numberOfLines={1}
                  style={slot('heading', [
                    textStyle(theme, 'technical', theme.color.textMuted),
                    { paddingTop: theme.spacing.spaceSm },
                    orientation === 'horizontal' && {
                      alignSelf: 'center',
                      paddingTop: 0,
                    },
                  ])}
                >
                  {section.toUpperCase()}
                </Text>
                {run.map(option)}
              </View>,
            ],
      )}
    </View>
  );
}

/**
 * The items in runs: those of one section together, under its heading, and
 * those in none on their own. A section's items apart are refused: its
 * heading would be shown twice.
 */
function sections<T extends string>(items: readonly SelectableListItem<T>[]) {
  const runs: { section?: string; items: SelectableListItem<T>[] }[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const last = runs.at(-1);
    if (last && last.section === item.section) {
      last.items.push(item);
      continue;
    }
    if (item.section !== undefined) {
      if (seen.has(item.section))
        throw new Error(
          `SelectableList: the items of section "${item.section}" must be together.`,
        );
      seen.add(item.section);
    }
    runs.push({ section: item.section, items: [item] });
  }
  return runs;
}
