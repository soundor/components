import { Pressable, Text, View } from '@soundor/react';
import { useState, type ReactNode } from 'react';
import type { AccessibilityActionEvent } from 'soundor:ui';

import { requestContextMenu } from '../../internal/menu/context-menu-trigger';
import {
  useSelection,
  type SelectionItem,
  type SelectionOptions,
} from '../../internal/selection';
import { ring, textStyle, useComponent, type StyleProps } from '../../theme';
import { ContextMenu } from '../context-menu';
import { Menu, type MenuItemState } from '../menu';
import {
  checkIcon,
  drawIcon,
  isIconType,
  type IconRenderer,
  type IconType,
} from '../shared/icon';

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

/** What an item action's `renderIcon` is given, with the icon's props. */
export interface SelectableListActionState {
  /** The action's own `checked`. */
  checked: boolean;
  /** The pointer is over the action's button. */
  hovered: boolean;
  pressed: boolean;
  /** The item is selected. */
  selected: boolean;
}

/**
 * A secondary action of an item, such as a favourite star or a "More"
 * button: an icon button at the end of its row for the pointer, and for the
 * keyboard and assistive technology an action of the option and an item of
 * its menu. It is never focused itself: the list keeps one Tab stop.
 */
export type SelectableListItemAction = {
  /** What it does: the action's and its menu item's name. */
  label: string;
  /**
   * The button's icon: an icon component, such as one from
   * `@soundor/icons`, drawn at 12 px in secondary text, or positive while
   * checked, and shown in the item's menu too; or a node, drawn as given in
   * the button only. Give it or `renderIcon`.
   */
  icon?: ReactNode | IconType;
  /**
   * Draws the button's icon for its state, in place of drawing `icon`:
   * given the state, the props to spread on an icon, and `icon` when it is
   * a component.
   */
  renderIcon?: IconRenderer<SelectableListActionState>;
  /** On, for an action that toggles, such as a favourite: ticked in the menu. */
  checked?: boolean;
} & (
  | {
      /** Runs the action. It does not select the item. */
      onPress: () => void;
      opensMenu?: never;
    }
  | {
      /**
       * Opens the item's menu beside the button, in place of `onPress`: a
       * "More" button. The menu is reached from the keyboard with Shift+F10
       * or the context menu key, so this action is not offered again.
       */
      opensMenu: true;
      onPress?: never;
    }
);

export interface SelectableListProps<T extends string>
  extends SelectionOptions<T>, StyleProps<'SelectableList'> {
  /** The choices, in order; with `section`, under headings. */
  items: readonly SelectableListItem<T>[];
  accessibilityLabel: string;
  renderItem?: (
    item: SelectableListItem<T>,
    state: SelectableListItemState,
  ) => ReactNode;
  /**
   * An item's secondary actions, drawn at the end of its row. Each is also
   * an accessibility action of the option and an item at the top of its
   * menu, so the keyboard reaches it with Shift+F10 or the context menu key.
   */
  itemActions?: (
    item: SelectableListItem<T>,
  ) => readonly SelectableListItemAction[];
  /**
   * An item's context menu: `Menu.Item`s, `Menu.Divider`s and `Menu.Label`s,
   * after its actions. It opens with a secondary press or long touch on the
   * row, Shift+F10 or the context menu key on the focused option, and a
   * screen reader's "Show menu".
   */
  itemMenu?: (item: SelectableListItem<T>) => ReactNode;
}

/** A controlled selection of named items in a row or column. */
export function SelectableList<T extends string>({
  accessibilityLabel,
  renderItem,
  itemActions,
  itemMenu,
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
    const actions = itemActions?.(item) ?? [];
    const menu = itemMenu?.(item);
    if (actions.some((action) => action.opensMenu) && menu == null)
      throw new Error(
        'SelectableList: an action that opensMenu needs an itemMenu for the item.',
      );
    // The actions a press runs, offered to assistive technology by label.
    const offered = actions.flatMap((action, index) =>
      action.onPress ? [{ name: `itemAction${index}`, action }] : [],
    );
    const row = (
      <Pressable
        key={item.id}
        ref={(node) => selection.attach(item.id, node)}
        accessibilityActions={
          offered.length > 0
            ? offered.map(({ name, action }) => ({
                name,
                label: action.label,
              }))
            : undefined
        }
        onAccessibilityAction={
          offered.length > 0
            ? (event: AccessibilityActionEvent) =>
                offered
                  .find(({ name }) => name === event.actionName)
                  ?.action.onPress?.()
            : undefined
        }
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
        {({ focusVisible, hovered }) => {
          const content = renderItem ? (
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
          );
          if (actions.length === 0) return content;
          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.spaceSm,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>{content}</View>
              <View
                style={slot('actions', {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.spaceXs,
                })}
              >
                {actions.map((action, index) => (
                  <ItemActionButton
                    key={index}
                    action={action}
                    selected={selected}
                    disabled={disabled}
                  />
                ))}
              </View>
            </View>
          );
        }}
      </Pressable>
    );
    if (actions.length === 0 && menu == null) return row;
    return (
      <ContextMenu key={item.id} disabled={disabled}>
        <ContextMenu.Trigger>{row}</ContextMenu.Trigger>
        <ContextMenu.Content>
          {offered.map(({ name, action }) => (
            <Menu.Item
              key={name}
              checked={action.checked}
              onPress={action.onPress}
              icon={isIconType(action.icon) ? menuIcon(action.icon) : undefined}
            >
              {action.label}
            </Menu.Item>
          ))}
          {offered.length > 0 && menu != null && <Menu.Divider />}
          {menu}
        </ContextMenu.Content>
      </ContextMenu>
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

/** An action's icon in the item's menu, in the menu row's colour. */
function menuIcon(Icon: IconType) {
  return ({ color }: MenuItemState) => <Icon size={12} color={color} />;
}

/**
 * An item action's button: for the pointer only, so not a Pressable, which
 * would take focus. It is not an element of its own to assistive technology
 * either; the option offers its action instead. A click runs it without
 * selecting the item.
 */
function ItemActionButton({
  action,
  selected,
  disabled,
}: {
  action: SelectableListItemAction;
  selected: boolean;
  disabled: boolean;
}) {
  const { theme, slot } = useComponent('SelectableList', {});
  const checked = action.checked ?? false;
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  // On as a chip Toggle is.
  const color = checked ? theme.color.positive : theme.color.textSecondary;
  if (action.icon == null && action.renderIcon === undefined)
    throw new Error(
      `SelectableList: the action "${action.label}" needs an \`icon\` or a \`renderIcon\`.`,
    );
  checkIcon('SelectableList', action.icon, action.renderIcon);
  return (
    <View
      accessible={false}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={() => setPressed(!disabled)}
      onPointerUp={() => setPressed(false)}
      onClick={(event) => {
        // The row's own press would select it.
        event.stopPropagation();
        if (disabled) return;
        if (action.opensMenu) {
          if (event.currentTarget) requestContextMenu(event.currentTarget);
        } else action.onPress();
      }}
      style={slot('action', {
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.radiusSm,
        backgroundColor:
          hovered && !disabled ? theme.color.surfaceInset : undefined,
        opacity: pressed ? theme.opacity.opacityPressed : 1,
        cursor: disabled ? 'default' : 'pointer',
      })}
    >
      {drawIcon(
        action.icon,
        action.renderIcon,
        { checked, hovered, pressed, selected },
        { size: 12, color },
      )}
    </View>
  );
}
