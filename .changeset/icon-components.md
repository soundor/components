---
'@soundor/components': minor
---

Breaking: icons are icon components. `Menu.Item`, `Menu.SubTrigger` and `Select` options take an `icon` component, drawn at the control's icon size in the label's colour, and `renderIcon(state, props, Icon)` in place of an icon function or node. `Button`'s `leading` and `trailing` are replaced by `leadingIcon` and `trailingIcon`, with `renderLeadingIcon` and `renderTrailingIcon`.
