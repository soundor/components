---
'@soundor/components': patch
---

Fix `Dialog` and `AlertDialog` flickering at some editor scales, where rounding to screen pixels made a dialog as tall as its content scroll, grow and stop scrolling again.
