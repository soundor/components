import { useTheme } from 'fumadocs-ui/provider/base';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';

type DemoTheme = 'light' | 'dark';

/**
 * The reader's choice for the demos alone; none, and they follow the site.
 * Also in the demos app's `page-theme.ts`, which reads it in each frame.
 */
const KEY = 'soundor-components-demo-theme';

const listeners = new Set<() => void>();

function stored(): DemoTheme | undefined {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : undefined;
  } catch {
    // The browser blocks storage: the demos follow the system.
    return undefined;
  }
}

function subscribe(listener: () => void) {
  // Another tab's choice; this page's own does not come as an event.
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

const never = () => () => {};

/** The frames hear of it by their `storage` event, and switch in place. */
function keep(theme: DemoTheme | undefined) {
  try {
    if (theme) localStorage.setItem(KEY, theme);
    else localStorage.removeItem(KEY);
  } catch {
    // The browser blocks storage: the demos stay as they are.
  }
  for (const listener of listeners) listener();
}

/**
 * Brings the demos back to the site's theme when that changes. In the root,
 * as it can change on a page without a demo.
 */
export function DemoThemeSync() {
  const { resolvedTheme } = useTheme();
  const before = useRef(resolvedTheme);
  useEffect(() => {
    if (before.current && before.current !== resolvedTheme) keep(undefined);
    before.current = resolvedTheme;
  }, [resolvedTheme]);
  return null;
}

const choices = [
  { theme: 'light', label: 'Light', Icon: Sun },
  { theme: 'dark', label: 'Dark', Icon: Moon },
] as const;

/**
 * Switches every demo between the library's themes. They follow the site's
 * until one is chosen here, and again once the site's changes.
 */
export function DemoThemeSwitch() {
  const { resolvedTheme: site } = useTheme();
  const own = useSyncExternalStore(subscribe, stored, () => undefined);
  // The server does not know the site's theme: neither is pressed until then.
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const theme = hydrated ? (own ?? site) : undefined;
  return (
    <span
      role="group"
      aria-label="Theme of the demos"
      className="inline-flex gap-0.5 rounded-md border p-0.5"
    >
      {choices.map(({ theme: name, label, Icon }) => (
        <button
          key={name}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={theme === name}
          onClick={() => keep(name === site ? undefined : name)}
          className="rounded-sm px-1.5 py-1 hover:text-fd-foreground aria-pressed:bg-fd-accent aria-pressed:text-fd-accent-foreground"
        >
          <Icon aria-hidden className="size-3.5" />
        </button>
      ))}
    </span>
  );
}
