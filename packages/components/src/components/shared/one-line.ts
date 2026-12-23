import type { TextProps } from '@soundor/react';

/**
 * For a text of the caller's that has room for one line: longer than that,
 * it ends with "…". Assistive technology still reads it whole.
 */
export const oneLine = {
  numberOfLines: 1,
  ellipsizeMode: 'tail',
} as const satisfies TextProps;

/** In a row: narrower than its content, to keep what is beside it whole. */
export const givesWay = { flexShrink: 1, minWidth: 0 } as const;

/**
 * A text's least width in a row. The engine has no automatic one, as CSS's
 * `min-width: auto`, so a text that shrinks can come to nothing: this keeps
 * `most` pixels, or about the text's own width when it is shorter.
 */
export function leastWidth(text: string, fontSize: number, most: number) {
  return Math.min(most, text.length * fontSize * 0.4);
}

/**
 * A title in a row with a note after it. The title gives way first, down to
 * a width that still tells what it is, and the note only then.
 */
export function titleGivesWay(title: string | undefined, fontSize: number) {
  return {
    flexShrink: 1e6,
    minWidth: leastWidth(title ?? '', fontSize, 64),
  };
}
