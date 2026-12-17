---
'@soundor/components': minor
---

Add `onItemActivate` to `SelectableList`: Enter selects and then activates an option, a double-click selects on its first click and activates on its second, and assistive technology's default action does what Enter does; Space and a click still only select. Add `initialFocusId`, which focuses an item as the list mounts and scrolls it into view, and `focus(id)` to `useSelection`.
