---
'@soundor/components': minor
---

Add `leadingIcon` to `TextField`, an icon component such as a search icon, drawn before the text at the field's icon size in muted text, that takes no focus or presses and is hidden from assistive technology, and `renderLeadingIcon`, which draws it for the field's state. Add `onKeyDown` for keys the field does not use. A press on the field's padding now focuses its text on the web too.
