import { render, screen } from '@soundor/testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { Button } from '../index';
import { createTheme, defaultTheme, ThemeProvider } from '../theme';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('theme overrides merge tokens and slots, and the instance wins over nested providers', async () => {
  const base = createTheme({
    color: { surface: '#334455' },
    components: {
      Button: {
        root: { height: 36, borderRadius: 7 },
        label: { color: '#112233' },
      },
    },
  });
  const merged = createTheme(
    { typography: { button: { fontSize: 12 } } },
    base,
  );
  expect(merged.typography.button.letterSpacing).toBe(
    defaultTheme.typography.button.letterSpacing,
  );
  expect(defaultTheme.color.surface).toBe('#1d1f25');
  await render(
    <ThemeProvider theme={base}>
      <ThemeProvider
        theme={{ components: { Button: { root: { paddingHorizontal: 15 } } } }}
      >
        <Button style={{ height: 32 }}>Play</Button>
      </ThemeProvider>
    </ThemeProvider>,
  );
  const button = screen.getByRole('button', { name: 'Play' });
  expect(button.style).toMatchObject({
    height: 32,
    backgroundColor: '#334455',
    borderRadius: 7,
    paddingHorizontal: 15,
  });
});

test('createTheme composes a state style with the slot it overrides', () => {
  const parent = createTheme({
    components: {
      Toggle: {
        root: { borderRadius: 2, borderColor: '#808080' },
        label: ({ on }) => (on ? { color: '#ff9f43' } : undefined),
      },
    },
  });
  const theme = createTheme(
    {
      components: {
        Toggle: {
          root: ({ hovered }) => hovered && { borderColor: '#30c0ff' },
          label: { fontSize: 13 },
        },
      },
    },
    parent,
  );
  const state = {
    on: true,
    mixed: false,
    hovered: false,
    pressed: false,
    focusVisible: false,
    disabled: false,
  };
  const { root, label } = theme.components.Toggle ?? {};
  if (typeof root !== 'function' || typeof label !== 'function')
    throw new Error('Expected state styles.');
  expect(root(state)).toEqual({ borderRadius: 2, borderColor: '#808080' });
  expect(root({ ...state, hovered: true })).toEqual({
    borderRadius: 2,
    borderColor: '#30c0ff',
  });
  expect(label(state)).toEqual({ color: '#ff9f43', fontSize: 13 });
  expect(label({ ...state, on: false })).toEqual({ fontSize: 13 });
});
