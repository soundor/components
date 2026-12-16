import type { ComponentType, ReactNode } from 'react';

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

/**
 * Draws an icon's place for a state: the icon component, if one was given,
 * with other props, or anything else of the icon's size. Spread `props` to
 * size and colour it.
 */
export type IconRenderer<State> = (
  state: State,
  props: IconProps,
  Icon?: IconType,
) => ReactNode;

/**
 * The icon to draw: `render`'s, given the state, the props and `Icon`;
 * else `Icon` drawn with the props.
 */
export function drawIcon<State>(
  Icon: IconType | undefined,
  render: IconRenderer<State> | undefined,
  state: State,
  props: IconProps,
): ReactNode {
  if (render) return render(state, props, Icon);
  return Icon ? <Icon {...props} /> : null;
}
