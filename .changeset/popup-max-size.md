---
'@soundor/components': patch
---

Fix `maxHeight` and `maxWidth` being ignored in the root styles of `DropdownMenu`, `ContextMenu`, `Popover` and `Tooltip`, and in `Select`'s `popup`. In pixels, the smaller of them and the room in the editor now holds, and the popup takes its side by that size.
