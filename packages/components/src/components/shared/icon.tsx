import { isValidElement, type ComponentType, type ReactNode } from 'react';

/** What a component gives an icon it draws: its size and colour. */
export interface IconProps {
  /** Width and height in logical pixels. */
  size: number;
  /** The colour to paint it with. */
  color: string;
}

/**
 * An icon component, such as one from `@soundor/icons` or your own, drawn
 * with `IconProps`. Props of its own, such as `strokeWidth`, pass through.
 */
export type IconType = ComponentType<IconProps & { [prop: string]: unknown }>;

/** Draws an icon for a state; spread `props` to size and colour it. */
export type IconRenderer<State> = (
  state: State,
  props: IconProps,
  Icon?: IconType,
) => ReactNode;

const forwardRef = Symbol.for('react.forward_ref');
const memo = Symbol.for('react.memo');

/** Whether an `icon` is a component to draw, rather than a node. */
export function isIconType(icon: unknown): icon is IconType {
  if (typeof icon === 'function') return true;
  if (typeof icon !== 'object' || icon === null || isValidElement(icon))
    return false;
  const type = (icon as { $$typeof?: unknown }).$$typeof;
  return type === forwardRef || type === memo;
}

/**
 * Throws, naming `owner`, when `renderIcon` is given with an `icon` it
 * cannot redraw: a node rather than a component.
 */
export function checkIcon(
  owner: string,
  icon: ReactNode | IconType,
  renderIcon: unknown,
) {
  if (renderIcon !== undefined && icon != null && !isIconType(icon))
    throw new Error(
      `${owner}: \`renderIcon\` takes an icon component as \`icon\`, not a node.`,
    );
}

/**
 * The icon to draw: `renderIcon`'s, given the state, the props and `icon`
 * when it is a component; else `icon` drawn with the props, or as given
 * when it is a node.
 */
export function drawIcon<State>(
  icon: ReactNode | IconType,
  renderIcon: IconRenderer<State> | undefined,
  state: State,
  props: IconProps,
): ReactNode {
  if (isIconType(icon)) {
    const Icon = icon;
    return renderIcon ? renderIcon(state, props, Icon) : <Icon {...props} />;
  }
  return renderIcon ? renderIcon(state, props) : icon;
}
