---
'@soundor/components': minor
---

Knob, Slider, Fader, ValueField and TextField take slot styles as functions of their state: `KnobState`, `SliderState` and `FaderState` (`hovered`, `pressed`, `focusVisible`, `disabled`, `mixed`), `ValueFieldState` (with `editing` and `invalid`) and `TextFieldState`.

Breaking: `TextFieldIconState` is now `TextFieldState`.
