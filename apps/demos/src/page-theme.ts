// The theme the page asks the demos for. `?theme=light` and `?theme=dark` fix
// it. The documentation embeds the demos from its own origin with
// `?theme=site`: they follow the site's theme, or the reader's choice for the
// demos alone, both of which it keeps in localStorage. A change there reaches
// every open demo as a `storage` event, with no reload. With none of these,
// as in the VST3, which has no page, a demo is in the library's default, dark.
import type { ThemeName } from '@soundor/components/theme';
import { useEffect, useState } from 'react';

/** The reader's choice for the demos; also in the website's `demo-theme.tsx`. */
const demoKey = 'soundor-components-demo-theme';
/** The site's theme, as next-themes keeps it: a name, or `system` or nothing. */
const siteKey = 'theme';

interface MediaQuery {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: () => void): void;
  removeEventListener(type: 'change', listener: () => void): void;
}
interface Page {
  readonly location?: { readonly search: string };
  readonly localStorage?: { getItem(key: string): string | null };
  matchMedia?(query: string): MediaQuery;
  addEventListener?(type: 'storage', listener: () => void): void;
  removeEventListener?(type: 'storage', listener: () => void): void;
}
const page = globalThis as unknown as Page;

export const query = new URLSearchParams(page.location?.search ?? '');
const asked = query.get('theme');

const named = (value: string | null | undefined): ThemeName | undefined =>
  value === 'light' || value === 'dark' ? value : undefined;

function stored(key: string) {
  try {
    return named(page.localStorage?.getItem(key));
  } catch {
    // The browser blocks storage.
    return undefined;
  }
}

const system = () =>
  asked === 'site'
    ? page.matchMedia?.('(prefers-color-scheme: dark)')
    : undefined;

function current(): ThemeName {
  if (asked !== 'site') return named(asked) ?? 'dark';
  return (
    stored(demoKey) ??
    stored(siteKey) ??
    (system()?.matches === false ? 'light' : 'dark')
  );
}

export function usePageTheme(): ThemeName {
  const [theme, setTheme] = useState(current);
  useEffect(() => {
    if (asked !== 'site') return undefined;
    const changed = () => setTheme(current());
    const media = system();
    page.addEventListener?.('storage', changed);
    media?.addEventListener('change', changed);
    return () => {
      page.removeEventListener?.('storage', changed);
      media?.removeEventListener('change', changed);
    };
  }, []);
  return theme;
}
