import { Pressable, Text, View } from '@soundor/react';
import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import type {
  AccessibilityActionEvent,
  KeyboardEvent,
  PointerEvent,
  UiNode,
} from 'soundor:ui';

import { useLatestCallback } from '../../internal/latest';
import { requestContextMenu } from '../../internal/menu/context-menu-trigger';
import {
  useSelection,
  type SelectionItem,
  type SelectionOptions,
} from '../../internal/selection';
import { ring, textStyle, useComponent, type StyleProps } from '../../theme';
import { ContextMenu } from '../context-menu';
import { Menu } from '../menu';
import { useMenuList } from '../menu/menu-list';
import { drawIcon, type IconRenderer, type IconType } from '../shared/icon';
import { oneLine } from '../shared/one-line';
import { Tooltip } from '../tooltip';

/**
 * An item's state: what `renderItem` and the `item`, `label` and `actions`
 * style functions are given.
 */
export interface SelectableListItemState {
  selected: boolean;
  disabled: boolean;
  /** It has keyboard focus and shows it, with its focus ring. */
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
  /**
   * Read to assistive technology after the label, such as "Factory,
   * modified": for what `renderItem` shows beside the label. Not drawn.
   */
  description?: string;
}

/**
 * An item action's state: what its `renderIcon` and the `action` style
 * function are given.
 */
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
   * checked, and beside the action in the item's menu. Give it or
   * `renderIcon`.
   */
  icon?: IconType;
  /**
   * Draws the button's icon for its state, in place of drawing `icon`:
   * given the state, the props to spread, and `icon`. It may draw any other
   * glyph of the icon's size.
   */
  renderIcon?: IconRenderer<SelectableListActionState>;
  /** On, for an action that toggles, such as a favourite: ticked in the menu. */
  checked?: boolean;
  /**
   * While `checked`, what the option is read with, after its label and
   * `description`: "favourite". The `label` by default; give this when the
   * label says what the action does ("Remove from favourites").
   */
  checkedDescription?: string;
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

/** What a SelectableList's `ref` gives: moving focus into the list. */
export interface SelectableListHandle<T extends string> {
  /**
   * Focuses the enabled item `id` and scrolls it into view. Without `id`:
   * the list's Tab stop (the last-focused item, else the selected one, else
   * the first enabled). Returns false when there is nothing to focus.
   */
  focus(id?: T): boolean;
}

export interface SelectableListProps<T extends string>
  extends SelectionOptions<T>, StyleProps<'SelectableList'> {
  /**
   * A handle whose `focus(id?)` moves focus into the list, such as from a
   * search field above it. It moves focus only, and never selects.
   */
  ref?: Ref<SelectableListHandle<T>>;
  /**
   * The choices, in order; with `section`, under headings. Keep the array
   * and its items the same objects while they do not change: a row is drawn
   * again when its item is a new object.
   */
  items: readonly SelectableListItem<T>[];
  accessibilityLabel: string;
  renderItem?: (
    item: SelectableListItem<T>,
    state: SelectableListItemState,
  ) => ReactNode;
  /**
   * An item's secondary actions, drawn at the end of its row: on the row
   * under the pointer or with focus, and a `checked` one always. Each is also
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
   * screen reader's "Show menu". It is called as the menu opens, for that
   * item only; a menu with nothing in it closes at once.
   */
  itemMenu?: (item: SelectableListItem<T>) => ReactNode;
  /**
   * An option was activated: Enter, a double-click, or assistive
   * technology's default action, such as loading a preset. Enter and the
   * default action select first, then activate; a double-click selects on
   * its first click and activates on its second. Space only selects, and a
   * disabled item never activates.
   */
  onItemActivate?: (
    id: T,
    event: PointerEvent | KeyboardEvent | AccessibilityActionEvent,
  ) => void;
  /**
   * The item focused, and scrolled to the middle of the view, when the list
   * mounts: the preset in use, when a browser opens. Later changes do
   * nothing; nothing is focused when the item is missing or disabled.
   */
  initialFocusId?: T;
  /**
   * A key on the focused option that the list does not use, for the app's
   * own: F to favourite, Delete to ask to delete. It is not called for the
   * list's keys (the arrows along the list, Home, End, PageUp, PageDown,
   * Enter, Space, Tab, Shift+F10 and the context menu key, and Ctrl/Cmd+A
   * with `multiple`), so the app cannot take them over.
   */
  onItemKeyDown?: (id: T, event: KeyboardEvent) => void;
}

/** A controlled selection of named items in a row or column. */
export function SelectableList<T extends string>({
  ref,
  accessibilityLabel,
  renderItem,
  itemActions,
  itemMenu,
  onItemActivate,
  initialFocusId,
  onItemKeyDown,
  style,
  styles,
  ...options
}: SelectableListProps<T>) {
  const { items, selectedIds, orientation = 'vertical' } = options;
  const { attach, onFocus, select, onContextMenu, onKeyDown, tabStop, focus } =
    useSelection(options);
  const activate = useLatestCallback(onItemActivate);
  const activatable = onItemActivate !== undefined;
  const keyDown = useLatestCallback(onItemKeyDown);
  const keyed = onItemKeyDown !== undefined;
  const initialFocus = useRef(initialFocusId);
  useEffect(() => {
    if (initialFocus.current !== undefined) focus(initialFocus.current);
  }, [focus]);
  // Memoised apart from the ref: a new callback ref each render is given the
  // same handle again. Scrolls as the arrow keys do, only as far as needed.
  const handle = useMemo<SelectableListHandle<T>>(
    () => ({ focus: (id) => focus(id, { block: 'nearest' }) }),
    [focus],
  );
  useImperativeHandle(ref, () => handle, [handle]);
  const { theme, slot } = useComponent('SelectableList', { style, styles });
  const selected = new Set(selectedIds);
  // Each row is drawn again only when what it is given changes: its item,
  // its state, or one of the functions below. The selection's handlers stay
  // the same from render to render.
  const option = (item: SelectableListItem<T>) => (
    <Row
      key={item.id}
      item={item}
      selected={selected.has(item.id)}
      tabStop={tabStop(item.id)}
      attach={attach}
      onFocus={onFocus}
      select={select}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
      activate={activatable ? activate : undefined}
      keyDown={keyed ? keyDown : undefined}
      renderItem={renderItem}
      itemActions={itemActions}
      itemMenu={itemMenu}
      styles={styles}
    />
  );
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
                  {...oneLine}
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

type Selection<T extends string> = ReturnType<typeof useSelection<T>>;

interface RowProps<T extends string>
  extends
    Pick<
      SelectableListProps<T>,
      'renderItem' | 'itemActions' | 'itemMenu' | 'styles'
    >,
    Pick<
      Selection<T>,
      'attach' | 'onFocus' | 'select' | 'onContextMenu' | 'onKeyDown'
    > {
  item: SelectableListItem<T>;
  selected: boolean;
  tabStop: boolean;
  /** onItemActivate, the same function from render to render, if given. */
  activate?: (
    id: T,
    event: PointerEvent | KeyboardEvent | AccessibilityActionEvent,
  ) => void;
  /** onItemKeyDown, the same function from render to render, if given. */
  keyDown?: (id: T, event: KeyboardEvent) => void;
}

/**
 * An option of the list, with its actions and menu: memoised, so a change
 * of selection or focus draws only the rows whose state changed.
 */
const Row = memo(function Row<T extends string>({
  item,
  selected,
  tabStop,
  attach,
  onFocus,
  select,
  onContextMenu,
  onKeyDown,
  activate,
  keyDown,
  renderItem,
  itemActions,
  itemMenu,
  styles,
}: RowProps<T>) {
  const { theme, slot } = useComponent('SelectableList', { styles });
  const disabled = Boolean(item.disabled);
  // Asked for again only when the item or itemActions changes: the option
  // offers them to assistive technology, so they are needed while it shows.
  const actions = useMemo(() => itemActions?.(item) ?? [], [itemActions, item]);
  if (actions.some((action) => action.opensMenu) && itemMenu === undefined)
    throw new Error(
      'SelectableList: an action that opensMenu needs an itemMenu for the item.',
    );
  // The actions a press runs, offered to assistive technology by label.
  const offered = useMemo(
    () =>
      actions.flatMap((action, index) =>
        action.onPress ? [{ name: `itemAction${index}`, action }] : [],
      ),
    [actions],
  );
  // Read after the label: the item's description, then the state of its
  // checked actions, which the row shows (a filled star) and its menu ticks.
  const hint =
    [
      item.description,
      ...actions
        .filter((action) => action.checked)
        .map((action) => action.checkedDescription ?? action.label),
    ]
      .filter(Boolean)
      .join(', ') || undefined;
  const ref = useCallback(
    (node: UiNode | null) => attach(item.id, node),
    [attach, item.id],
  );
  const row = (
    <Pressable
      ref={ref}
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
      accessibilityHint={hint}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      tabStop={tabStop}
      onFocus={() => onFocus(item.id)}
      onPress={(event) => {
        // A double-click's second click: its first selected, and
        // onDoubleClick activates.
        if (activate && event.type === 'click' && 'detail' in event)
          if (event.detail > 1) return;
        select(item, event);
        // Enter, and assistive technology's default action, which is what
        // Enter is to it; Space only selects.
        if (
          activate &&
          (event.type === 'accessibilityaction' ||
            ('key' in event && event.key === 'Enter'))
        )
          activate(item.id, event);
      }}
      onDoubleClick={
        activate && !disabled
          ? (event: PointerEvent) => {
              if (event.button === 0) activate(item.id, event);
            }
          : undefined
      }
      onContextMenu={(event) => onContextMenu(item.id, event)}
      onKeyDown={(event) => {
        onKeyDown(item.id, event);
        if (keyDown && !event.defaultPrevented && !pressKey(event))
          keyDown(item.id, event);
      }}
      style={({ focusVisible, hovered }) =>
        slot(
          'item',
          {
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
            // Inside the row: a row sits against its neighbours and, in a
            // scroll view, against its edges, which would clip a ring outside.
            ...ring(theme, focusVisible, -2),
          },
          { selected, disabled, focused: focusVisible, hovered },
        )
      }
    >
      {({ focusVisible, focused, hovered }) => {
        const state: SelectableListItemState = {
          selected,
          disabled,
          focused: focusVisible,
          hovered,
        };
        const content = renderItem ? (
          renderItem(item, state)
        ) : (
          <Text
            accessible={false}
            style={slot(
              'label',
              {
                ...textStyle(theme, 'body'),
                // Like Button, use the font's natural metrics for control labels.
                lineHeight: undefined,
              },
              state,
            )}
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
              style={slot(
                'actions',
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.spaceXs,
                },
                state,
              )}
            >
              {actions.map((action, index) => (
                <ItemActionButton
                  key={index}
                  action={action}
                  selected={selected}
                  disabled={disabled}
                  revealed={hovered || focused}
                  styles={styles}
                />
              ))}
            </View>
          </View>
        );
      }}
    </Pressable>
  );
  if (actions.length === 0 && itemMenu === undefined) return row;
  return (
    <ContextMenu disabled={disabled}>
      <ContextMenu.Trigger>{row}</ContextMenu.Trigger>
      <ContextMenu.Content>
        <RowMenu item={item} offered={offered} itemMenu={itemMenu} />
      </ContextMenu.Content>
    </ContextMenu>
  );
}) as <T extends string>(props: RowProps<T>) => ReactNode;

/**
 * A row's menu, drawn only while it is open: `itemMenu` is called then, not
 * for every row each time the list is drawn. A menu with nothing in it
 * closes as it opens.
 */
function RowMenu<T extends string>({
  item,
  offered,
  itemMenu,
}: {
  item: SelectableListItem<T>;
  offered: readonly { name: string; action: SelectableListItemAction }[];
  itemMenu: SelectableListProps<T>['itemMenu'];
}) {
  const menu = itemMenu?.(item);
  const empty = offered.length === 0 && (menu == null || menu === false);
  const { closeAll: close } = useMenuList('SelectableList');
  useLayoutEffect(() => {
    if (empty) close();
  }, [empty, close]);
  return (
    <>
      {offered.map(({ name, action }) => (
        <Menu.Item
          key={name}
          checked={action.checked}
          onPress={action.onPress}
          icon={action.icon}
        >
          {action.label}
        </Menu.Item>
      ))}
      {offered.length > 0 && menu != null && menu !== false && <Menu.Divider />}
      {menu}
    </>
  );
}

/**
 * A key the option itself uses, as a Pressable, a Tab stop or a menu's
 * trigger, rather than the selection: those the app is not given.
 */
function pressKey(event: KeyboardEvent) {
  return (
    event.key === 'Enter' ||
    event.key === ' ' ||
    event.key === 'Tab' ||
    event.key === 'ContextMenu' ||
    (event.key === 'F10' && event.shiftKey)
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
  revealed,
  styles,
}: {
  action: SelectableListItemAction;
  selected: boolean;
  disabled: boolean;
  /** The row is hovered or focused: its actions show. */
  revealed: boolean;
  styles: SelectableListProps<string>['styles'];
}) {
  const { theme, slot } = useComponent('SelectableList', { styles });
  const checked = action.checked ?? false;
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  // On as a chip Toggle is.
  const color = checked ? theme.color.positive : theme.color.textSecondary;
  if (action.icon === undefined && action.renderIcon === undefined)
    throw new Error(
      `SelectableList: the action "${action.label}" needs an \`icon\` or a \`renderIcon\`.`,
    );
  // A checked action is the row's state, so it always shows. The others show
  // on the hovered or focused row; hidden, they keep their room, so the label
  // does not move, and take no press.
  const shown = revealed || checked;
  const state: SelectableListActionState = {
    checked,
    hovered,
    pressed,
    selected,
  };
  // An icon alone does not say what it does: its label shows on hover. The
  // keyboard and assistive technology have the same label in the menu and
  // the option's actions; a hidden button takes no pointer, so no tooltip.
  return (
    <Tooltip content={action.label}>
      <View
        accessible={false}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => {
          setHovered(false);
          setPressed(false);
        }}
        onPointerDown={(event) => {
          // Or the press would focus the row, the nearest focusable parent:
          // focus stays where it is.
          event.preventDefault();
          setPressed(!disabled);
        }}
        onPointerUp={() => setPressed(false)}
        onClick={(event) => {
          // The row's own press would select it.
          event.stopPropagation();
          if (disabled) return;
          if (action.opensMenu) {
            if (event.currentTarget) requestContextMenu(event.currentTarget);
          } else action.onPress();
        }}
        style={slot(
          'action',
          {
            width: 20,
            height: 20,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radius.radiusSm,
            backgroundColor:
              hovered && !disabled ? theme.color.surfaceInset : undefined,
            opacity: !shown ? 0 : pressed ? theme.opacity.opacityPressed : 1,
            pointerEvents: shown ? 'auto' : 'none',
            cursor: disabled ? 'default' : 'pointer',
          },
          state,
        )}
      >
        {drawIcon(action.icon, action.renderIcon, state, { size: 12, color })}
      </View>
    </Tooltip>
  );
}
