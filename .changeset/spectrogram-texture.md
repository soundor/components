---
'@soundor/components': patch
---

The spectrogram draws its history as one picture, a pixel per bin and time slot, instead of a rectangle per bin: a frame costs the same few canvas calls whatever `bins` is, and a change of `amplitudeRange`, `colorMap` or the theme colours the history again at once.
