// The theme the page asks the demos for. The documentation, which embeds them
// from its own origin, keeps its reader's choice in localStorage: a change
// there reaches every open demo as a `storage` event, with no reload.
// `?theme=` fixes one instead. The VST3 has no page, and gets the default.
import type { ThemeName } from '@soundor/components/theme';
import { useEffect, useState } from 'react';

/** Also in the website's `demo-theme.ts`. */
const key = 'soundor-components-demo-theme';

interface StorageChange {
  readonly key: string | null;
}
interface Page {
  readonly location?: { readonly search: string };
  readonly localStorage?: { getItem(key: string): string | null };
  addEventListener?(
    type: 'storage',
    listener: (event: StorageChange) => void,
  ): void;
  removeEventListener?(
    type: 'storage',
    listener: (event: StorageChange) => void,
  ): void;
}
const page = globalThis as unknown as Page;

export const query = new URLSearchParams(page.location?.search ?? '');

const named = (value: string | null): ThemeName | undefined =>
  value === 'light' || value === 'dark' ? value : undefined;

const fixed = named(query.get('theme'));

function chosen(): ThemeName {
  if (fixed) return fixed;
  try {
    return named(page.localStorage?.getItem(key) ?? null) ?? 'dark';
  } catch {
    // The browser blocks storage.
    return 'dark';
  }
}

export function usePageTheme(): ThemeName {
  const [theme, setTheme] = useState(chosen);
  useEffect(() => {
    const changed = (event: StorageChange) => {
      if (event.key === key || event.key === null) setTheme(chosen());
    };
    page.addEventListener?.('storage', changed);
    return () => page.removeEventListener?.('storage', changed);
  }, []);
  return theme;
}
