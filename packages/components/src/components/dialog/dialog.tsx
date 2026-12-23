import {
  Modal,
  Portal,
  Text,
  View,
  createPortalHost,
  flushSync,
  useViewSize,
  type PortalHost,
  type Style,
  type StyleProp,
} from '@soundor/react';
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { UiNode } from 'soundor:ui';

import { useBackdrop } from '../../internal/dialog/backdrop';
import { firstTabStop } from '../../internal/focus';
import { useMergedRef } from '../../internal/host';
import {
  useOpenState,
  type OpenStateProps,
} from '../../internal/popup/open-state';
import { textStyle, useComponent, type StyleProps } from '../../theme';
import { Button, type ButtonProps, type ButtonState } from '../button';
import type { DropdownMenuTriggerTarget } from '../dropdown-menu';
import { CloseIcon } from '../shared/icons';

export type DialogSize = 'sm' | 'md' | 'lg';

export interface DialogProps extends OpenStateProps {
  /** A `Dialog.Trigger`, if any, and a `Dialog.Content`, at any depth. */
  children?: ReactNode;
}

export interface DialogTriggerProps {
  /** One Button, Pressable or compatible control: its press opens the dialog. */
  children: ReactElement<DropdownMenuTriggerTarget>;
}

export interface DialogContentProps extends StyleProps<'Dialog'> {
  /**
   * A `Dialog.Title`, and optionally a `Dialog.Description`, a
   * `Dialog.Close` and a `Dialog.Actions`, at any depth; everything else is
   * the body, laid out as `body` says.
   */
  children?: ReactNode;
  /**
   * The preset width: `sm` 352 (a question), `md` 390 (a form) or `lg`
   * 920 × 592 (a browser, a long list). Only `lg` has a height: the others
   * are as tall as their content. Both are held to the editor, less
   * `spacing.spaceXxl` on every side.
   */
  size?: DialogSize;
  /** A width in place of the preset's, held to the editor as it is. */
  width?: number;
  /** A height in place of the content's, or `lg`'s, held to the editor as it is. */
  height?: number;
  /**
   * A press on the backdrop, primary or secondary, asks to close. True by
   * default; Escape asks either way.
   */
  dismissOnOutside?: boolean;
  /**
   * How the body is laid out. `scroll` pads the content and scrolls it when
   * it is too tall. `fill` gives the content the whole area, edge to edge,
   * with no padding and no scrolling: for a layout with its own panes.
   * `scroll` by default.
   */
  body?: 'scroll' | 'fill';
  /**
   * What is focused as the dialog opens: a control, or any object whose
   * `focus()` focuses one of its parts and says whether it did. By default,
   * and when it can't take focus, the first control in the body, then the
   * first of the actions; never `Dialog.Close`.
   */
  initialFocus?: RefObject<UiNode | { focus(): boolean } | null>;
  debugId?: string;
}

export interface AlertDialogContentProps extends Omit<
  DialogContentProps,
  'body' | 'dismissOnOutside' | 'size'
> {
  /** `sm` (352) by default. */
  size?: DialogSize;
}

export interface DialogTitleProps {
  /**
   * The title, as text: it is what assistive technology calls the dialog,
   * and it wraps to two lines at most, then is cut short.
   */
  children: string | number | readonly (string | number)[];
}

export interface DialogDescriptionProps {
  /** What the dialog is for, or what its action does, under the title. */
  children: ReactNode;
}

export interface DialogCloseProps {
  /** What assistive technology calls the button: "Close" by default. */
  accessibilityLabel?: string;
}

export interface DialogActionsProps {
  /** The buttons, end-aligned in order: the primary action last. */
  children?: ReactNode;
}

export type DialogCancelProps = Omit<ButtonProps, 'children'> & {
  /** The label: "Cancel" by default. */
  children?: ReactNode;
};

export type AlertDialogActionProps = ButtonProps;

/** The preset sizes, in logical pixels. */
const sizes: Record<DialogSize, { width: number; height?: number }> = {
  sm: { width: 352 },
  md: { width: 390 },
  lg: { width: 920, height: 592 },
};

type Kind = 'dialog' | 'alert';

interface RootContext {
  open: boolean;
  setOpen: (open: boolean) => void;
  kind: Kind;
}

interface ContentContext {
  kind: Kind;
  text: PortalHost;
  close: PortalHost;
  actions: PortalHost;
  /** Closes, and gives focus back, before what the caller does next. */
  dismiss: () => void;
  registerTitle: (text: string) => () => void;
  cancelRef: RefObject<CancelEntry | null>;
  titleStyle: StyleProp;
  descriptionStyle: StyleProp;
  closeStyle: (state: ButtonState) => Style;
}

interface CancelEntry {
  readonly node: UiNode | null;
  onPress?: () => void;
}

const Root = createContext<RootContext | null>(null);
const Inside = createContext<ContentContext | null>(null);

const names = { dialog: 'Dialog', alert: 'AlertDialog' } as const;
/** "a Dialog", "an AlertDialog": for messages. */
const article = { dialog: 'a Dialog', alert: 'an AlertDialog' } as const;
const Article = { dialog: 'A Dialog', alert: 'An AlertDialog' } as const;

function useRoot(kind: Kind, part: string) {
  const root = useContext(Root);
  if (!root || root.kind !== kind)
    throw new Error(`${names[kind]}.${part} belongs inside ${article[kind]}.`);
  return root;
}

function useInside(kind: Kind, part: string) {
  const inside = useContext(Inside);
  if (!inside || inside.kind !== kind)
    throw new Error(
      `${names[kind]}.${part} belongs inside ${article[kind]}.Content.`,
    );
  return inside;
}

/** Dialogs open now, for the backdrop of one opened over another. */
let openDialogs = 0;

function DialogRoot({
  kind,
  children,
  ...state
}: DialogProps & { kind: Kind }) {
  const { open, setOpen } = useOpenState(state);
  const value = useMemo(() => ({ open, setOpen, kind }), [open, setOpen, kind]);
  return <Root.Provider value={value}>{children}</Root.Provider>;
}

function Trigger({ kind, children }: DialogTriggerProps & { kind: Kind }) {
  const root = useRoot(kind, 'Trigger');
  const child = Children.only(children);
  if (!isValidElement<DropdownMenuTriggerTarget>(child))
    throw new Error(`${names[kind]}.Trigger takes one element.`);
  return cloneElement(child, {
    onPress: (event) => {
      child.props.onPress?.(event);
      root.setOpen(true);
    },
  });
}

const fill = {
  position: 'absolute',
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
} as const;

/**
 * The surface over a Modal: what both Dialog.Content and
 * AlertDialog.Content draw, with the rules of their kind.
 */
function DialogSurface({
  kind,
  children,
  size,
  width,
  height,
  dismissOnOutside,
  body: bodyLayout = 'scroll',
  initialFocus,
  debugId,
  ...styles
}: DialogContentProps & { kind: Kind; size: DialogSize }) {
  const root = useRoot(kind, 'Content');
  const { theme, slot, styleOf } = useComponent('Dialog', styles);
  const view = useViewSize();
  const [hosts] = useState(() => ({
    text: createPortalHost(),
    close: createPortalHost(),
    actions: createPortalHost(),
  }));
  const [title, setTitle] = useState<string | undefined>(undefined);
  const titles = useRef(0);
  // Hidden until its parts have rendered into the header and the actions,
  // so that the Modal's own first focus finds no Tab stop, and the dialog's
  // focus goes, once, to where it should.
  const [ready, setReady] = useState(false);
  const [stacked] = useState(() => openDialogs > 0);
  const [scrolls, setScrolls] = useState(false);
  const layer = useRef<UiNode | null>(null);
  const scroller = useRef<UiNode | null>(null);
  const body = useRef<UiNode | null>(null);
  const cancelRef = useRef<CancelEntry | null>(null);

  useLayoutEffect(() => {
    openDialogs += 1;
    return () => {
      openDialogs -= 1;
    };
  }, []);

  const { setOpen } = root;
  const dismiss = useCallback(() => {
    flushSync(() => setOpen(false));
  }, [setOpen]);
  const outside = kind === 'dialog' && dismissOnOutside !== false;
  const fills = kind === 'dialog' && bodyLayout === 'fill';
  const backdrop = useBackdrop(
    layer,
    outside ? () => setOpen(false) : undefined,
  );
  // Escape, assistive technology's escape and, for a Dialog, a press on the
  // backdrop. An AlertDialog's Escape is its Cancel.
  const requestClose = () => {
    if (backdrop.ignore()) return;
    if (kind === 'alert') {
      // Read before closing: closing unmounts the Cancel.
      const onCancel = cancelRef.current?.onPress;
      dismiss();
      onCancel?.();
    } else setOpen(false);
  };

  const registerTitle = useCallback(
    (text: string) => {
      titles.current += 1;
      if (titles.current > 1)
        throw new Error(
          `${Article[kind]}.Content has one ${names[kind]}.Title.`,
        );
      setTitle(text);
      return () => {
        titles.current -= 1;
      };
    },
    [kind],
  );

  useLayoutEffect(() => {
    if (!ready) return;
    if (titles.current === 0)
      throw new Error(
        `${Article[kind]}.Content needs ${article[kind]}.Title: it names the dialog.`,
      );
    const focusable = (node: UiNode | null | undefined) =>
      node?.isConnected && node.focusable ? node : null;
    // The actions' host follows the body's scroll view.
    const actions = scroller.current?.nextSibling;
    const wantedFocus = initialFocus?.current;
    // An object that focuses one of its parts itself, and says if it did.
    if (wantedFocus && !(wantedFocus instanceof UiNode) && wantedFocus.focus())
      return;
    const own = wantedFocus instanceof UiNode ? focusable(wantedFocus) : null;
    const target =
      own ??
      (kind === 'alert'
        ? (focusable(cancelRef.current?.node) ??
          (actions && firstTabStop(actions)) ??
          (body.current && firstTabStop(body.current)))
        : ((body.current && firstTabStop(body.current)) ??
          (actions && firstTabStop(actions))));
    target?.focus();
    // Once, as it opens: later changes of initialFocus move nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Hairlines above and below the body while it scrolls; one that fills
  // always has them. Layout rounds to screen pixels, which can leave a dialog
  // as tall as its content a fraction of a pixel short of it: that is not
  // scrolling. The body's own padding is more than rounding takes, and all
  // that an overflow within it hides.
  const slack = theme.spacing.spaceXs;
  useLayoutEffect(() => {
    if (fills) return undefined;
    const measure = () => {
      const node = scroller.current;
      if (!node?.isConnected) return;
      try {
        setScrolls(node.scrollHeight > node.clientHeight + slack);
      } catch {
        // The simulated runtime does not supply layout.
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    if (scroller.current) observer.observe(scroller.current);
    if (body.current) observer.observe(body.current);
    return () => observer.disconnect();
  }, [ready, fills, slack]);

  const context: ContentContext = {
    kind,
    ...hosts,
    dismiss,
    registerTitle,
    cancelRef,
    titleStyle: slot('title', textStyle(theme, 'title', theme.color.text)),
    descriptionStyle: slot(
      'description',
      textStyle(theme, 'body', theme.color.textSecondary),
    ),
    closeStyle: (state) => styleOf('close', state),
  };

  // The room in the editor: its safe area, less the margin on every side.
  const { safeArea } = view;
  const bounds =
    safeArea.width > 0 && safeArea.height > 0
      ? safeArea
      : { x: 0, y: 0, width: view.width, height: view.height };
  const margin = theme.spacing.spaceXxl;
  const room =
    bounds.width > 0 && bounds.height > 0
      ? {
          width: Math.max(0, bounds.width - 2 * margin),
          height: Math.max(0, bounds.height - 2 * margin),
        }
      : undefined;
  const wanted = {
    width: width ?? sizes[size].width,
    height: height ?? sizes[size].height,
  };
  const clamped = {
    width: room ? Math.min(wanted.width, room.width) : wanted.width,
    height:
      wanted.height === undefined
        ? undefined
        : room
          ? Math.min(wanted.height, room.height)
          : wanted.height,
  };
  const s = theme.spacing;
  const hairline = theme.size.borderHairline;
  const lined = fills || scrolls;

  return (
    <Modal
      onRequestClose={requestClose}
      dismissOnBackdropPress={outside}
      accessibilityLabel={title}
      backdropStyle={slot('backdrop', {
        backgroundColor: stacked
          ? theme.color.backdropStacked
          : theme.color.backdrop,
      })}
    >
      <View
        ref={layer}
        accessible={false}
        style={[
          room
            ? {
                position: 'absolute',
                left: bounds.x,
                top: bounds.y,
                width: bounds.width,
                height: bounds.height,
              }
            : fill,
          {
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'box-none',
          },
        ]}
      >
        <Inside.Provider value={context}>
          <View
            debugId={debugId}
            accessible={false}
            style={slot('root', {
              display: ready ? 'flex' : 'none',
              flexDirection: 'column',
              width: clamped.width,
              ...(clamped.height !== undefined && { height: clamped.height }),
              ...(room && { maxHeight: room.height }),
              paddingTop: s.spaceXl,
              paddingBottom: s.spaceLg + s.spaceXxs,
              backgroundColor: theme.color.surfaceElevated,
              borderWidth: hairline,
              borderColor: theme.color.border,
              borderRadius: theme.radius.radiusXl,
              overflow: 'hidden',
              boxShadow: [
                { offsetY: 24, blur: 64, color: theme.color.shadowStrong },
              ],
            })}
          >
            <View
              accessible={false}
              style={slot('header', {
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: s.spaceLg,
                paddingHorizontal: s.spaceXl,
                flexShrink: 0,
              })}
            >
              <Portal.Host
                host={hosts.text}
                style={{ flex: 1, minWidth: 0, gap: s.spaceSm }}
              />
              {/* A 24 px button beside a 16 px line: centred on the title's
                  first line, its cross in from the corner as the text is. */}
              <Portal.Host
                host={hosts.close}
                style={{ marginTop: -s.spaceXs, marginRight: -s.spaceXs }}
              />
            </View>
            <View
              ref={scroller}
              accessible={false}
              // The runtime would show them for the rounding too.
              scrollIndicators={scrolls}
              style={{
                flexShrink: 1,
                flexGrow: clamped.height === undefined ? 0 : 1,
                minHeight: 0,
                ...(fills ? { overflow: 'hidden' } : { overflowY: 'scroll' }),
                // Not scrolling: the gaps (spaceSm under the header, spaceMd
                // over the actions) less the room kept inside for focus
                // rings and the hairlines, which take their place whether
                // drawn or not. Scrolling: the hairlines show, and are kept
                // spaceLg from the header and the actions. Only a dialog
                // as tall as it can be scrolls, where these take room from
                // the body, which then still scrolls: the two cannot flip
                // back and forth. A body that fills is spaced as one that
                // scrolls.
                marginTop: lined ? s.spaceLg : s.spaceSm - s.spaceXs - hairline,
                marginBottom: lined
                  ? s.spaceLg
                  : s.spaceMd - s.spaceXs - hairline,
                borderTopWidth: hairline,
                borderBottomWidth: hairline,
                borderColor: lined ? theme.color.divider : 'transparent',
              }}
            >
              <View
                ref={body}
                accessible={false}
                style={slot(
                  'body',
                  fills
                    ? // The area's height, so that content with `flex: 1`
                      // has a real one; from the content's own, not from
                      // zero, for a dialog as tall as its content.
                      { flexGrow: 1, flexShrink: 1, minHeight: 0 }
                    : {
                        paddingHorizontal: s.spaceXl,
                        paddingVertical: s.spaceXs,
                        gap: s.spaceSm,
                      },
                )}
              >
                {children}
              </View>
            </View>
            <Portal.Host
              host={hosts.actions}
              style={slot('actions', {
                flexDirection: 'row',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: s.spaceMd,
                paddingHorizontal: s.spaceXl,
                flexShrink: 0,
              })}
            />
            <Portal host={hosts.actions}>
              <Ready onReady={setReady} />
            </Portal>
          </View>
        </Inside.Provider>
      </View>
    </Modal>
  );
}

/** Says, once, that the portals into the dialog's hosts have rendered. */
function Ready({ onReady }: { onReady: (ready: true) => void }) {
  useLayoutEffect(() => onReady(true), [onReady]);
  return null;
}

function titleText(children: DialogTitleProps['children'], name: string) {
  const parts: readonly unknown[] = Array.isArray(children)
    ? children
    : [children];
  if (
    !parts.every((part) => typeof part === 'string' || typeof part === 'number')
  )
    throw new Error(
      `${name}.Title takes text only: its text is what assistive technology calls the dialog.`,
    );
  return parts.join('');
}

function Title({ kind, children }: DialogTitleProps & { kind: Kind }) {
  const inside = useInside(kind, 'Title');
  const text = titleText(children, names[kind]);
  const { registerTitle } = inside;
  useLayoutEffect(() => registerTitle(text), [registerTitle, text]);
  return (
    <Portal host={inside.text}>
      <Text
        accessibilityRole="header"
        numberOfLines={2}
        ellipsizeMode="tail"
        style={inside.titleStyle}
      >
        {text}
      </Text>
    </Portal>
  );
}

function Description({
  kind,
  children,
}: DialogDescriptionProps & { kind: Kind }) {
  const inside = useInside(kind, 'Description');
  return (
    <Portal host={inside.text}>
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={inside.descriptionStyle}>{children}</Text>
      ) : (
        <View accessible={false}>{children}</View>
      )}
    </Portal>
  );
}

function Actions({ kind, children }: DialogActionsProps & { kind: Kind }) {
  const inside = useInside(kind, 'Actions');
  return <Portal host={inside.actions}>{children}</Portal>;
}

function Cancel({
  kind,
  children = 'Cancel',
  onPress,
  ref,
  ...props
}: DialogCancelProps & { kind: Kind }) {
  const inside = useInside(kind, 'Cancel');
  const node = useRef<UiNode | null>(null);
  const own = useCallback((value: UiNode | null) => {
    node.current = value;
  }, []);
  const merged = useMergedRef<UiNode>(own, ref);
  const { cancelRef } = inside;
  useLayoutEffect(() => {
    const entry: CancelEntry = {
      get node() {
        return node.current;
      },
      onPress,
    };
    cancelRef.current = entry;
    return () => {
      if (cancelRef.current === entry) cancelRef.current = null;
    };
  });
  return (
    <Button
      {...props}
      ref={merged}
      onPress={() => {
        inside.dismiss();
        onPress?.();
      }}
    >
      {children}
    </Button>
  );
}

function DialogTrigger(props: DialogTriggerProps) {
  return <Trigger kind="dialog" {...props} />;
}

function DialogContent({ size = 'md', ...props }: DialogContentProps) {
  const root = useRoot('dialog', 'Content');
  if (!root.open) return null;
  return <DialogSurface kind="dialog" size={size} {...props} />;
}

function DialogTitle(props: DialogTitleProps) {
  return <Title kind="dialog" {...props} />;
}

function DialogDescription(props: DialogDescriptionProps) {
  return <Description kind="dialog" {...props} />;
}

function DialogClose({ accessibilityLabel = 'Close' }: DialogCloseProps) {
  const inside = useInside('dialog', 'Close');
  const { theme } = useComponent('Dialog', {});
  const side = theme.size.controlHeightSm;
  return (
    <Portal host={inside.close}>
      <Button
        variant="ghost"
        size="sm"
        accessibilityLabel={accessibilityLabel}
        leadingIcon={CloseIcon}
        onPress={inside.dismiss}
        styles={{
          root: (state) => ({
            width: side,
            minWidth: side,
            paddingHorizontal: 0,
            ...inside.closeStyle(state),
          }),
        }}
      />
    </Portal>
  );
}

function DialogActions(props: DialogActionsProps) {
  return <Actions kind="dialog" {...props} />;
}

function DialogCancel(props: DialogCancelProps) {
  return <Cancel kind="dialog" {...props} />;
}

function DialogMain(props: DialogProps) {
  return <DialogRoot kind="dialog" {...props} />;
}

/**
 * A modal dialog: a surface centred over the editor, on the runtime's
 * Modal, with a title, an optional description, a body and its actions.
 *
 *   <Dialog open={saving} onOpenChange={setSaving}>
 *     <Dialog.Content initialFocus={name}>
 *       <Dialog.Title>Save as new preset</Dialog.Title>
 *       <TextField ref={name} label="Name" … onSubmit={save} />
 *       <Dialog.Actions>
 *         <Dialog.Cancel />
 *         <Button variant="accent" onPress={save}>Save</Button>
 *       </Dialog.Actions>
 *     </Dialog.Content>
 *   </Dialog>
 */
export const Dialog = Object.assign(DialogMain, {
  Trigger: DialogTrigger,
  Content: DialogContent,
  Title: DialogTitle,
  Description: DialogDescription,
  Close: DialogClose,
  Actions: DialogActions,
  Cancel: DialogCancel,
});

function AlertDialogMain(props: DialogProps) {
  return <DialogRoot kind="alert" {...props} />;
}

function AlertDialogTrigger(props: DialogTriggerProps) {
  return <Trigger kind="alert" {...props} />;
}

function AlertDialogContent({
  size = 'sm',
  ...props
}: AlertDialogContentProps) {
  const root = useRoot('alert', 'Content');
  if (!root.open) return null;
  return <DialogSurface kind="alert" size={size} {...props} />;
}

function AlertDialogTitle(props: DialogTitleProps) {
  return <Title kind="alert" {...props} />;
}

function AlertDialogDescription(props: DialogDescriptionProps) {
  return <Description kind="alert" {...props} />;
}

function AlertDialogActions(props: DialogActionsProps) {
  return <Actions kind="alert" {...props} />;
}

function AlertDialogCancel(props: DialogCancelProps) {
  return <Cancel kind="alert" {...props} />;
}

function AlertDialogAction({
  onPress,
  variant = 'accent',
  ...props
}: AlertDialogActionProps) {
  const inside = useInside('alert', 'Action');
  return (
    <Button
      {...props}
      variant={variant}
      onPress={() => {
        // Closed, and focus given back to what opened it, before the action:
        // an action that removes what opened it then finds focus there.
        inside.dismiss();
        onPress?.();
      }}
    />
  );
}

/**
 * A question that must be answered: a Dialog that a press on the backdrop
 * never closes, where Escape is its Cancel and focus starts on Cancel.
 *
 *   <AlertDialog open={deleting} onOpenChange={setDeleting}>
 *     <AlertDialog.Content>
 *       <AlertDialog.Title>Delete “Vocal Air”?</AlertDialog.Title>
 *       <AlertDialog.Description>This can’t be undone.</AlertDialog.Description>
 *       <AlertDialog.Actions>
 *         <AlertDialog.Cancel />
 *         <AlertDialog.Action variant="danger" onPress={remove}>Delete</AlertDialog.Action>
 *       </AlertDialog.Actions>
 *     </AlertDialog.Content>
 *   </AlertDialog>
 */
export const AlertDialog = Object.assign(AlertDialogMain, {
  Trigger: AlertDialogTrigger,
  Content: AlertDialogContent,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Actions: AlertDialogActions,
  Cancel: AlertDialogCancel,
  Action: AlertDialogAction,
});
