import type { UiNode } from 'soundor:ui';

/**
 * The next node Tab would stop at after `node` and everything in it, in tree
 * order, or null at the end of its tree. For focus that must go on when what
 * had it is gone: a list whose last item was removed.
 *
 * The runtime has no API for this yet; it follows the order Tab does, nodes
 * in tree order, and leaves out what Tab does: those that are not focusable,
 * not a Tab stop, or disabled.
 */
export function nextTabStop(node: UiNode): UiNode | null {
  for (let at = following(node); at; at = at.firstChild ?? following(at))
    if (isTabStop(at)) return at;
  return null;
}

/**
 * The first node Tab would stop at inside `node`, in tree order, or null:
 * where a dialog's focus starts when nothing says otherwise. Shown nodes
 * only: a subtree that is not displayed has no stop.
 */
export function firstTabStop(node: UiNode): UiNode | null {
  for (const child of node.children) {
    if (child.style.display === 'none') continue;
    if (isTabStop(child)) return child;
    const inner = firstTabStop(child);
    if (inner) return inner;
  }
  return null;
}

/** The node after `node` and its descendants. */
function following(node: UiNode): UiNode | null {
  for (let at: UiNode | null = node; at; at = at.parent)
    if (at.nextSibling) return at.nextSibling;
  return null;
}

function isTabStop(node: UiNode) {
  if (!node.focusable || !node.tabStop) return false;
  for (let at: UiNode | null = node; at; at = at.parent)
    if (at.accessibility.state?.disabled) return false;
  return true;
}
