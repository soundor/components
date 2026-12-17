---
'@soundor/components': minor
---

Add controlled renaming to `SelectableList`: `editingId` shows a TextField in that item's row with its label selected; Enter calls `onEditCommit`, Esc `onEditCancel`, focus leaving the field commits, and focus goes back to the row. `editError` shows on the field and refuses the commit, and `onEditChange` reports each edit.
