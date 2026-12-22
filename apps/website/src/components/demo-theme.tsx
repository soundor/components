import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

type DemoTheme = 'light' | 'dark';

/** Also in the demos app's `page-theme.ts`, which reads it in each frame. */
const KEY = 'soundor-components-demo-theme';

const listeners = new Set<() => void>();
let current: DemoTheme | undefined;

function stored(): DemoTheme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
  } catch {
    // The browser blocks storage.
    return 'dark';
  }
}

const read = () => (current ??= stored());

function subscribe(listener: () => void) {
  // Another tab's choice; this page's own does not come as an event.
  const changed = () => {
    current = stored();
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', changed);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', changed);
  };
}

function choose(theme: DemoTheme) {
  current = theme;
  try {
    // The frames hear of it by their `storage` event, and switch in place.
    localStorage.setItem(KEY, theme);
  } catch {
    // The browser blocks storage: the demos stay as they are.
    current = 'dark';
  }
  for (const listener of listeners) listener();
}

const choices = [
  { theme: 'light', label: 'Light', Icon: Sun },
  { theme: 'dark', label: 'Dark', Icon: Moon },
] as const;

/** Switches every demo between the library's themes. Dark at first. */
export function DemoThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, read, () => 'dark' as const);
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
          onClick={() => choose(name)}
          className="rounded-sm px-1.5 py-1 hover:text-fd-foreground aria-pressed:bg-fd-accent aria-pressed:text-fd-accent-foreground"
        >
          <Icon aria-hidden className="size-3.5" />
        </button>
      ))}
    </span>
  );
}
