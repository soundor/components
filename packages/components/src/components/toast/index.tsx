import { Portal, Text, View, useViewSize } from '@soundor/react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { announce, type UiNode } from 'soundor:ui';

import { textStyle, useComponent, type StyleProps } from '../../theme';

export interface ToastProviderProps extends StyleProps<'Toast'> {
  /** The editor: everything that may call `useToast()`. */
  children?: ReactNode;
  /** The edge of the editor the toast shows at, centred along it. */
  side?: 'top' | 'bottom';
  /** Logical pixels between the toast and that edge: room for a footer. */
  offset?: number;
  /** Milliseconds a toast shows for, unless `show()` is given another. */
  duration?: number;
}

export interface ToastOptions {
  /**
   * Milliseconds this toast shows for, instead of the provider's
   * `duration`. `Infinity` keeps it until `hide()` or the next `show()`.
   */
  duration?: number;
}

/** What `useToast()` returns: stable for the provider's lifetime. */
export interface ToastController {
  /**
   * Shows `message`, replacing the toast already shown and restarting the
   * timer, and has assistive technology speak it, politely. An empty
   * message shows nothing.
   */
  show(message: string, options?: ToastOptions): void;
  /**
   * Hides the toast now (animating out with the theme's motion); nothing
   * when none shows.
   */
  hide(): void;
}

interface Shown {
  /** A new one for each show(): its portal entry, timer and announcement. */
  readonly id: number;
  readonly message: string;
  readonly duration: number;
  /** Whether it animates in: nothing showed before it (a replacement swaps). */
  readonly enter: boolean;
  /** Hiding: animating out, then gone. */
  readonly leaving: boolean;
}

const ToastContext = createContext<ToastController | null>(null);

/**
 * Gives its children `useToast()`, and shows its toast: one at a time, over
 * everything open when it was shown, never focused and never in the way of
 * the pointer.
 */
export function ToastProvider({
  children,
  side = 'bottom',
  offset = 16,
  duration = 3000,
  ...styles
}: ToastProviderProps) {
  const [shown, setShown] = useState<Shown | null>(null);
  const next = useRef(0);
  const fallback = useRef(duration);
  useEffect(() => {
    fallback.current = duration;
  }, [duration]);

  // Hides the toast `id` (any, when null): it animates out, or, with no
  // motion in the theme, is removed before it is drawn again.
  const dismiss = useCallback(
    (id: number | null) =>
      setShown((current) => {
        if (!current || current.leaving) return current;
        if (id !== null && current.id !== id) return current;
        return { ...current, leaving: true };
      }),
    [],
  );

  const controller = useMemo<ToastController>(
    () => ({
      show(message, options) {
        if (!message) return;
        setShown((current) => ({
          id: ++next.current,
          message,
          duration: options?.duration ?? fallback.current,
          enter: !current || current.leaving,
          leaving: false,
        }));
      },
      hide() {
        dismiss(null);
      },
    }),
    [dismiss],
  );

  // The timer of the toast shown, cleared when it is hidden, replaced, or
  // the provider unmounts: no state update after any of them. Started when
  // the toast is committed, so it shows for exactly its duration.
  useLayoutEffect(() => {
    if (!shown || shown.leaving || !Number.isFinite(shown.duration))
      return undefined;
    const timer = setTimeout(
      () => dismiss(shown.id),
      Math.max(0, shown.duration),
    );
    return () => clearTimeout(timer);
  }, [shown, dismiss]);

  // Spoken once it is committed, once a show(): a ref, not the effect's
  // deps, so a remounted effect (StrictMode) does not say it twice.
  const announced = useRef(0);
  useEffect(() => {
    if (!shown || announced.current === shown.id) return;
    announced.current = shown.id;
    announce(shown.message, { priority: 'polite' });
  }, [shown]);

  const exited = useCallback(
    (id: number) =>
      setShown((current) => (current?.id === id ? null : current)),
    [],
  );

  return (
    <ToastContext.Provider value={controller}>
      {children}
      {shown && (
        // A new portal entry per show(): above every overlay open by then,
        // a dialog and its backdrop included.
        <Portal key={shown.id}>
          <ToastView
            id={shown.id}
            message={shown.message}
            enter={shown.enter}
            leaving={shown.leaving}
            onExited={exited}
            side={side}
            offset={offset}
            {...styles}
          />
        </Portal>
      )}
    </ToastContext.Provider>
  );
}

/** The margin kept from the editor's sides. */
const margin = 16;

/** How far it slides in from its edge, in logical pixels. */
const travel = 8;

function ToastView({
  id,
  message,
  enter,
  leaving,
  onExited,
  side,
  offset,
  ...styles
}: StyleProps<'Toast'> & {
  id: number;
  message: string;
  enter: boolean;
  leaving: boolean;
  onExited: (id: number) => void;
  side: 'top' | 'bottom';
  offset: number;
}) {
  const { theme, slot } = useComponent('Toast', styles);
  const view = useViewSize();
  const pill = useRef<UiNode | null>(null);
  const motion = theme.motion.durationShort;
  const from = side === 'top' ? -travel : travel;

  // In: faded and slid in from its edge, when nothing showed before it. The
  // runtime skips to the end of an animation when reduced motion is asked
  // for.
  useLayoutEffect(() => {
    const node = pill.current;
    if (!node || !enter || motion <= 0) return;
    node.animate(
      [
        { opacity: 0, transform: [{ translateY: from }] },
        { opacity: 1, transform: [{ translateY: 0 }] },
      ],
      { duration: motion, easing: 'ease-out' },
    );
    // Once, when it mounts: a later change of the theme does not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Out: faded, then removed. Nothing after the provider unmounts.
  useLayoutEffect(() => {
    const node = pill.current;
    if (!leaving) return undefined;
    if (!node || motion <= 0) {
      onExited(id);
      return undefined;
    }
    let live = true;
    node
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: motion,
        easing: 'ease-in',
        fill: 'forwards',
      })
      .finished.then(
        () => {
          if (live) onExited(id);
        },
        () => {},
      );
    return () => {
      live = false;
    };
  }, [leaving, motion, id, onExited]);

  const { safeArea } = view;
  const bounds =
    safeArea.width > 0 && safeArea.height > 0
      ? safeArea
      : { x: 0, y: 0, width: view.width, height: view.height };
  return (
    <View
      accessible={false}
      style={{
        position: 'absolute',
        left: bounds.x,
        top: bounds.y,
        width: bounds.width,
        height: bounds.height,
        paddingHorizontal: margin,
        alignItems: 'center',
        justifyContent: side === 'top' ? 'flex-start' : 'flex-end',
        ...(side === 'top'
          ? { paddingTop: offset }
          : { paddingBottom: offset }),
        pointerEvents: 'none',
      }}
    >
      <View
        ref={pill}
        accessible={false}
        style={slot('root', {
          maxWidth: Math.max(0, bounds.width - 2 * margin),
          paddingVertical: theme.spacing.spaceSm,
          paddingHorizontal: theme.spacing.spaceLg,
          backgroundColor: theme.color.selected,
          borderRadius: theme.radius.radiusFull,
          boxShadow: [
            { offsetY: 1, blur: 2, color: theme.color.shadow },
            { offsetY: 6, blur: 18, color: theme.color.shadow },
          ],
          pointerEvents: 'none',
        })}
      >
        <Text
          accessible={false}
          numberOfLines={2}
          style={slot(
            'label',
            textStyle(theme, 'body', theme.color.selectedForeground),
          )}
        >
          {message}
        </Text>
      </View>
    </View>
  );
}

/**
 * The toast of the nearest `ToastProvider`: `show(message)` after an
 * action, to confirm it finished.
 *
 *   const toast = useToast();
 *   toast.show(`Saved “${name}”`);
 */
export function useToast(): ToastController {
  const controller = useContext(ToastContext);
  if (!controller)
    throw new Error(
      'useToast() needs a ToastProvider around the component that calls it.',
    );
  return controller;
}
