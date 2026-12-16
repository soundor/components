---
'@soundor/components': patch
---

Fix `Tooltip` stretching a short label to 120 px: it took the menu surface's least width. A tooltip is now as wide as its text.
