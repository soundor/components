---
'@soundor/components': minor
---

Breaking: `Plot`'s `safeZone` makes room for handles past the frame, and the data always maps to the frame. `true` makes room for a `Plot.Marker` of the default size, a number for handles that reach that many pixels, and `{ top, right, bottom, left }` gives it per side: the axes' labels move out past the handle, and a side with no axis gets a margin as wide. The room is what you give, so the plot no longer moves when the first draggable marker appears. `false` by default: a plot with draggable markers no longer insets its data, so give it `safeZone`. `autoSafeZone` and `axisLabelGap` are removed; replace `autoSafeZone={false} axisLabelGap={n}` with `safeZone={n + 1}`. EnvelopeEditor's curve now reaches its frame.
