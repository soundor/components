---
'@soundor/components': minor
---

Add `leadingIcon` to `TextField`, an icon component such as a search icon, drawn before the text at the field's icon size in muted text, that takes no focus or presses and is hidden from assistive technology, and `renderLeadingIcon`, which draws it for the field's state. Add `clearOnEscape`, which empties a field with text on Esc and otherwise passes Esc on, and `onKeyDown` for keys the field does not use. A press on the field's padding now focuses its text on the web too.
