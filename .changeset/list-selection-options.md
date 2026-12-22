---
'@soundor/components': minor
---

Breaking: `SelectableList` and `useSelection` take two independent options, `multiple` and `selectionFollowsFocus`, in place of `selectionMode`. The `SelectionMode` type is removed.

| Before                                 | After                            |
| -------------------------------------- | -------------------------------- |
| `selectionMode="single"`               | nothing                          |
| `multiple` or `selectionMode="toggle"` | `multiple`                       |
| `selectionMode="extended"`             | `multiple selectionFollowsFocus` |

`selectionFollowsFocus` alone is new: one item is selected, and the arrows, Home, End, PageUp and PageDown select as they move, as for previewing presets. `multiple` alone gains ranges with Shift+click and Shift with a navigation key, which only add, and Ctrl/Cmd+A, which no longer reaches `onItemKeyDown` there.

With `selectionFollowsFocus`, the item that takes focus from a removed one is selected when no selected item is left, and a secondary press or a long touch on a row selects it unless it is selected already. For this, `useSelection` has a new `onContextMenu(id, event)` to wire to a custom list's items.
