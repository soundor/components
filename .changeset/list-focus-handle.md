---
'@soundor/components': minor
---

Add a `ref` to `SelectableList`, a `SelectableListHandle` whose `focus(id?)` focuses an item and scrolls it into view, or without an `id` the list's Tab stop, such as from a search field above the list. It never changes the selection, and returns false when there is nothing to focus. `focus` of `useSelection` can be called without an `id` too.
