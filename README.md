<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/soundor-components-logo-on-dark.svg">
  <img alt="Soundor Components" src="assets/brand/soundor-components-logo.svg" height="64">
</picture>

Controls, displays, and layout for [Soundor](https://soundor.dev) audio plugin
UIs, the same in a native VST3 plugin and in a browser.

[Website](https://components.soundor.dev) · [Documentation](https://components.soundor.dev/docs) · [npm](https://www.npmjs.com/package/@soundor/components)

[![Verify](https://github.com/soundor/components/actions/workflows/verify.yml/badge.svg)](https://github.com/soundor/components/actions/workflows/verify.yml)

## Features

- **Bound to parameters.** Bind a control to a parameter and it takes the
  parameter's range, formatting, and reset value, and reports host gestures
  and undo history.
- **Audio controls.** Knobs, sliders, faders, value fields, XY pads, and an
  envelope editor, alongside buttons, toggles, selects, and menus.
- **Graphs and meters.** `Plot` draws EQ curves, spectra, and envelopes with
  draggable handles; level meters, a spectrogram, and a frequency keyboard
  show live audio data without re-rendering React.
- **Keyboard and screen readers.** Every control works with the keyboard and
  reports its role, name, and value to assistive technology.
- **Theming.** Tokens and per-component slots restyle the library; the bundled
  Geist fonts are included.
- **Headless hooks.** For a design of your own, `@soundor/components/headless`
  gives you the interaction logic without the visuals.

### Components

| Group    | Components                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Actions  | [Button](https://components.soundor.dev/docs/components/button), [Toggle](https://components.soundor.dev/docs/components/toggle), [SegmentedControl](https://components.soundor.dev/docs/components/segmented-control), [Select](https://components.soundor.dev/docs/components/select), [SelectableList](https://components.soundor.dev/docs/components/selectable-list)                                                                                                                                                                                                                                                        |
| Menus    | [DropdownMenu](https://components.soundor.dev/docs/components/dropdown-menu), [ContextMenu](https://components.soundor.dev/docs/components/context-menu), [Popover](https://components.soundor.dev/docs/components/popover), [Tooltip](https://components.soundor.dev/docs/components/tooltip)                                                                                                                                                                                                                                                                                                                                   |
| Controls | [Knob](https://components.soundor.dev/docs/components/knob), [Slider](https://components.soundor.dev/docs/components/slider), [Fader](https://components.soundor.dev/docs/components/fader), [ValueField](https://components.soundor.dev/docs/components/value-field), [TextField](https://components.soundor.dev/docs/components/text-field)                                                                                                                                                                                                                                                                                    |
| Displays | [Plot](https://components.soundor.dev/docs/components/plot), [XYPad](https://components.soundor.dev/docs/components/xy-pad), [LevelMeter](https://components.soundor.dev/docs/components/level-meter), [Spectrogram](https://components.soundor.dev/docs/components/spectrogram), [FrequencyKeyboard](https://components.soundor.dev/docs/components/frequency-keyboard), [EnvelopeEditor](https://components.soundor.dev/docs/components/envelope-editor)                                                                                                                                                                       |
| Layout   | [Panel](https://components.soundor.dev/docs/components/panel), [ControlGroup](https://components.soundor.dev/docs/components/control-group), [Divider](https://components.soundor.dev/docs/components/divider), [ResizeGrip](https://components.soundor.dev/docs/components/resize-grip)                                                                                                                                                                                                                                                                                                                                         |
| Headless | [`useKnob`](https://components.soundor.dev/docs/headless/use-knob), [`useSlider`](https://components.soundor.dev/docs/headless/use-slider), [`useFader`](https://components.soundor.dev/docs/headless/use-fader), [`useValueField`](https://components.soundor.dev/docs/headless/use-value-field), [`useXYPad`](https://components.soundor.dev/docs/headless/use-xy-pad), [`useEnvelopeEditor`](https://components.soundor.dev/docs/headless/use-envelope-editor), [`useResizeGrip`](https://components.soundor.dev/docs/headless/use-resize-grip), [`useSelection`](https://components.soundor.dev/docs/headless/use-selection) |

## Getting Started

In a [Soundor project](https://soundor.dev/docs/getting-started), with pnpm or
npm (Yarn and bun are not supported):

```sh
pnpm add @soundor/components
```

It needs Soundor 0.21, `@soundor/react` 0.21, and React 19.3. Build with the
Soundor CLI, which resolves the runtime imports and packages the bundled
fonts.

```tsx
import { ControlGroup, Knob, Panel, Slider } from '@soundor/components';
import { useState } from 'react';
import { parameters } from 'soundor:parameters';

export function Editor() {
  const [width, setWidth] = useState(0.5);
  return (
    <Panel title="Tone">
      <ControlGroup>
        <Knob parameter={parameters.drive} />
        <Slider label="Width" value={width} onChange={setWidth} />
      </ControlGroup>
    </Panel>
  );
}
```

The knob is bound to a `drive` parameter from the project configuration; the
slider keeps its value in React state.

## Documentation

The API reference and a live demo of every component are at
[components.soundor.dev](https://components.soundor.dev/docs). Start with:

- [Getting started](https://components.soundor.dev/docs): install, bind a control, and use one without a parameter.
- [Theming](https://components.soundor.dev/docs/utils/theming): tokens, slots, and fonts.
- [Live plot data](https://components.soundor.dev/docs/guides/live-plot-data): feed a plot or a meter from the audio side.
- [Keyboard and accessibility](https://components.soundor.dev/docs/guides/keyboard-and-accessibility): keys, labels, and hints for every control.
- [Custom controls](https://components.soundor.dev/docs/guides/custom-controls): the headless hooks with your own visuals.

## Development

Use Node.js 24 (exact version in [`.nvmrc`](.nvmrc)) with Corepack, which
provides the pnpm version pinned in [`package.json`](package.json). Install
Rust stable with the `wasm32-unknown-unknown` target, which the demos need.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm check          # format, lint, the package and website builds, and tests
pnpm dev            # the website, with the live demos
```

The repository has three parts:

- [`packages/components`](packages/components): `@soundor/components`, its public APIs, and its tests.
- [`apps/demos`](apps/demos): the web-runtime app whose build the documentation embeds as live demos.
- [`apps/website`](apps/website): the documentation, built with Fumadocs on TanStack Start and Vite.

Releasing the package and deploying the website are described in
[RELEASING.md](RELEASING.md).

## Contributing

Contributions, bug reports, and ideas are welcome. Open an
[issue](https://github.com/soundor/components/issues) to discuss a change
before a large pull request.

## Ecosystem

| Project                                           | Description                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------ |
| [Soundor](https://github.com/soundor/soundor)     | A framework for building audio plugins with React, TypeScript, and Rust. |
| **Soundor Components**                            | A UI component library designed for audio applications.                  |
| [Soundor Icons](https://github.com/soundor/icons) | Open-source icon collections for Soundor applications.                   |
| [Soundor Orbit](https://github.com/soundor/orbit) | A three-voice stereo delay.                                              |
| [Soundor Prism](https://github.com/soundor/prism) | A parametric equalizer with real-time spectrum analysis.                 |

## License & Branding

Soundor Components is [MIT licensed](LICENSE). The bundled Geist fonts are
under the [SIL Open Font License](packages/components/assets/geist/OFL.txt).

The Soundor name and the Soundor Components logos are not part of the software
license: the logo files in [`assets/brand`](assets/brand) have their own
[notice](assets/brand/LICENSE.md). You are free to build and sell plugins,
open source or proprietary, with Soundor Components under the MIT License, and
to say they are built with Soundor; please don't present them as official
Soundor releases. See [BRANDING.md](BRANDING.md), the
[Soundor Brand Guidelines](https://soundor.dev/brand), and the
[Privacy Policy](https://soundor.dev/privacy).
