---
'@soundor/components': patch
---

`SelectableList` draws only the rows whose state changed on a click, a selection or a focus change, rather than every row. It keeps each item's `itemActions` while the item and the function stay the same, and calls `itemMenu` only as an item's menu opens; keep `items` and those functions stable for long lists.
