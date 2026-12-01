import { cloneElement, createContext, isValidElement, useContext, useEffect, useId, useRef, useState, type HTMLAttributes, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The game's own modal: a native <dialog> (focus stays inside, Escape and the backdrop close it, the page behind is inert) drawn as a
 * cream plate with an ink outline. The parts keep the names the screens already use: Dialog, DialogTrigger, DialogContent, DialogTitle,
 * DialogDescription, DialogClose.
 */
type Ctx = { open: boolean; setOpen: (open: boolean) => void; titleId: string; descriptionId: string };
const DialogContext = createContext<Ctx | null>(null);
function useDialog(): Ctx { const c = useContext(DialogContext); if (!c) throw new Error('Dialog parts belong inside <Dialog>'); return c; }

export function Dialog({ open, onOpenChange, defaultOpen = false, children }: { open?: boolean; onOpenChange?: (open: boolean) => void; defaultOpen?: boolean; children: ReactNode }) {
  const [own, setOwn] = useState(defaultOpen), controlled = open !== undefined, titleId = useId(), descriptionId = useId();
  const setOpen = (next: boolean): void => { if (!controlled) setOwn(next); onOpenChange?.(next); };
  return <DialogContext.Provider value={{ open: controlled ? open : own, setOpen, titleId, descriptionId }}>{children}</DialogContext.Provider>;
}

/** asChild: the one child element is the control; its own onClick runs first and can preventDefault to stop the dialog part's action. */
export function withAction(child: ReactNode, action: () => void, extra: Record<string, unknown> = {}): ReactElement | null {
  if (!isValidElement<{ onClick?: (e: MouseEvent) => void }>(child)) return null;
  return cloneElement(child, { ...extra, onClick: (e: MouseEvent) => { child.props.onClick?.(e); if (!e.defaultPrevented) action(); } });
}

export function DialogTrigger({ asChild, children }: { asChild?: boolean; children: ReactNode }) {
  const { setOpen } = useDialog();
  return asChild ? withAction(children, () => setOpen(true)) : <button type="button" onClick={() => setOpen(true)}>{children}</button>;
}
export function DialogClose({ asChild, children }: { asChild?: boolean; children: ReactNode }) {
  const { setOpen } = useDialog();
  return asChild ? withAction(children, () => setOpen(false)) : <button type="button" onClick={() => setOpen(false)}>{children}</button>;
}

export function DialogContent({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const { open, setOpen, titleId, descriptionId } = useDialog();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current; if (!open || !dialog) return;
    const back = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); if (back?.isConnected) back.focus(); };
  }, [open]);
  if (!open) return null;
  // The <dialog> box is the plate's size; a click on the box itself (not the plate inside it) is a click on the backdrop.
  return <dialog ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={e => { e.preventDefault(); setOpen(false); }} onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
    className="game-dialog-shell">
    <div {...rest} className={cn('game-dialog relative grid w-[min(32rem,calc(100vw-24px))] max-w-lg max-h-[88svh] gap-3 overflow-y-auto p-5 sm:p-6', className)}>
      {children}
      <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="hud-icon absolute right-3 top-3 size-11 sm:size-9"><X size={17} strokeWidth={3} aria-hidden /></button>
    </div>
  </dialog>;
}

export function DialogTitle({ className, children }: { className?: string; children: ReactNode }) {
  const { titleId } = useDialog();
  return <h2 id={titleId} className={cn('pr-10 font-display text-2xl leading-tight', className)}>{children}</h2>;
}
export function DialogDescription({ className, children }: { className?: string; children: ReactNode }) {
  const { descriptionId } = useDialog();
  return <p id={descriptionId} className={cn('text-sm text-ink/70', className)}>{children}</p>;
}
