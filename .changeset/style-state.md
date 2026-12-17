---
'@soundor/components': minor
---

A slot style in `styles` or a theme's `components` can be a function of the component's state, for Toggle (`ToggleState`: `on`, `mixed`, `hovered`, `pressed`, `focusVisible`, `disabled`) and Button (`ButtonState`). Where a nested theme or an instance sets a slot a parent theme also sets, both apply, functions or not. An icon drawn in a label's colour follows the label's style for the state.

Breaking: `ToggleIconState` is now `ToggleState` and `ButtonIconState` is now `ButtonState`, with `focusVisible` added; `renderIcon` and the icon renderers receive it.
