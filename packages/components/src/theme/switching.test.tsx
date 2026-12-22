import {
  act,
  advanceTime,
  render,
  screen,
  userEvent,
} from '@soundor/testing-library/react';
import type { ReactNode } from 'react';
import { overlayRoot, root, type UiNode } from 'soundor:ui';
import { afterEach, expect, test, vi } from 'vitest';

import {
  Button,
  ControlGroup,
  Dialog,
  Divider,
  EmptyState,
  EnvelopeEditor,
  Fader,
  FrequencyKeyboard,
  Knob,
  LevelMeter,
  Panel,
  Plot,
  ResizeGrip,
  SegmentedControl,
  Select,
  SelectableList,
  Slider,
  Spectrogram,
  TextField,
  Toggle,
  Tooltip,
  ValueField,
  XYPad,
} from '../index';
import { stubCanvases } from '../test-utils';
import {
  createTheme,
  darkTheme,
  lightTheme,
  ThemeProvider,
  useTheme,
  type ColorTokens,
  type Theme,
  type ThemeName,
} from './index';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * A theme whose every token is a colour of its own, `#<prefix>00NN`: the
 * themes share their display's colours, so between those two a display that
 * kept its old ones would look right.
 */
function probe(prefix: string): Theme {
  const names = Object.keys(darkTheme.color) as (keyof ColorTokens)[];
  const color = Object.fromEntries(
    names.map((name, i) => [
      name,
      `#${prefix}00${i.toString(16).padStart(2, '0')}`,
    ]),
  );
  return createTheme({ color });
}

const nodesOf = (from: UiNode): UiNode[] => [
  from,
  ...from.children.flatMap(nodesOf),
];
const mounted = () => [...nodesOf(root), ...nodesOf(overlayRoot)];

/** All an SVG draws with, down its scene. */
function sceneOf(scene: unknown): unknown {
  const { presentation, children = [] } = (scene ?? {}) as {
    presentation?: object;
    children?: readonly unknown[];
  };
  return [{ ...presentation }, children.map(sceneOf)];
}

/** What the tree is drawn with: each node's style, and its SVG's paints. */
const drawn = () =>
  mounted().map((node) =>
    JSON.stringify([
      { ...node.style },
      sceneOf((node as { svgScene?: unknown }).svgScene),
    ]),
  );

/** The colours each node is drawn in, in order. */
const colors = () =>
  drawn().map((node) => node.match(/#[\da-f]{3,8}|rgba?\([^)]*\)/gi) ?? []);

/** Gives each canvas in the tree a size, so that it draws. */
const layOut = (canvas: ReturnType<typeof stubCanvases>) =>
  act(() => {
    for (const node of mounted())
      if ('getContext' in node) canvas.resize(node, 240, 120);
  });

const silence = new Float32Array(16).fill(-200);
const meterSource = { get: () => [-6, 1], subscribe: () => () => {} };
const spectrumSource = {
  get: () => ({ values: silence, frequencyRange: [20, 20_000] as const }),
  subscribe: () => () => {},
};
const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C', disabled: true },
];
const listItems = [
  { id: 'a', label: 'Item', section: 'One' },
  { id: 'b', label: 'Other', section: 'Two' },
];
const Glyph = ({ color }: { color: string }) => (
  <Divider style={{ backgroundColor: color }} />
);

/** Every component, in the states that change its colours. */
function Everything() {
  return (
    <>
      <Panel title="Panel" indicator trailing="On">
        <Button>Surface</Button>
        <Button variant="accent">Accent</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button disabled>Disabled</Button>
        <Button loading>Loading</Button>
        {(['button', 'chip', 'switch'] as const).map((variant) => (
          <ControlGroup key={variant} title={variant} dividers>
            <Toggle label={`${variant} off`} variant={variant} />
            <Toggle label={`${variant} on`} variant={variant} value />
            <Toggle label={`${variant} mixed`} variant={variant} mixed />
            <Toggle label="Voice" variant={variant} value color="coral" />
          </ControlGroup>
        ))}
      </Panel>
      <SegmentedControl label="Text" options={options} />
      <SegmentedControl
        label="Icons"
        options={options.map((option) => ({ ...option, icon: Glyph }))}
      />
      <Select label="Select" options={options} defaultValue="a" />
      <SelectableList
        accessibilityLabel="List"
        items={listItems}
        selectedIds={['a']}
        onSelectionChange={() => {}}
      />
      <TextField label="Text" value="x" />
      <ValueField label="Value" />
      <Knob label="Knob" value={0.5} />
      <Knob label="Voice knob" value={0.5} color="lavender" />
      <Knob label="Mixed knob" mixed />
      <Slider label="Slider" value={0.5} />
      <Fader label="Fader" value={0.5} ticks={[0, 1]} />
      <Divider />
      <ResizeGrip />
      <EmptyState title="Nothing" description="Here" icon={Glyph} />
      <Panel variant="display" title="Display" trailing="Note">
        <LevelMeter label="Meter" value={[-6, 2]} ticks={[-12, 0]} />
        <LevelMeter label="Live" source={meterSource} />
        <Plot width={240} height={120} title="Plot" note="Note">
          <Plot.XAxis domain={[0, 1]} />
          <Plot.YAxis domain={[0, 1]} />
          <Plot.Grid />
          <Plot.Area label="Area" values={[0, 1]} />
          <Plot.Line label="Line" values={[0, 1]} />
          <Plot.Marker x={0.5} y={0.5} label="1" onMove={() => {}} />
          <Plot.HorizontalLine value={0.5} />
          <Plot.Legend />
        </Plot>
        <XYPad
          title="Pad"
          x={{ label: 'X', value: 0.5 }}
          y={{ label: 'Y', value: 0.5 }}
        />
        <Spectrogram source={spectrumSource} width={240} height={120} />
        <FrequencyKeyboard width={240} highlightedNotes={[69]} />
        <EnvelopeEditor title="Envelope" />
      </Panel>
      <Tooltip open content="Tip">
        <Button>Tipped</Button>
      </Tooltip>
      <Dialog open>
        <Dialog.Content>
          <Dialog.Title>Dialog</Dialog.Title>
          <Dialog.Description>About it</Dialog.Description>
          <Dialog.Actions>
            <Dialog.Cancel />
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog>
    </>
  );
}

test('switching recolours every component in place, displays and overlays too', async () => {
  const canvas = stubCanvases();
  const before = probe('a1');
  const after = probe('b2');
  const page = (theme: Theme) => (
    <ThemeProvider theme={theme}>
      <Everything />
    </ThemeProvider>
  );
  const { rerender } = await render(page(before));
  await layOut(canvas);
  const nodes = mounted();
  expect(drawn().join()).toContain('#a100');
  expect(canvas.paints.join()).toContain('#a100');
  canvas.paints.length = 0;
  canvas.fills.length = 0;
  canvas.draws.length = 0;
  await rerender(page(after));
  // The same nodes: nothing remounted.
  expect(mounted()).toHaveLength(nodes.length);
  expect(mounted().every((node, i) => node === nodes[i])).toBe(true);
  expect(drawn().filter((node) => node.includes('#a100'))).toEqual([]);
  expect(canvas.paints.length).toBeGreaterThan(0);
  expect(canvas.paints.filter((color) => color.startsWith('#a1'))).toEqual([]);
  const { color } = after;
  for (const token of ['displayGrid', 'displayMuted', 'lavender'] as const)
    expect(canvas.paints).toContain(color[token]);
  // The spectrogram's picture, coloured again: silence is the display's ground.
  const picture = canvas.draws.map(({ source }) => canvas.pixelsOf(source));
  expect(picture[0]?.at(0, 0)).toBe(
    [1, 3, 5]
      .map((i) => parseInt(color.display.slice(i, i + 2), 16))
      .concat(255)
      .join(),
  );
});

test('switching back and forth ten times leaves no colour of the other theme', async () => {
  const canvas = stubCanvases();
  const page = (theme: ThemeName) => (
    <ThemeProvider theme={theme}>
      <Everything />
    </ThemeProvider>
  );
  const { rerender } = await render(page('dark'));
  await layOut(canvas);
  const dark = colors();
  await rerender(page('light'));
  const light = colors();
  expect(light).not.toEqual(dark);
  for (let i = 0; i < 10; i++) {
    await rerender(page(i % 2 ? 'light' : 'dark'));
    expect(colors()).toEqual(i % 2 ? light : dark);
  }
});

const ground = (name: string) =>
  screen.getByRole('button', { name }).style.backgroundColor;

test('a component uses dark by default, and the theme of its nearest provider', async () => {
  await render(
    <>
      <Button>None</Button>
      <ThemeProvider theme="light">
        <Button>Light</Button>
        <ThemeProvider theme="dark">
          <Button>Dark in light</Button>
          <ThemeProvider theme={lightTheme}>
            <Button>Light object</Button>
          </ThemeProvider>
        </ThemeProvider>
        <ThemeProvider theme={{ spacing: { spaceLg: 14 } }}>
          <Button>Overrides</Button>
        </ThemeProvider>
      </ThemeProvider>
    </>,
  );
  expect(ground('None')).toBe(darkTheme.color.surface);
  expect(ground('Light')).toBe(lightTheme.color.surface);
  expect(ground('Dark in light')).toBe(darkTheme.color.surface);
  expect(ground('Light object')).toBe(lightTheme.color.surface);
  expect(ground('Overrides')).toBe(lightTheme.color.surface);
});

test('a theme by name keeps the tokens and slots around it, and a wrong name throws', async () => {
  const read = vi.fn<(theme: Theme) => void>();
  function Read() {
    read(useTheme());
    return null;
  }
  const slots = { Button: { root: { borderRadius: 1 } } };
  await render(
    <ThemeProvider
      theme={{
        color: { surface: '#123456' },
        spacing: { spaceLg: 14 },
        components: slots,
      }}
    >
      <ThemeProvider theme="light">
        <Read />
      </ThemeProvider>
    </ThemeProvider>,
  );
  const theme = read.mock.lastCall![0];
  expect(theme.color).toEqual(lightTheme.color);
  expect(theme.spacing.spaceLg).toBe(14);
  expect(theme.components).toEqual(slots);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(
      <ThemeProvider theme={'ink' as ThemeName}>
        <Read />
      </ThemeProvider>,
    ),
  ).rejects.toThrow('ThemeProvider: there is no theme "ink"');
});

/** Renders in dark; returns what switches to light. */
async function inDark(children: ReactNode) {
  const page = (theme: ThemeName) => (
    <ThemeProvider theme={theme}>{children}</ThemeProvider>
  );
  const { rerender } = await render(page('dark'));
  return () => rerender(page('light'));
}

test('a drag in progress and keyboard focus survive a switch', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(value: number) => void>();
  const toLight = await inDark(
    <Knob label="Drive" defaultValue={0.5} onChange={onChange} />,
  );
  const knob = screen.getByRole('adjustable', { name: 'Drive' });
  await user.pointer({ target: knob, keys: '[MouseLeft>]', clientY: 100 });
  await user.pointer({ clientY: 90 });
  const reached = onChange.mock.lastCall![0];
  await toLight();
  expect(screen.getByRole('adjustable', { name: 'Drive' })).toBe(knob);
  expect(knob.focused).toBe(true);
  await user.pointer({ clientY: 80 });
  expect(onChange.mock.lastCall![0]).toBeGreaterThan(reached);
  await user.pointer({ keys: '[/MouseLeft]' });
});

test('an open value editor keeps its text and focus through a switch', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn<(value: number) => void>();
  const toLight = await inDark(
    <ValueField label="Time" defaultValue={0.5} onChange={onChange} />,
  );
  await user.dblClick(screen.getByRole('adjustable', { name: 'Time' }));
  await user.keyboard('0.2');
  const input = screen.getByRole('textinput', { name: 'Time' });
  const typed = input.value;
  await toLight();
  expect(screen.getByRole('textinput', { name: 'Time' })).toBe(input);
  expect(input.value).toBe(typed);
  expect(input.focused).toBe(true);
  expect(input.parent?.style.backgroundColor).toBe(
    lightTheme.color.surfaceInset,
  );
  await user.keyboard('5{Enter}');
  expect(onChange).toHaveBeenCalledOnce();
});

test('a meter holds its peak and its clip through a switch', async () => {
  let level = 2;
  const listeners = new Set<() => void>();
  const source = {
    get: () => level,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const toLight = await inDark(
    <LevelMeter label="Out" source={source} peakHold={60} fallRate={1000} />,
  );
  await act(() => {
    level = -40;
    for (const listener of listeners) listener();
  });
  await advanceTime(200);
  const tick = () =>
    screen
      .getByRole('progressbar', { name: 'Out' })
      .children.find(
        (bar) => bar.style.backgroundColor === lightTheme.color.displayText,
      )?.style.bottom;
  const held = tick();
  expect(held).toBeDefined();
  await toLight();
  expect(tick()).toBe(held);
  expect(screen.getByRole('togglebutton', { name: 'Out clip' })).toBeChecked();
});

test("a plot's readout stays under a still pointer through a switch", async () => {
  const canvas = stubCanvases();
  const user = userEvent.setup();
  const toLight = await inDark(
    <Plot width={240} height={120} accessibilityLabel="Response">
      <Plot.XAxis domain={[0, 1]} />
      <Plot.YAxis domain={[0, 1]} />
      <Plot.Line label="Gain" values={[0, 1]} />
      <Plot.Readout />
    </Plot>,
  );
  await layOut(canvas);
  const plot = screen.getByRole('image', { name: 'Response' });
  // No layout here: the plot's box, as a runtime would report it.
  for (const node of [plot, plot.parent!])
    Object.defineProperty(node, 'getBoundingClientRect', {
      value: () => ({ x: 0, y: 0, width: 240, height: 120 }),
    });
  // Its crosshair is the one part drawn in displayText.
  const crosshair = () => canvas.paints.includes(darkTheme.color.displayText);
  expect(crosshair()).toBe(false);
  await user.pointer({ target: plot, clientX: 120, clientY: 60 });
  await advanceTime(20);
  expect(crosshair()).toBe(true);
  canvas.paints.length = 0;
  await toLight();
  expect(crosshair()).toBe(true);
});
