---
'@soundor/components': minor
---

Add `Dialog` and `AlertDialog`, a themed surface on the runtime's `Modal`: a title that names the dialog, an optional description and close button, a body that alone scrolls, and end-aligned actions, centred in the editor in an `sm`, `md` or `lg` size held 24 px inside it. Focus starts on `initialFocus`, the first control in the body, or, in an AlertDialog, on Cancel. A press on the backdrop, primary or secondary, closes a Dialog unless `dismissOnOutside` is false, and never an AlertDialog, whose Escape is its Cancel. Add the `danger` Button variant, and the `dangerStrong`, `backdrop`, `backdropStacked` and `shadowStrong` colour tokens.
