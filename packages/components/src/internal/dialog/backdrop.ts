/**
 * Presses on a Modal's backdrop, as a dialog needs them.
 *
 * The runtime's Modal handles a primary press on its backdrop
 * (`dismissOnBackdropPress`) and nothing else, and it does not say which
 * request to close is a press and which is Escape. Two things follow, each
 * handled here by listening on the Modal's overlay entry, which holds its
 * backdrop and its content layer and nothing else:
 *
 * - A secondary press (the engine's `contextmenu`: a right-click, a
 *   Control-click, a long touch) on the backdrop is left to the platform, so
 *   on the web the browser's own menu opens over the editor. It is taken
 *   here, and does what a primary press does.
 * - A press on the backdrop while a popup opened from the dialog is open
 *   above it (a non-modal Popover, which takes the backdrop for outside)
 *   should close that popup only, as Escape does. A press that started with
 *   one above is not passed on as a request to close.
 *
 * When Modal handles a secondary press as it does a primary one, and tells
 * a press from Escape (follow-ups for soundor/soundor), the first goes; the
 * second becomes a check in the dialog's own request handler.
 */
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { overlayRoot, type PointerEvent, type UiNode } from 'soundor:ui';

/**
 * Whether an overlay opened after `entry` takes input: a popup's surface. A
 * tooltip's, which lets the pointer through, does not.
 */
function interactiveAbove(entry: UiNode) {
  const entries = overlayRoot.children;
  for (let i = entries.indexOf(entry) + 1; i < entries.length; i++)
    if (
      entries[i]!.children.some((child) => child.style.pointerEvents !== 'none')
    )
      return true;
  return false;
}

/**
 * Listens on the backdrop of the Modal whose content layer holds `content`.
 * `onPress` is called for a secondary press there, as for a primary one,
 * unless a popup was open above; the platform's menu never opens there.
 * `ignore()` says whether the request to close being made now comes from a
 * press that a popup above should have alone.
 */
export function useBackdrop(
  content: RefObject<UiNode | null>,
  onPress: (() => void) | undefined,
) {
  const latest = useRef(onPress);
  useLayoutEffect(() => {
    latest.current = onPress;
  });
  // Whether the press under way started with a popup open above, and
  // whether its click is being dispatched now.
  const press = useRef({ above: false, clicking: false });
  useLayoutEffect(() => {
    const layer = content.current?.parent;
    const entry = layer?.parent;
    if (!layer || !entry) return undefined;
    // On the overlay layer, not the entry: a popup above closes on the
    // same press, from its own listener there, which is added after this
    // one, as the popup opens after the dialog, and so runs after it.
    const down = (event: PointerEvent) => {
      if (entry.contains(event.target))
        press.current.above = interactiveAbove(entry);
    };
    const clickStart = () => {
      press.current.clicking = true;
    };
    const clickEnd = () => {
      press.current.clicking = false;
    };
    const menu = (event: PointerEvent) => {
      if (event.defaultPrevented || layer.contains(event.target)) return;
      event.preventDefault();
      if (!press.current.above) latest.current?.();
    };
    overlayRoot.addEventListener('pointerdown', down, true);
    entry.addEventListener('click', clickStart, true);
    entry.addEventListener('click', clickEnd);
    entry.addEventListener('contextmenu', menu);
    return () => {
      overlayRoot.removeEventListener('pointerdown', down, true);
      entry.removeEventListener('click', clickStart, true);
      entry.removeEventListener('click', clickEnd);
      entry.removeEventListener('contextmenu', menu);
    };
  }, [content]);
  return {
    ignore: () => press.current.clicking && press.current.above,
  };
}
