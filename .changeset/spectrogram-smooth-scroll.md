---
'@soundor/components': patch
---

A scrolling Spectrogram or Plot.Spectrogram moves smoothly, at the rate frames arrive, in place of a step for each frame. Each frame slides in over about as long as the next takes to come, so it shows up to one frame later. It no longer shimmers as it moves: each slot keeps the same width in device pixels as it moves, where columns or rows used to change width from one frame to the next. Switching `mode` now starts the history again.
