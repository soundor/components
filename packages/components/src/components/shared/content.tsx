import { Text } from '@soundor/react';
import { type ReactNode } from 'react';

import { givesWay, oneLine } from './one-line';

/** A control's label: text on one line, or the caller's own elements. */
export function Content({
  children,
  style,
}: {
  children: ReactNode;
  style: Parameters<typeof Text>[0]['style'];
}) {
  return typeof children === 'string' || typeof children === 'number' ? (
    <Text accessible={false} {...oneLine} style={[givesWay, style]}>
      {children}
    </Text>
  ) : (
    <>{children}</>
  );
}
