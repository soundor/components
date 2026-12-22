---
'@soundor/components': minor
---

Dialog: add `body="fill"` to `Dialog.Content`, which gives the content the whole area between the header and the actions, edge to edge, with no padding and no scrolling, for a layout with its own panes. `initialFocus`, in AlertDialog too, also takes a ref to any object with `focus(): boolean`, so a component can choose which of its parts gets focus; when it returns false, focus goes where it does by default.
