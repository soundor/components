import { act, render, screen, userEvent } from '@soundor/testing-library/react';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Button, ContextMenu, DropdownMenu, Knob, Menu } from '../../index';
import { ThemeProvider } from '../../theme';
import { tokens } from '../../theme/tokens';

afterEach(() => {
  vi.restoreAllMocks();
});

function Presets({ children }: { children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger>
        <Button>Preset</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>{children}</DropdownMenu.Content>
    </DropdownMenu>
  );
}

const item = (name: string) => screen.getByRole('menuitem', { name });
const labels = () =>
  screen.getAllByRole('menuitem').map((row) => row.accessibility.label);
const press = (label: string, onPress = () => {}) => (
  <Menu.Item onPress={onPress}>{label}</Menu.Item>
);
const isDivider = (node: ReturnType<typeof item> | undefined) =>
  node?.style.height === tokens.size.borderHairline;

async function openFromKeyboard() {
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{Enter}');
  return user;
}

describe('Menu.Footer', () => {
  test('is last on screen and for the keyboard, though written first', async () => {
    const browse = vi.fn<() => void>();
    await render(
      <Presets>
        <Menu.Footer>{press('Open browser…', browse)}</Menu.Footer>
        {press('Air')}
        {press('Body')}
      </Presets>,
    );
    const user = await openFromKeyboard();
    expect(labels()).toEqual(['Air', 'Body', 'Open browser…']);
    // One menu, its first row focused: the footer's is not the first.
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(item('Air').focused).toBe(true);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(item('Open browser…').focused).toBe(true);
    await user.keyboard('{ArrowDown}');
    expect(item('Air').focused).toBe(true);
    await user.keyboard('{ArrowUp}');
    expect(item('Open browser…').focused).toBe(true);
    await user.keyboard('{Home}');
    expect(item('Air').focused).toBe(true);
    await user.keyboard('{End}');
    expect(item('Open browser…').focused).toBe(true);
    await user.keyboard('{PageUp}');
    expect(item('Air').focused).toBe(true);
    await user.keyboard('{PageDown}');
    expect(item('Open browser…').focused).toBe(true);
    await user.keyboard('{Home}o');
    expect(item('Open browser…').focused).toBe(true);
    await user.keyboard('{Enter}');
    expect(browse).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'Preset' }).focused).toBe(true);
  });

  test('works in a fragment, a condition and a component, and comes and goes while open', async () => {
    let show: (shown: boolean) => void = () => {};
    function Browse() {
      const [shown, setShown] = useState(true);
      useLayoutEffect(() => {
        show = setShown;
      }, []);
      return shown && <Menu.Footer>{press('Open browser…')}</Menu.Footer>;
    }
    await render(
      <Presets>
        <>
          <Browse />
          {press('Air')}
        </>
      </Presets>,
    );
    const user = await openFromKeyboard();
    expect(labels()).toEqual(['Air', 'Open browser…']);
    await act(() => show(false));
    expect(labels()).toEqual(['Air']);
    await act(() => show(true));
    expect(labels()).toEqual(['Air', 'Open browser…']);
    // Focus stayed where it was.
    expect(item('Air').focused).toBe(true);
    await user.keyboard('{End}');
    expect(item('Open browser…').focused).toBe(true);
  });

  test('has a divider above it, unless the menu has nothing else', async () => {
    const footerOf = (label: string) => item(label).parent!.parent!;
    const { rerender } = await render(
      <Presets>
        {press('Air')}
        <Menu.Footer>{press('Open browser…')}</Menu.Footer>
      </Presets>,
    );
    const user = await openFromKeyboard();
    expect(isDivider(footerOf('Open browser…').children[0])).toBe(true);
    await user.keyboard('{Escape}');

    await rerender(
      <Presets>
        <Menu.Footer>{press('Open browser…')}</Menu.Footer>
      </Presets>,
    );
    await user.keyboard('{Enter}');
    // A menu of only a footer opens, with its first row focused.
    expect(item('Open browser…').focused).toBe(true);
    expect(footerOf('Open browser…').children.some(isDivider)).toBe(false);
  });

  test('leaves room for the tick of a checked item in the list, and has a theme slot', async () => {
    await render(
      <ThemeProvider
        theme={{ components: { Menu: { footer: { paddingTop: 7 } } } }}
      >
        <Presets>
          <Menu.Item checked>Air</Menu.Item>
          <Menu.Footer>{press('Open browser…')}</Menu.Footer>
        </Presets>
      </ThemeProvider>,
    );
    await openFromKeyboard();
    expect(item('Open browser…').children).toHaveLength(2);
    expect(item('Open browser…').parent!.parent!.style.paddingTop).toBe(7);
  });

  test('a second one throws, as does one outside a menu', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      render(<Menu.Footer>{press('Loose')}</Menu.Footer>),
    ).rejects.toThrow(/Menu.Footer belongs inside/);
    await expect(
      render(
        <DropdownMenu defaultOpen>
          <DropdownMenu.Trigger>
            <Button>Preset</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <Menu.Footer>{press('One')}</Menu.Footer>
            <Menu.Footer>{press('Two')}</Menu.Footer>
          </DropdownMenu.Content>
        </DropdownMenu>,
      ),
    ).rejects.toThrow('A menu takes one Menu.Footer.');
  });

  test('works in a ContextMenu', async () => {
    const learn = vi.fn<() => void>();
    await render(
      <ContextMenu>
        <ContextMenu.Trigger>
          <Knob label="Drive" />
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <Menu.Footer>{press('MIDI learn', learn)}</Menu.Footer>
          {press('Reset')}
        </ContextMenu.Content>
      </ContextMenu>,
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Shift>}{F10}{/Shift}');
    expect(labels()).toEqual(['Reset', 'MIDI learn']);
    expect(item('Reset').focused).toBe(true);
    await user.keyboard('{End}{Enter}');
    expect(learn).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('works in a submenu, beside its parent’s own, and can hold a submenu', async () => {
    const chosen = vi.fn<(label: string) => void>();
    await render(
      <Presets>
        <Menu.Sub>
          <Menu.SubTrigger>Bank</Menu.SubTrigger>
          <Menu.SubContent>
            {press('Factory')}
            <Menu.Footer>
              {press('Manage banks…', () => chosen('Manage'))}
            </Menu.Footer>
          </Menu.SubContent>
        </Menu.Sub>
        <Menu.Footer>
          <Menu.Sub>
            <Menu.SubTrigger>More</Menu.SubTrigger>
            <Menu.SubContent>
              {press('Import…', () => chosen('Import'))}
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Footer>
      </Presets>,
    );
    const user = await openFromKeyboard();
    await user.keyboard('{ArrowRight}');
    expect(item('Factory').focused).toBe(true);
    await user.keyboard('{End}');
    expect(item('Manage banks…').focused).toBe(true);
    // Back out, and into the footer's own submenu.
    await user.keyboard('{ArrowLeft}');
    expect(item('Bank').focused).toBe(true);
    await user.keyboard('{End}{ArrowRight}');
    expect(item('Import…').focused).toBe(true);
    await user.keyboard('{Enter}');
    expect(chosen).toHaveBeenCalledExactlyOnceWith('Import');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('the pointer highlights a footer row and chooses it', async () => {
    const browse = vi.fn<() => void>();
    await render(
      <Presets>
        {press('Air')}
        <Menu.Footer>{press('Open browser…', browse)}</Menu.Footer>
      </Presets>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Preset' }));
    expect(screen.getByRole('menu').focused).toBe(true);
    await user.pointer({ target: item('Open browser…') });
    expect(item('Open browser…').focused).toBe(true);
    await user.click(item('Open browser…'));
    expect(browse).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
