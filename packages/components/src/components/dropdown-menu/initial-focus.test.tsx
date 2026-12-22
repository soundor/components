import { render, screen, userEvent } from '@soundor/testing-library/react';
import type { ReactNode } from 'react';
import type { UiNode } from 'soundor:ui';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Button, DropdownMenu, Menu, Select } from '../../index';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const names = ['Air', 'Body', 'Clarity', 'Glue', 'Punch'];

function Presets({
  checked = [],
  disabled = [],
  initialFocus = 'checked',
  children,
}: {
  checked?: string[];
  disabled?: string[];
  initialFocus?: 'first' | 'checked' | undefined;
  children?: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger>
        <Button>Preset</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content initialFocus={initialFocus}>
        {names.map((name) => (
          <Menu.Item
            key={name}
            checked={checked.includes(name)}
            disabled={disabled.includes(name)}
          >
            {name}
          </Menu.Item>
        ))}
        {children}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

const item = (name: string) => screen.getByRole('menuitem', { name });
const trigger = () => screen.getByRole('button');

/** Every scrollIntoView from here on: the row, and where it was put. */
function spyOnScroll() {
  const calls: string[] = [];
  const proto = Object.getPrototypeOf(trigger()) as UiNode;
  vi.spyOn(proto, 'scrollIntoView').mockImplementation(function (
    this: UiNode,
    arg,
  ) {
    const block = typeof arg === 'object' ? arg.block : arg;
    calls.push(`${this.accessibility.label} ${block}`);
  });
  return calls;
}

async function openBy(how: 'keyboard' | 'pointer') {
  const user = userEvent.setup();
  if (how === 'pointer') await user.click(trigger());
  else {
    await user.tab();
    await user.keyboard('{Enter}');
  }
  return user;
}

describe('initialFocus="checked"', () => {
  test('from the keyboard, the checked item has focus, in the middle of the list', async () => {
    await render(<Presets checked={['Glue']} />);
    const scrolled = spyOnScroll();
    const user = await openBy('keyboard');
    expect(item('Glue').focused).toBe(true);
    expect(scrolled).toEqual(['Glue center']);
    await user.keyboard('{ArrowDown}');
    expect(item('Punch').focused).toBe(true);
  });

  test('opened in code, the checked item has focus', async () => {
    await render(
      <DropdownMenu defaultOpen>
        <DropdownMenu.Trigger>
          <Button>Preset</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content initialFocus="checked">
          <Menu.Item>Air</Menu.Item>
          <Menu.Item checked>Body</Menu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>,
    );
    expect(item('Body').focused).toBe(true);
  });

  test.each(['{ArrowDown}', '{ArrowUp}'])(
    'from the pointer, it is only scrolled to, and %s highlights it',
    async (key) => {
      await render(<Presets checked={['Glue']} />);
      const scrolled = spyOnScroll();
      const user = await openBy('pointer');
      expect(screen.getByRole('menu').focused).toBe(true);
      expect(scrolled).toEqual(['Glue center']);
      await user.keyboard(key);
      expect(item('Glue').focused).toBe(true);
      // And from there on, as ever.
      await user.keyboard('{ArrowDown}');
      expect(item('Punch').focused).toBe(true);
    },
  );

  test('several checked: the first', async () => {
    await render(<Presets checked={['Clarity', 'Glue']} />);
    await openBy('keyboard');
    expect(item('Clarity').focused).toBe(true);
  });

  test('a disabled checked item is passed over for the next checked one', async () => {
    await render(<Presets checked={['Body', 'Glue']} disabled={['Body']} />);
    const user = await openBy('pointer');
    await user.keyboard('{ArrowDown}');
    expect(item('Glue').focused).toBe(true);
  });

  test.each([
    ['none checked', { checked: [] }],
    ['only a disabled one', { checked: ['Glue'], disabled: ['Glue'] }],
  ])('%s: opens at the first item', async (_, props) => {
    await render(
      <Presets {...props}>
        <Menu.Footer>
          <Menu.Item>Open browser…</Menu.Item>
        </Menu.Footer>
      </Presets>,
    );
    const user = await openBy('keyboard');
    expect(item('Air').focused).toBe(true);
    await user.keyboard('{Escape}');
    await user.click(trigger());
    expect(screen.getByRole('menu').focused).toBe(true);
    await user.keyboard('{ArrowDown}');
    expect(item('Air').focused).toBe(true);
  });

  test('is scrolled to again as the list gets its height, focused or not, until the user scrolls', async () => {
    const observers = new Map<unknown, () => void>();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly callback: () => void) {}
        observe(node: unknown) {
          observers.set(node, this.callback);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    await render(<Presets checked={['Glue']} />);
    const scrolled = spyOnScroll();
    const user = await openBy('pointer');
    let list = item('Glue').parent!;
    while (list.style.overflowY !== 'scroll') list = list.parent!;
    let height = 0;
    Object.defineProperty(list, 'clientHeight', { get: () => height });
    Object.defineProperty(list, 'scrollHeight', { get: () => 0 });
    // The MenuList's observer: the scrollbar's own was told of the list too.
    const resize = (next: number) => {
      height = next;
      observers.get(list)!();
    };
    scrolled.length = 0;
    resize(200);
    expect(scrolled).toEqual(['Glue center']);
    resize(200);
    expect(scrolled).toHaveLength(1);
    await user.wheel(list, { deltaY: 40 });
    resize(120);
    expect(scrolled).toHaveLength(1);
  });
});

describe('the default is unchanged', () => {
  test.each([undefined, 'first'] as const)(
    'initialFocus=%s opens at the first item from the keyboard, and the menu from the pointer',
    async (initialFocus) => {
      await render(
        <DropdownMenu>
          <DropdownMenu.Trigger>
            <Button>Preset</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content {...(initialFocus && { initialFocus })}>
            <Menu.Item>Air</Menu.Item>
            <Menu.Item checked>Body</Menu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>,
      );
      const scrolled = spyOnScroll();
      const user = await openBy('keyboard');
      expect(item('Air').focused).toBe(true);
      await user.keyboard('{Escape}');
      scrolled.length = 0;
      await user.click(trigger());
      expect(screen.getByRole('menu').focused).toBe(true);
      expect(scrolled).toEqual([]);
      await user.keyboard('{ArrowDown}');
      expect(item('Air').focused).toBe(true);
    },
  );

  test('a Select still brings its chosen option into view, and no further', async () => {
    await render(
      <Select
        label="Filter"
        defaultValue="b"
        options={[
          { value: 'a', label: 'Low Pass' },
          { value: 'b', label: 'High Pass' },
        ]}
      />,
    );
    const user = userEvent.setup();
    const field = screen.getByRole('combobox');
    const proto = Object.getPrototypeOf(field) as UiNode;
    const scroll = vi.spyOn(proto, 'scrollIntoView');
    await user.click(field);
    expect(item('High Pass').focused).toBe(true);
    expect(scroll.mock.calls).toEqual([[{ block: 'nearest' }]]);
  });
});
