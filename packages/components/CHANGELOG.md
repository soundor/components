# @soundor/components

## 0.14.0

### Minor Changes

- 37336d2: Require Soundor and `@soundor/react` 0.26. Update the demos to run on the matching web and VST3 runtimes.

## 0.13.0

### Minor Changes

- 48b480e: Require Soundor and `@soundor/react` 0.25. Update the demos to run on the matching web and VST3 runtimes.

## 0.12.0

### Minor Changes

- 746fc5c: Fill the rectangle a drag draws over a `Plot` with `selection.rectangle`, faintly and in its outline's colour, so the area it selects stands out from the grid and the series.

### Patch Changes

- e864658: Keep the labels of `FrequencyKeyboard` and `Plot.FrequencyKeyboard` in their keys: centred on the key, and all shrunk alike, to 7.5 px at the least, where keys are narrow. A label still too wide starts at its key and runs over the next ones uncut, with no line through it.

## 0.11.0

### Minor Changes

- 0f0f965: End a name longer than its room with "…", on one line: the labels of `Button`, `Toggle`, `SegmentedControl` and `Slider`, the labels above a `ValueField`, `Select` and `TextField`, a `Select`'s value, menu items and headings, `SelectableList` section headings, the titles of `Panel`, `Plot` and `XYPad` with the text at their right, a `Plot`'s legend, and a `Dialog`'s title after its two lines. These wrapped, ran over what is beside them, or were cut with no sign. A `Button`, `Toggle` or `SegmentedControl` is no longer wider than its container. Assistive technology still reads the whole name.
- e4e09ef: Require Soundor and `@soundor/react` 0.24. Update the demos to run on the matching web and VST3 runtimes.

### Patch Changes

- c8ad395: `Dialog` and `AlertDialog` tell whether their body scrolls with Soundor 0.24's `useScrollbar`, which allows for rounding to device pixels, in place of a measurement of their own.
- 6af5012: Fix a menu's plain items being announced as unchecked options beside an item with `checked`: only an item with `checked` set, on or off, reports it. With Soundor 0.24, the web runtime tells screen readers which menu items and `Select` options are checked.

## 0.10.1

### Patch Changes

- 850bdf9: Fix `Dialog` and `AlertDialog` flickering at some editor scales, where rounding to screen pixels made a dialog as tall as its content scroll, grow and stop scrolling again.

## 0.10.0

### Minor Changes

- 867a2a7: Breaking: components are dark by default. Add a dark theme, and make it what components use without a `ThemeProvider`, so an editor that did not choose a theme looks different after this update. To keep light, wrap the editor in one line:

  ```tsx
  <ThemeProvider theme="light">…</ThemeProvider>
  ```

  `ThemeProvider` takes a theme by name, `'light'` or `'dark'`, as well as overrides, and can change at any time without remounting what is in it. `@soundor/components/theme` exports `lightTheme`, `darkTheme`, `ThemeName`, `ThemeProviderProps` and `ColorTokens`. `defaultTheme` is now `darkTheme`, and `createTheme(overrides)` changes the dark theme; use `createTheme(overrides, lightTheme)` for light.

  Add the `dangerForeground` colour token, a danger Button's label, in place of `textInverse`. It is the same colour in light; a theme that changed `textInverse` for that label sets `dangerForeground` instead.

- abaae38: Dialog: add `body="fill"` to `Dialog.Content`, which gives the content the whole area between the header and the actions, edge to edge, with no padding and no scrolling, for a layout with its own panes. `initialFocus`, in AlertDialog too, also takes a ref to any object with `focus(): boolean`, so a component can choose which of its parts gets focus; when it returns false, focus goes where it does by default.
- d213720: Add `Dialog` and `AlertDialog`, a themed surface on the runtime's `Modal`: a title that names the dialog, an optional description and close button, a body that alone scrolls, and end-aligned actions, centred in the editor in an `sm`, `md` or `lg` size held 24 px inside it. Focus starts on `initialFocus`, the first control in the body, or, in an AlertDialog, on Cancel. A press on the backdrop, primary or secondary, closes a Dialog unless `dismissOnOutside` is false, and never an AlertDialog, whose Escape is its Cancel. Add the `danger` Button variant, and the `dangerStrong`, `backdrop`, `backdropStacked` and `shadowStrong` colour tokens.
- c6fe934: Add `EmptyState`, which fills an area that has nothing to show yet: a title, with an optional icon, description and actions, centred in a column, or in a row with `orientation="horizontal"` for a low, wide strip.
- 0cf10ee: Let `Knob`'s and `Toggle`'s `color` be any colour string as well as a theme accent, as Plot series do; a Toggle shows it while on. Add `highlightColor` to `FrequencyKeyboard` and `Plot.FrequencyKeyboard`, which sets the highlighted keys' colour, `lime` by default.
- 873e8b2: Breaking: icons are icon components. `Menu.Item`, `Menu.SubTrigger` and `Select` options take an `icon` component, drawn at the control's icon size in the label's colour, and `renderIcon(state, props, Icon)` in place of an icon function or node. `Button`'s `leading` and `trailing` are replaced by `leadingIcon` and `trailingIcon`, with `renderLeadingIcon` and `renderTrailingIcon`.
- 43d308c: A LevelMeter's live `source` can give a peak and an RMS level together, `{ peak, rms }`, for an RMS bar under a peak tick drawn with no React render.
- d72aa7a: `SelectableList` row action buttons show their `label` in a tooltip when the pointer rests on them, the same words as their menu item and accessibility action. A hidden button shows none, and a press hides it.
- 0be3c6a: `SelectableList` draws a row's action buttons only on the row under the pointer or with focus, so a list at rest shows its items and their state. A `checked` action, such as a favourite, always shows. A hidden button keeps its room and takes no press. The row actions demo and docs drop the "More" button: a row's menu opens on a secondary press, Shift+F10 or the context menu key, and a favourite is drawn as a filled gold star.
- eac0dd5: Add `onItemActivate` to `SelectableList`: Enter selects and then activates an option, a double-click selects on its first click and activates on its second, and assistive technology's default action does what Enter does; Space and a click still only select. Add `initialFocusId`, which focuses an item as the list mounts and scrolls it into view, and `focus(id)` to `useSelection`.
- 7522457: Add `description` to `SelectableList` items, read to assistive technology after the label, for rows whose `renderItem` shows more than it. A `checked` item action is read as part of the option too, by its `label` or its new `checkedDescription`, as "favourite".
- ff29cba: Add a `ref` to `SelectableList`, a `SelectableListHandle` whose `focus(id?)` focuses an item and scrolls it into view, or without an `id` the list's Tab stop, such as from a search field above the list. It never changes the selection, and returns false when there is nothing to focus. `focus` of `useSelection` can be called without an `id` too.
- 5b46997: `SelectableList` and `useSelection` move focus by a page with PageUp and PageDown, a page of the rows the scroll view shows or 10 items, and extend the selection with Shift when `multiple` and `selectionFollowsFocus` are set. Add `onItemKeyDown` to `SelectableList` for the keys the list does not use, such as F to favourite or Delete.
- 49712c4: Add `itemActions` and `itemMenu` to `SelectableList`: secondary actions drawn at the end of each row, such as a favourite star or a "More" button, with an icon component or `renderIcon`, and a context menu per row. The list keeps one Tab stop; each action is also an accessibility action of its option and an item of the row's menu, which opens with Shift+F10 or the context menu key on the focused option.
- 9e46eeb: Add sections to `SelectableList`: an item's `section` shows it under that heading. Each section is announced as a group named by its heading, and headings are neither selectable nor stops for the keyboard.
- cbd2c89: Breaking: `SelectableList` and `useSelection` take two independent options, `multiple` and `selectionFollowsFocus`, in place of `selectionMode`. The `SelectionMode` type is removed.

  | Before                                 | After                            |
  | -------------------------------------- | -------------------------------- |
  | `selectionMode="single"`               | nothing                          |
  | `multiple` or `selectionMode="toggle"` | `multiple`                       |
  | `selectionMode="extended"`             | `multiple selectionFollowsFocus` |

  `selectionFollowsFocus` alone is new: one item is selected, and the arrows, Home, End, PageUp and PageDown select as they move, as for previewing presets. `multiple` alone gains ranges with Shift+click and Shift with a navigation key, which only add, and Ctrl/Cmd+A, which no longer reaches `onItemKeyDown` there.

  With `selectionFollowsFocus`, the item that takes focus from a removed one is selected when no selected item is left, and a secondary press or a long touch on a row selects it unless it is selected already. For this, `useSelection` has a new `onContextMenu(id, event)` to wire to a custom list's items.

- 7291633: Add `Menu.Footer`: items that stay in view below a menu's list while it scrolls, under a divider, in a `DropdownMenu`, a `ContextMenu` or a `Menu.SubContent`. It is part of the same menu for the keyboard, last wherever it is written. Style it with the `Menu` slot `footer`.
- 7291633: Add `initialFocus` to `DropdownMenu.Content`: `'checked'` opens the menu at its first checked item, in the middle of the list, for a menu where `checked` is the current choice, such as the loaded preset. The default, `'first'`, is as before.
- dc242a5: Add `rms` to `LevelMeter`, drawn as the bar with `value` as the peak tick. Add `clipped` and `onClipReset` for a clip state the app keeps; without `clipped`, the meter latches its clip indicators as before.
- b7ec426: Add `source` to `LevelMeter`, an alternative to `value` that reads live levels as a Plot series' source does: each notification draws the meter on the next frame with no React render. `value` is unchanged.
- bf60708: Add `fillOpacity` to `Plot.Area` and `Plot.Band`, the fill's fraction of the series' opacity, 0.1 and 0.25 by default as before. A `Plot.Area` with a `strokeWidth` of 0 draws its fill with no line.
- e5e8b60: Breaking: `Plot`'s `safeZone` makes room for handles past the frame, and the data always maps to the frame. `true` makes room for a `Plot.Marker` of the default size, a number for handles that reach that many pixels, and `{ top, right, bottom, left }` gives it per side: the axes' labels move out past the handle, and a side with no axis gets a margin as wide. The room is what you give, so the plot no longer moves when the first draggable marker appears. `false` by default: a plot with draggable markers no longer insets its data, so give it `safeZone`. `autoSafeZone` and `axisLabelGap` are removed; replace `autoSafeZone={false} axisLabelGap={n}` with `safeZone={n + 1}`. EnvelopeEditor's curve now reaches its frame.
- 4e0348c: Add `Plot.Spectrogram`, a spectrogram drawn in a `Plot`'s frame under its grid, series and markers, with frequency on the plot's x axis and its scale, or on its y axis with `frequencyAxis="y"`, time then running across. The standalone `Spectrogram` is unchanged.
- 6165f24: Add `icon` to `SegmentedControl`'s options: an icon component shown in place of the text, in a 28 px segment, with the `label` as its accessible name and tooltip.
- 2c74a7d: `Spectrogram` and `Plot.Spectrogram` take `mode`: `'sweep'`, as before and by default, or `'scroll'`, which keeps the newest frame at the top (time down) or the right (time across) and moves the history away from it.
- d99173c: A `SpectrumFrame` can say its bins are log-spaced, with `scale: 'log'`. A frame with the display's range, scale and number of bins, as a processor reduces it for the display, is copied into the spectrogram as it is.
- dabddc9: SegmentedControl, Select, DropdownMenu and ContextMenu, and SelectableList take slot styles as functions of their state. A segment, a menu row, a Select's option and a list item or action are each styled for their own state, with a segment's `value`: `SegmentState` and `SegmentedControlState`, `SelectState` and `SelectOptionState`, `MenuItemState`, `SelectableListItemState` and `SelectableListActionState`. A SelectableList's `styles.action` now reaches its action buttons; only the theme's did.
- dd573b7: Knob, Slider, Fader, ValueField and TextField take slot styles as functions of their state: `KnobState`, `SliderState` and `FaderState` (`hovered`, `pressed`, `focusVisible`, `disabled`, `mixed`), `ValueFieldState` (with `editing` and `invalid`) and `TextFieldState`.

  Breaking: `TextFieldIconState` is now `TextFieldState`.

- 93ac010: A slot style in `styles` or a theme's `components` can be a function of the component's state, for Toggle (`ToggleState`: `on`, `mixed`, `hovered`, `pressed`, `focusVisible`, `disabled`) and Button (`ButtonState`). Where a nested theme or an instance sets a slot a parent theme also sets, both apply, functions or not. An icon drawn in a label's colour follows the label's style for the state.

  Breaking: `ToggleIconState` is now `ToggleState` and `ButtonIconState` is now `ButtonState`, with `focusVisible` added; `renderIcon` and the icon renderers receive it.

- d4e8ebf: Draw the thumb of an off `Toggle` switch in `textSecondary`, so that it shows on its track in dark. In light it is slightly lighter than before.
- 822e597: Add `leadingText` and `trailingText` to `TextField`: a short text such as a unit or a prefix, drawn before or after the field's text in muted text, outside the value and read in the field's hint. A side takes a text or an icon, not both, which the types and a run-time error enforce.
- e62115d: Add `clearable` to `TextField`, for search fields: a small × after the text, and Esc, empty a field that has text and keep focus in it, and assistive technology has a "Clear" action. In an empty field Esc goes on, to close what holds the field. Add `selectOnFocus`, for names that are usually replaced: focus from the keyboard or from code selects all the text, while a pointer press keeps placing the caret.
- 821df93: Add `leadingIcon` to `TextField`, an icon component such as a search icon, drawn before the text at the field's icon size in muted text, that takes no focus or presses and is hidden from assistive technology, and `renderLeadingIcon`, which draws it for the field's state. Add `onKeyDown` for keys the field does not use. A press on the field's padding now focuses its text on the web too.
- a1bd054: Add `trailingIcon` to `TextField`, an icon component drawn after the text at the field's icon size in muted text, which like `leadingIcon` takes no focus or presses and is hidden from assistive technology, and `renderTrailingIcon`, which draws it for the field's state.
- e8bb9fc: Add `icon` to `Toggle`: an icon component, drawn at the toggle's size in its label's colour. Add `renderIcon`, which draws the icon for the toggle's state or another glyph of its size, and `iconOnly`, which shows the icon alone in a square with the label as its accessible name. Export `IconProps`, `IconType` and `IconRenderer`.

### Patch Changes

- eeea6ba: Dialog: when the body scrolls, keep the hairlines `spaceLg` from the header and the actions instead of 1px and 3px.
- 009b7b9: `SelectableList`: a press on a row's action no longer focuses the row, so the row's actions hide again when the pointer leaves, and focus stays where it was, such as in a search field or on another row.
- fe2dc89: `SelectableList` and `useSelection` keep focus in the list when the focused item is removed, by its menu's Delete or a filter: it moves to the next enabled item, or the previous one past the end, and with none left to the next control, as Tab would.
- cc365f1: `SelectableList` draws a row's focus ring inside the row, as `SegmentedControl` does, so a scroll view around the list no longer cuts it at its sides or at its top and bottom edges.
- 227e678: `SelectableList` draws only the rows whose state changed on a click, a selection or a focus change, rather than every row. It keeps each item's `itemActions` while the item and the function stay the same, and calls `itemMenu` only as an item's menu opens; keep `items` and those functions stable for long lists.
- 7291633: Fix `maxHeight` and `maxWidth` being ignored in the root styles of `DropdownMenu`, `ContextMenu`, `Popover` and `Tooltip`, and in `Select`'s `popup`. In pixels, the smaller of them and the room in the editor now holds, and the popup takes its side by that size.
- 4daa97c: A scrolling Spectrogram or Plot.Spectrogram moves smoothly, at the rate frames arrive, in place of a step for each frame. Each frame slides in over about as long as the next takes to come, so it shows up to one frame later. It no longer shimmers as it moves: each slot keeps the same width in device pixels as it moves, where columns or rows used to change width from one frame to the next. Switching `mode` now starts the history again.
- 9a318e8: The spectrogram draws its history as one picture, a pixel per bin and time slot, instead of a rectangle per bin: a frame costs the same few canvas calls whatever `bins` is, and a change of `amplitudeRange`, `colorMap` or the theme colours the history again at once.
- 712763f: Fix `Tooltip` stretching a short label to 120 px: it took the menu surface's least width. A tooltip is now as wide as its text.

## 0.9.0

### Minor Changes

- 779415a: Require Soundor and `@soundor/react` 0.23. Update the demos to run on the matching web and VST3 runtimes.

## 0.8.0

### Minor Changes

- 4dd459d: Require Soundor and `@soundor/react` 0.22. Update the demos to run on the matching web and VST3 runtimes.

## 0.7.1

### Patch Changes

- 98f399d: Update the internal menu focus handle and plot controller to comply with React's immutability lint rule without changing their behavior.

## 0.7.0

### Minor Changes

- 0e93d42: Add `checkedStyle="highlight"` to `Menu.Item`, which shows a checked item with the selection accent instead of a tick, as `Select` does, and let its `icon` be a function of the row's state, so a glyph follows the label's colour.
- 186bdbd: Add `axisLabelGap` to `Plot`, which sets the axis labels further from their lines, with longer ticks, and `autoSafeZone`, which can turn off the safe zone draggable markers keep so the data maps to the frame.

## 0.6.0

### Minor Changes

- de82dc2: Shorten `LevelMeter`'s default clip-reset names to phrases such as “Output clip, channel 1”. Use the new `channelLabels` and `clipResetLabel` props to customize channel names and clip-reset wording.
- cae3ffa: Add opt-in `selectionMode="extended"` to `SelectableList` and `useSelection`: click to replace, Ctrl/Cmd+click to toggle, Shift+click to select a range, and use the keyboard to navigate, extend ranges, toggle options or select all. Existing single and `multiple` behavior is unchanged.

### Patch Changes

- edb3926: Make `SelectableList` a single Tab stop. Tab enters on the first enabled selected option (or the first enabled option) and returns to the last-focused option. Arrow keys, Home and End continue to move focus without changing selection. Custom lists can use the same behavior through `useSelection`. This requires `@soundor/react` 0.21.1 or later within the 0.21 series.

## 0.5.0

### Minor Changes

- 6112d93: Add Popover, a themed interactive floating surface with trigger and external anchors, controlled visibility, and optional modal focus and dismissal behavior.
- 4ea9df3: Add optional Popover and Tooltip arrows that track the anchor through flips and shifts.
- f9a1c7b: Add a real-time Spectrogram display with bounded, incremental sweep history and externally supplied spectrum frames.
- cc1a365: Plot rectangle selection now starts with a plain background drag when both `multiple` and `rectangle` are enabled. Shift adds to the selection, and Ctrl (Cmd on macOS) toggles it. In this configuration, rectangle selection takes precedence over `onBackgroundDrag`; disable `rectangle` to keep custom background drags. Marker clicks select, add, or toggle. Dragging a selected marker moves the group by default, and Shift adjusts the drag speed continuously.
- 1731927: Extend shared popup placement to support rectangular and dynamic anchors in Soundor view coordinates. Keep anchored menus aligned when their trigger moves or changes size.
- fa05353: Add submenus to DropdownMenu and ContextMenu: `Menu.Sub`, `Menu.SubTrigger` and `Menu.SubContent`, nesting to any depth. A submenu opens on a short rest or a press, or from the keyboard, and stays open while the pointer heads for it across the rows in between. The `Menu` theme gains `chevron` and `itemOpen` slots.
- 242fd62: Add a controlled mixed-value display to ValueField, Knob, Slider, Fader, Toggle, SegmentedControl, and Select. Mixed controls stay editable and report the first new value through their existing change handlers.
- 12db3c1: Add a musical pitch keyboard visualization with configurable tuning, labels, and highlights, usable standalone or aligned with a Plot axis.
- 54eff18: Add Tooltip for supplementary text on hover and keyboard focus, with delayed visibility and external anchors using shared popup placement.
- 6d91b29: Expose semantic Plot background pointer, press, double-click, context menu and drag events with plot and data coordinates.
- 92c24a8: Add controlled Plot marker selection, Shift-drag rectangle selection, and grouped drag events with logical-pixel displacement.
- 2f80b29: Extend Plot markers with custom faces, selection and removal, axis locks and constraints, semantic pointer callbacks, accessible value descriptions, and external overlay anchors.
- 22bee4a: Support named, independent Plot axes, with per-layer axis references, configurable placement and visibility, and scale-specific coordinate conversion.
- 849c5bf: Select icons now live on `option.icon` as a React node or a renderer that receives the label color and option state. Migrate `getOptionIcon` callbacks to per-option icons. Parameter-bound Selects can supply `{ value, icon }` entries through `options`. The selected option remains visually distinct while another row has focus.

  Set `hideCheckmark` to hide the selected option's checkmark without changing its accessible state.

- 3bc1a6a: Add option icons, icon-only triggers, and custom selected-value rendering to Select, including parameter-bound choices.
- af4915b: Add SelectableList and a headless useSelection hook for controlled, keyboard-operable single and multiple selection.

### Patch Changes

- e6b6cc9: Center the default labels vertically in SelectableList items.
- a7cc38c: Let tall popovers scroll within the space available beside their anchor so clipped controls remain reachable.

## 0.4.0

### Minor Changes

- f31a5e9: Make menus and Plot compositional.

  - `Dropdown` is replaced by `DropdownMenu`, with `DropdownMenu.Trigger` (which enhances its one child, such as a Button, without adding a view) and `DropdownMenu.Content`. Placement props move to the content.
  - `ContextMenu` takes a `ContextMenu.Trigger` and a `ContextMenu.Content` in place of `items` and its child. The trigger keeps the child's role, name, value, actions and focus. `longPressDelay` is removed: a long touch opens the menu on the platform's long press, as Soundor's engine recognises it. The accessibility action is now the engine's `showContextMenu`, offered as AXShowMenu, UI Automation's `ShowContextMenu` and AT-SPI's `popup` where the platform has them, in place of the custom `showMenu` ("Show menu").
  - Menu items are `Menu.Item`, `Menu.Divider` and the new `Menu.Label`, shared by both menus and usable from components of your own, fragments, conditions and lists. `Menu.Item` takes its label as children and `onPress` in place of `onSelect`. `parameterMenuItems()` becomes the `ParameterMenuItems` component. The `MenuItem`, `MenuAction`, `MenuSeparator` and `DropdownTriggerProps` types are removed.
  - `Plot` takes its parts as children: `Plot.XAxis`, `Plot.YAxis`, `Plot.Grid`, `Plot.Line`, `Plot.Area`, `Plot.Steps`, `Plot.Bars`, `Plot.Points`, `Plot.Band`, `Plot.Marker`, `Plot.HorizontalLine`, `Plot.VerticalLine`, `Plot.Legend` and `Plot.Readout`. The `series`, `seriesSource`, `x`, `y`, `markers`, `legend`, `readout` and `overlay` props are removed. Live data is a `source` on each series (`PlotSource<PlotSamples>`), still drawn without a React render; views of your own inside a Plot read its coordinates with `usePlotCoordinates()`. An axis left out spans the data and draws no labels, and the grid is drawn only with `Plot.Grid`. The `PlotSeries`, `PlotMarker` and `PlotSeriesSource` exports are removed from the package root.
  - `@soundor/components/chart`: `PlotSeriesSource` is replaced by `PlotSource`, `PlotMarker` loses its unused callbacks, and `drawAxes` takes which axes to draw. The theme's `Menu` slots gain `heading`.

- 721c3c3: Require Soundor 0.21 and `@soundor/react` 0.21. Read-only numeric controls can receive focus and open a context menu for copying their value without allowing edits. Disabled range controls rely on the runtime to block input and focus.
- baabdf5: Remove the display-only `shortcut` property from `Dropdown` and `ContextMenu` items and the corresponding `Menu.shortcut` theme slot. Remove these properties when upgrading. Menu keyboard navigation is unchanged.

## 0.3.0

### Minor Changes

- ab0e347: `Alt`-click (`Option`-click on a Mac) resets a Knob, Slider, Fader, ValueField, XYPad, draggable Plot marker or EnvelopeEditor handle to its default, as a double-click does, in one gesture and without a drag or a Slider's jump to the pointer. It is the pointer's reset on a ValueField, whose double-click types a value. The headless hooks get it too.

  A press on a Slider's thumb or an XYPad's handle grabs it where it is, and only a press elsewhere jumps to the pointer. A double-click resets only on the thumb or handle: one elsewhere jumps there and resets nothing, where it used to jump, then reset. `useSlider`, `useXYPad` and the other headless hooks take a `grabRadius` option for this.

- 6fac8f0: `Delete` or `Backspace` (the key a Mac labels "delete") resets the focused Knob, Slider, Fader, ValueField, XYPad, draggable Plot marker or EnvelopeEditor handle to its default, in one gesture: the keyboard's reset, beside the screen reader's reset action. With Command, Control or Alt held, the keys are left to shortcuts of their own; the headless hooks get it too.

## 0.2.0

### Minor Changes

- 8746bca: Add `Select`, `Dropdown`, `ContextMenu` and `EnvelopeEditor`, on shared popup and menu infrastructure built on Soundor's `Portal` and `FocusScope`.

  - `Select` chooses one value from a list: bound to a choice parameter, it takes the options, label and value from it and writes with history; without one it is controlled or uncontrolled, with a placeholder, disabled options and custom option rows.
  - `Dropdown` opens a menu of actions from a trigger of your own, beside it even when opened in code before any press, or beside an `anchor` of yours; a popup follows its anchor if it moves. `ContextMenu` opens one for the control it is given, with no view of its own around it: on the secondary press or a long touch at the pointer, with Shift+F10 or the context menu key beside the focused control, and from a screen reader's "Show menu" action. Both share one item model: actions, separators, icons, displayed shortcuts and checked items. A shortcut is written once (`Mod+Shift+Z`) and shown the way the platform writes it (`⇧⌘Z` on macOS, `Ctrl+Shift+Z` elsewhere), and `formatShortcut` does the same for your own views. `parameterMenuItems` builds a parameter's reset, enter-value, copy and paste items.
  - `EnvelopeEditor` edits an ADSR envelope by its handles, drawn on a Plot, each stage bound to a parameter or held in state; `useEnvelopeEditor` is its interaction alone, from `@soundor/components/headless`.
  - `Plot` takes an `overlay` of views in its coordinates and a `safeZone`; `useXYPad` takes `keyGesture: 'axis'` and `resetOnDoubleClick`; `Button` takes an `accessibilityState`. Every control takes a `ref` to its focusable node, and `accessibilityActions` and `onAccessibilityAction` of yours after its own (`HostProps`). The theme gains a `shadow` colour and slots for `Select`, `Menu` and `EnvelopeEditor`.

- 5de5bb9: `SegmentedControl` infers its value type from a `parameter`, so `<SegmentedControl parameter={parameters.mode} />` no longer needs a type argument. Bound to a parameter, it takes its options, value and label from it and rejects `options`, `value`, `defaultValue` and `onChange`; use `parameter.subscribe` to observe changes. Without a parameter, `options` is now required.

## 0.1.0

### Minor Changes

- 36f7b95: Release Soundor’s styled controls, displays, and editor resize grip, with bundled Geist and Geist Mono fonts. The `headless` entry exports interaction hooks for custom controls without loading the theme or fonts, and the `chart` entry exports scales and drawing helpers for custom displays.
