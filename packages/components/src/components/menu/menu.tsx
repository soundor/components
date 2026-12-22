import type { ReactNode } from 'react';

import type { IconRenderer, IconType } from '../shared/icon';
import {
  MenuDivider,
  MenuFooter,
  MenuHeading,
  MenuRow,
  type MenuRowState,
} from './menu-list';
import { Sub, SubContent, SubTrigger } from './submenu';

export interface MenuItemProps {
  /** Its label: what it says, what a screen reader reads, what typing finds. */
  children: string;
  /**
   * Chosen: by a click, Enter or Space. The menu has closed, and given focus
   * back, by the time it runs, so it may open another overlay, or unmount
   * the menu's owner.
   */
  onPress?: () => void;
  /** Shown, dimmed, and skipped by the keyboard. */
  disabled?: boolean;
  /**
   * Before the label: an icon component, such as one from `@soundor/icons`,
   * drawn at the menu's icon size in the label's colour, which follows the
   * row as it is highlighted or chosen.
   */
  icon?: IconType;
  /**
   * Draws the icon's place for the row's state, in place of drawing `icon`:
   * given the state, the props to spread (the icon's size and the label's
   * colour), and `icon`. It may draw any other glyph of the icon's size.
   */
  renderIcon?: IconRenderer<MenuItemState>;
  /** Read after the label, for what it is not clear from it. */
  hint?: string;
  /**
   * A tick before the label, for an option that is on. Every item of a menu
   * with one leaves room for the tick.
   */
  checked?: boolean;
  /**
   * How `checked` shows: `'tick'` (the default) puts a tick before the
   * label; `'highlight'` fills the row with the selection accent and leaves
   * the tick out, as a Select shows its chosen option. Give it to every item
   * of a group of choices. Either way the row reports `checked` to assistive
   * technology.
   */
  checkedStyle?: 'tick' | 'highlight';
}

/** A menu row's state: what its `renderIcon` and the row slots' style functions are given. */
export type MenuItemState = MenuRowState;

function Item({
  children,
  onPress,
  disabled,
  icon,
  renderIcon,
  hint,
  checked,
  checkedStyle = 'tick',
}: MenuItemProps) {
  const highlight = checkedStyle === 'highlight';
  return (
    <MenuRow
      label={children}
      select={onPress}
      disabled={disabled}
      icon={icon}
      renderIcon={renderIcon}
      hint={hint}
      checked={checked}
      highlightChecked={highlight}
      hideCheckmark={highlight}
    />
  );
}

/** A line between groups of items. */
function Divider() {
  return <MenuDivider />;
}

export interface MenuLabelProps {
  /** The heading's text. */
  children: string;
}

/** A heading over a group of items: read by a screen reader, never chosen. */
function Label({ children }: MenuLabelProps) {
  return <MenuHeading>{children}</MenuHeading>;
}

export interface MenuFooterProps {
  /**
   * What a menu takes, usually one or two `Menu.Item`s, and components of
   * yours that render them.
   */
  children?: ReactNode;
}

/**
 * Items that stay in view below the list while it scrolls, under a divider:
 * at the bottom wherever it is written, and last for the keyboard. A menu
 * takes one.
 *
 *   <DropdownMenu.Content>
 *     {presets.map((preset) => (
 *       <Menu.Item key={preset.id}>{preset.name}</Menu.Item>
 *     ))}
 *     <Menu.Footer>
 *       <Menu.Item onPress={openBrowser}>Open preset browser…</Menu.Item>
 *     </Menu.Footer>
 *   </DropdownMenu.Content>
 */
function Footer({ children }: MenuFooterProps) {
  return <MenuFooter>{children}</MenuFooter>;
}

/**
 * What goes in a menu: the same in a `DropdownMenu.Content` and a
 * `ContextMenu.Content`, and in any component of yours rendered there.
 *
 *   function ParameterActions({ parameter }) {
 *     return (
 *       <>
 *         <Menu.Item onPress={() => reset(parameter)}>Reset</Menu.Item>
 *         <Menu.Item onPress={() => copy(parameter)}>Copy value</Menu.Item>
 *       </>
 *     );
 *   }
 *
 * A `Menu.Sub` is a row that opens another menu beside it: a
 * `Menu.SubTrigger` and the `Menu.SubContent` it opens, which takes the
 * same parts, other `Menu.Sub`s included.
 *
 * `Menu` is only their namespace: a menu is a `DropdownMenu` or a
 * `ContextMenu`. Used outside one, they throw.
 */
export const Menu = {
  Item,
  Divider,
  Label,
  Footer,
  Sub,
  SubTrigger,
  SubContent,
} as const;
