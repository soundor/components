---
'@soundor/components': minor
---

Add `ToastProvider` and `useToast()`: a short, text-only status message after an action ("Saved “Vocal Air”"). One shows at a time, at the editor's bottom centre, above any dialog open when it is shown. It never takes focus, lets the pointer through, and is spoken once with `announce()`. It fades and slides in, and fades out, for the theme's new `motion.durationShort` token (160 ms); `0` turns the motion off.
