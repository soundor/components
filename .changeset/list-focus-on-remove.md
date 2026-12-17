---
'@soundor/components': patch
---

`SelectableList` and `useSelection` keep focus in the list when the focused item is removed, by its menu's Delete or a filter: it moves to the next enabled item, or the previous one past the end, and with none left to the next control, as Tab would.
