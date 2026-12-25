# @soundor/components

Controls, displays, and layout for [Soundor](https://soundor.dev/) audio plugin
UIs, the same in VST3 and the web runtime.

```sh
pnpm add @soundor/components
```

It needs Soundor 0.26, `@soundor/react` 0.26, and React 19.3.

```tsx
import { ControlGroup, Knob, Slider } from '@soundor/components';
import { parameters } from 'soundor:parameters';

<ControlGroup title="Delay">
  <Knob parameter={parameters.feedback} />
  <Slider parameter={parameters.mix} />
</ControlGroup>;
```

## Themes

There are two themes, light and dark, and **dark is the default**. Choose one
by name, and change it at any time:

```tsx
import { ThemeProvider } from '@soundor/components/theme';

<ThemeProvider theme="light">
  <Editor />
</ThemeProvider>;
```

The library does not store the choice. Keep it as a preference of the user's,
not as a plug-in parameter, in a preset or in the DAW project. See
[Theming](https://components.soundor.dev/docs/utils/theming).

- [Documentation](https://components.soundor.dev/docs)
- [Components](https://components.soundor.dev/docs/components/button)
- [Headless hooks](https://components.soundor.dev/docs/headless/use-knob) (`@soundor/components/headless`)
- [Theming](https://components.soundor.dev/docs/utils/theming) (`@soundor/components/theme`)
- [Chart helpers](https://components.soundor.dev/docs/utils/chart-helpers) (`@soundor/components/chart`)

The bundled Geist fonts are under the SIL Open Font License, in
[`assets/geist/`](assets/geist/).
