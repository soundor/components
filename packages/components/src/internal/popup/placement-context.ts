import type { createPortalHost, Style } from '@soundor/react';
import { createContext } from 'react';

import type { Placement } from './placement';

export const PopupPlacementContext = createContext<{
  placement: Placement | null;
  surfaceStyle: Style;
  arrowHost: ReturnType<typeof createPortalHost>;
  registerArrow: (height: number) => () => void;
  /**
   * Content still to render (in a portal's host, which takes another commit):
   * the popup is not measured, placed or shown until the function returned
   * is called.
   */
  hold: () => () => void;
} | null>(null);
