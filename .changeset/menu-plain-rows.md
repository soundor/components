---
'@soundor/components': patch
---

Fix a menu's plain items being announced as unchecked options beside an item with `checked`: only an item with `checked` set, on or off, reports it. With Soundor 0.24, the web runtime tells screen readers which menu items and `Select` options are checked.
