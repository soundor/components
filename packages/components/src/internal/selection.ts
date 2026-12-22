import { useLayoutEffect, useMemo, useRef } from 'react';
import { focusedNode } from 'soundor:ui';
import type {
  AccessibilityActionEvent,
  KeyboardEvent,
  PointerEvent,
  ScrollLogicalPosition,
  UiNode,
} from 'soundor:ui';

import { nextTabStop } from './focus';
import {
  firstEnabled,
  jumpEnabled,
  lastEnabled,
  stepEnabled,
} from './menu/navigation';
import { selectionModifier } from './shortcut';

export interface SelectionItem<T extends string> {
  id: T;
  label: string;
  disabled?: boolean;
}

export interface SelectionOptions<T extends string> {
  items: readonly SelectionItem<T>[];
  selectedIds: readonly T[];
  onSelectionChange: (ids: readonly T[]) => void;
  /** Several items can be selected. Defaults to false. */
  multiple?: boolean;
  /**
   * The selection moves with focus: an arrow key or a click selects the
   * item it lands on, in place of what was selected. Without it, arrows
   * only move, and Enter, Space or a click selects. Defaults to false.
   */
  selectionFollowsFocus?: boolean;
  orientation?: 'horizontal' | 'vertical';
}

export function useSelection<T extends string>({
  items,
  selectedIds,
  onSelectionChange,
  multiple = false,
  selectionFollowsFocus = false,
  orientation = 'vertical',
}: SelectionOptions<T>) {
  const nodes = useRef(new Map<T, UiNode>());
  // Where a range starts: the last item the user selected, switched or, with
  // `multiple` alone, reached with Shift.
  const anchorId = useRef<T | undefined>(undefined);
  // A ref, not state: a focus change draws no row but the two whose Tab stop
  // moves, which onFocus sets on their nodes.
  const lastFocusedId = useRef<T | undefined>(undefined);
  // The item whose node had focus as it left, and the nodes it was in, for
  // where focus goes if it is gone for good.
  const lost = useRef<{ id: T; ancestors: UiNode[] } | undefined>(undefined);
  const previousItems = useRef(items);
  // The Tab stop as a list is first drawn. Focus moves it, through the
  // nodes, without a render: the effect below keeps it on the last-focused
  // item.
  const initialTabStopId = findTabStop(items, selectedIds, undefined);
  // What the handlers act on: the options last rendered, so the handlers can
  // stay the same functions from render to render, and the rows that are
  // given them need not be drawn again.
  const latest = useRef({
    items,
    selectedIds,
    onSelectionChange,
    multiple,
    selectionFollowsFocus,
    orientation,
  });
  useLayoutEffect(() => {
    latest.current = {
      items,
      selectedIds,
      onSelectionChange,
      multiple,
      selectionFollowsFocus,
      orientation,
    };
  });

  // Each enabled item's node is focusable; only the list's stop is a Tab
  // stop: the last-focused item while it is there. The rows' props say where
  // the stop is before anything was focused; set it on the nodes after each
  // render.
  useLayoutEffect(() => {
    const tabStopId = findTabStop(items, selectedIds, lastFocusedId.current);
    for (const [id, node] of nodes.current) {
      const stop = id === tabStopId;
      if (node.tabStop !== stop) node.tabStop = stop;
    }
  });

  // A focused item that left (deleted from its menu, filtered out) would take
  // focus with it, and the next Tab would start from the top. Focus goes to
  // the next enabled item instead, or the previous one past the end; with
  // none, to the stop after the list, as Tab would. Focus that went elsewhere
  // in the meantime, such as to a search field, stays there. A selection that
  // follows focus goes with it, unless a selected item is still in the list.
  useLayoutEffect(() => {
    const before = previousItems.current;
    previousItems.current = items;
    const gone = lost.current;
    lost.current = undefined;
    if (!gone || focusedNode()?.isConnected) return;
    const target = replacement(before, items, gone.id);
    const node = target === undefined ? undefined : nodes.current.get(target);
    if (target !== undefined && node) {
      node.focus();
      if (
        selectionFollowsFocus &&
        target !== gone.id &&
        !items.some((item) => selectedIds.includes(item.id))
      ) {
        anchorId.current = target;
        onSelectionChange([target]);
      }
    } else {
      const list = gone.ancestors.find((ancestor) => ancestor.isConnected);
      if (list) nextTabStop(list)?.focus();
    }
  });

  const handlers = useMemo(() => {
    function updateSelection(ids: readonly T[]) {
      const { selectedIds, onSelectionChange } = latest.current;
      if (
        ids.length !== selectedIds.length ||
        ids.some((id, index) => id !== selectedIds[index])
      ) {
        onSelectionChange(ids);
      }
    }

    function selectItem(id: T, toggle: boolean) {
      const { selectedIds } = latest.current;
      anchorId.current = id;
      updateSelection(
        !toggle
          ? [id]
          : selectedIds.includes(id)
            ? selectedIds.filter((selected) => selected !== id)
            : [...selectedIds, id],
      );
    }

    function selectRange(id: T, fallback: T, additive = false) {
      const { items, selectedIds } = latest.current;
      let anchor = items.findIndex(
        (item) => !item.disabled && item.id === anchorId.current,
      );
      if (anchor === -1) {
        anchor = items.findIndex(
          (item) => !item.disabled && item.id === fallback,
        );
        if (anchor === -1) return;
        anchorId.current = fallback;
      }
      const end = items.findIndex((item) => item.id === id);
      const range = items
        .slice(Math.min(anchor, end), Math.max(anchor, end) + 1)
        .filter((item) => !item.disabled)
        .map((item) => item.id);
      updateSelection(
        additive ? [...new Set([...selectedIds, ...range])] : range,
      );
    }

    return {
      attach(id: T, node: UiNode | null) {
        if (node) {
          nodes.current.set(id, node);
          return;
        }
        const old = nodes.current.get(id);
        if (old && old === focusedNode()) {
          const ancestors: UiNode[] = [];
          for (let at = old.parent; at; at = at.parent) ancestors.push(at);
          lost.current = { id, ancestors };
        }
        nodes.current.delete(id);
      },
      /**
       * Focuses the enabled item `id` and scrolls it into view, as when a
       * list opens on the item in use; without `id`, the list's Tab stop.
       * False when there is no such item.
       */
      focus(
        id?: T,
        { block = 'center' }: { block?: ScrollLogicalPosition } = {},
      ): boolean {
        const { items, selectedIds } = latest.current;
        const target =
          id ?? findTabStop(items, selectedIds, lastFocusedId.current);
        const item = items.find((item) => item.id === target);
        const node = item && nodes.current.get(item.id);
        if (!item || item.disabled || !node) return false;
        node.focus();
        node.scrollIntoView({ block, inline: 'nearest' });
        return true;
      },
      onFocus(id: T) {
        const { items, selectedIds } = latest.current;
        const before = findTabStop(items, selectedIds, lastFocusedId.current);
        lastFocusedId.current = id;
        const after = findTabStop(items, selectedIds, id);
        if (before === after) return;
        const old =
          before === undefined ? undefined : nodes.current.get(before);
        if (old) old.tabStop = false;
        const node = after === undefined ? undefined : nodes.current.get(after);
        if (node) node.tabStop = true;
      },
      select(
        item: SelectionItem<T>,
        event?: PointerEvent | KeyboardEvent | AccessibilityActionEvent,
      ) {
        const { items, selectedIds, multiple, selectionFollowsFocus } =
          latest.current;
        if (item.disabled) return;
        if (multiple && event && 'shiftKey' in event) {
          const modified = selectionModifier(event);
          const space = 'key' in event && event.key === ' ';
          if (!event.shiftKey || event.type !== 'click') {
            selectItem(item.id, !selectionFollowsFocus || space || modified);
          } else if (!selectionFollowsFocus) {
            selectRange(item.id, item.id, true);
          } else {
            const firstSelected = items.find(
              (item) => !item.disabled && selectedIds.includes(item.id),
            );
            selectRange(item.id, firstSelected?.id ?? item.id, modified);
          }
        } else {
          selectItem(item.id, multiple && !selectionFollowsFocus);
        }
      },
      /**
       * A menu asked for on the item `id`. With `selectionFollowsFocus`, one
       * the pointer asked for (a secondary press, a long touch) focuses the
       * item and selects it, unless it is selected already: then the whole
       * selection stays, for the menu to act on. The keyboard and assistive
       * technology ask from the focused item, and change nothing.
       */
      onContextMenu(id: T, event: PointerEvent) {
        const { items, selectedIds, selectionFollowsFocus } = latest.current;
        if (!selectionFollowsFocus || event.pointerType === '') return;
        const item = items.find((item) => item.id === id);
        if (!item || item.disabled) return;
        const node = nodes.current.get(id);
        if (node && node !== focusedNode()) node.focus();
        if (!selectedIds.includes(id)) selectItem(id, false);
      },
      onKeyDown(id: T, event: KeyboardEvent) {
        const {
          items,
          selectedIds,
          multiple,
          selectionFollowsFocus,
          orientation,
        } = latest.current;
        if (event.defaultPrevented || event.altKey) return;
        const modified = selectionModifier(event);
        if (
          multiple &&
          modified &&
          !event.shiftKey &&
          event.key.toLowerCase() === 'a'
        ) {
          event.preventDefault();
          const all = items
            .filter((item) => !item.disabled)
            .map((item) => item.id);
          // Added, without selectionFollowsFocus: a disabled item that is
          // selected stays so.
          updateSelection(
            selectionFollowsFocus
              ? all
              : [...new Set([...selectedIds, ...all])],
          );
          return;
        }
        if (
          (!selectionFollowsFocus && event.ctrlKey) ||
          (event.metaKey && (!selectionFollowsFocus || !modified))
        )
          return;
        const next = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
        if (!listKeys(orientation).includes(event.key)) return;
        const enabled = items.map((item) => !item.disabled);
        const from = items.findIndex((item) => item.id === id);
        const at =
          event.key === 'Home'
            ? firstEnabled(enabled)
            : event.key === 'End'
              ? lastEnabled(enabled)
              : event.key === 'PageDown' || event.key === 'PageUp'
                ? pageFrom(
                    items,
                    enabled,
                    from,
                    event.key === 'PageDown' ? 1 : -1,
                    orientation,
                    nodes.current,
                  )
                : stepEnabled(enabled, from, event.key === next ? 1 : -1);
        const item = items[at];
        if (!item) return;
        event.preventDefault();
        const node = nodes.current.get(item.id);
        node?.focus();
        node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (multiple && event.shiftKey) {
          if (selectionFollowsFocus) selectRange(item.id, id);
          else {
            // From the item it leaves, not from the last one switched.
            anchorId.current = id;
            selectRange(item.id, id, true);
            anchorId.current = item.id;
          }
        } else if (selectionFollowsFocus && !event.ctrlKey && !modified) {
          selectItem(item.id, false);
        }
      },
    };
  }, []);

  return {
    ...handlers,
    tabStop(id: T) {
      return id === initialTabStopId;
    },
  };
}

/**
 * The keys a list moves focus with, along its orientation: the arrows,
 * Home, End, PageUp and PageDown.
 */
export function listKeys(orientation: 'horizontal' | 'vertical') {
  return orientation === 'vertical'
    ? ['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageUp', 'PageDown']
    : ['ArrowRight', 'ArrowLeft', 'Home', 'End', 'PageUp', 'PageDown'];
}

/** How many items PageUp and PageDown move by where a page can't be measured. */
const unmeasuredPage = 10;

/**
 * Where PageUp (-1) or PageDown (1) goes from the item at `from`: the
 * furthest enabled item no more than a page of the scroll view around the
 * list away, so the page that shows it starts with the item that had focus;
 * at least one item on, and not past the ends. Headings take room but are
 * not items. Without a view that scrolls, or without layout, 10 items on.
 */
function pageFrom<T extends string>(
  items: readonly SelectionItem<T>[],
  enabled: readonly boolean[],
  from: number,
  direction: 1 | -1,
  orientation: 'horizontal' | 'vertical',
  nodes: ReadonlyMap<T, UiNode>,
): number {
  try {
    const at = measuredPage(
      items,
      enabled,
      from,
      direction,
      orientation,
      nodes,
    );
    if (at !== undefined) return at;
  } catch {
    // No layout to measure, as in the simulated runtime of unit tests.
  }
  return jumpEnabled(enabled, from, direction, unmeasuredPage);
}

function measuredPage<T extends string>(
  items: readonly SelectionItem<T>[],
  enabled: readonly boolean[],
  from: number,
  direction: 1 | -1,
  orientation: 'horizontal' | 'vertical',
  nodes: ReadonlyMap<T, UiNode>,
): number | undefined {
  const node = items[from] && nodes.get(items[from].id);
  const view = node && scrollingView(node, orientation);
  const vertical = orientation === 'vertical';
  const page = view && (vertical ? view.clientHeight : view.clientWidth);
  if (!node || !page) return undefined;
  const start = (rect: { x: number; y: number }) =>
    vertical ? rect.y : rect.x;
  const size = (rect: { width: number; height: number }) =>
    vertical ? rect.height : rect.width;
  const own = node.getBoundingClientRect();
  // The far edge of the page that starts (or, going back, ends) at the
  // focused item.
  const limit =
    direction > 0 ? start(own) + page : start(own) + size(own) - page;
  let at = from;
  for (
    let index = from + direction;
    index >= 0 && index < items.length;
    index += direction
  ) {
    if (!enabled[index]) continue;
    const rect = nodes.get(items[index]!.id)?.getBoundingClientRect();
    if (!rect) continue;
    const within =
      direction > 0 ? start(rect) + size(rect) <= limit : start(rect) >= limit;
    if (!within && at !== from) break;
    at = index;
    if (!within) break;
  }
  return at;
}

/** The nearest view around `node` that scrolls along the list. */
function scrollingView(
  node: UiNode,
  orientation: 'horizontal' | 'vertical',
): UiNode | undefined {
  for (let at = node.parent; at; at = at.parent) {
    const [content, shown] =
      orientation === 'vertical'
        ? [at.scrollHeight, at.clientHeight]
        : [at.scrollWidth, at.clientWidth];
    if (shown > 0 && content > shown) return at;
  }
  return undefined;
}

/**
 * The list's Tab stop: the last-focused enabled item, otherwise the first
 * enabled selected one, or the first enabled one.
 */
function findTabStop<T extends string>(
  items: readonly SelectionItem<T>[],
  selectedIds: readonly T[],
  lastFocusedId: T | undefined,
): T | undefined {
  return (
    items.find((item) => !item.disabled && item.id === lastFocusedId)?.id ??
    items.find((item) => !item.disabled && selectedIds.includes(item.id))?.id ??
    items.find((item) => !item.disabled)?.id
  );
}

/**
 * Where focus goes when the item `id` of `before` is gone: the first enabled
 * item after it that is still there, otherwise the nearest before it, or the
 * item itself where it is still there (shown by a new node). Undefined when
 * no enabled item is left.
 */
function replacement<T extends string>(
  before: readonly SelectionItem<T>[],
  items: readonly SelectionItem<T>[],
  id: T,
): T | undefined {
  const enabled = new Set(
    items.filter((item) => !item.disabled).map((item) => item.id),
  );
  if (enabled.has(id)) return id;
  const at = before.findIndex((item) => item.id === id);
  if (at === -1) return items.find((item) => !item.disabled)?.id;
  const after = before.slice(at + 1).find((item) => enabled.has(item.id));
  const earlier = before.slice(0, at).findLast((item) => enabled.has(item.id));
  return (after ?? earlier)?.id ?? items.find((item) => !item.disabled)?.id;
}
