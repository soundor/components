---
'@soundor/components': minor
---

Add `leading` to `TextField`, a decoration such as a search icon before the text that takes no focus or presses and is hidden from assistive technology; an icon component is drawn at the field's icon size in muted text. Add `clearOnEscape`, which empties a field with text on Esc and otherwise passes Esc on, and `onKeyDown` for keys the field does not use. A press on the field's padding now focuses its text on the web too.
