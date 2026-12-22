---
'@soundor/components': minor
---

Breaking: components are dark by default. Add a dark theme, and make it what components use without a `ThemeProvider`, so an editor that did not choose a theme looks different after this update. To keep light, wrap the editor in one line:

```tsx
<ThemeProvider theme="light">…</ThemeProvider>
```

`ThemeProvider` takes a theme by name, `'light'` or `'dark'`, as well as overrides, and can change at any time without remounting what is in it. `@soundor/components/theme` exports `lightTheme`, `darkTheme`, `ThemeName`, `ThemeProviderProps` and `ColorTokens`. `defaultTheme` is now `darkTheme`, and `createTheme(overrides)` changes the dark theme; use `createTheme(overrides, lightTheme)` for light.

Add the `dangerForeground` colour token, a danger Button's label, in place of `textInverse`. It is the same colour in light; a theme that changed `textInverse` for that label sets `dangerForeground` instead.
