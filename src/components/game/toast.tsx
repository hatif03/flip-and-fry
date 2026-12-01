import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Check, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The game's short messages: a chunky note that drops in at the top and leaves by itself. toast(), toast.success() and toast.error() as
 * before. The stack is a popover, so a note shown while a dialog is open is drawn above it.
 */
type Kind = 'info' | 'success' | 'error';
type Note = { id: number; text: string; kind: Kind };
let notes: Note[] = [], nextId = 1;
const listeners = new Set<() => void>();
const emit = (): void => listeners.forEach(l => l());
function push(text: string, kind: Kind): number {
  const id = nextId++;
  notes = [...notes, { id, text, kind }].slice(-3); emit();
  setTimeout(() => { notes = notes.filter(n => n.id !== id); emit(); }, kind === 'error' ? 6000 : 3800);
  return id;
}
export const toast = Object.assign((text: string) => push(text, 'info'), {
  success: (text: string) => push(text, 'success'),
  error: (text: string) => push(text, 'error'),
});

const ICONS = { info: Info, success: Check, error: TriangleAlert } as const;
export function Toaster() {
  const list = useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => notes);
  const ref = useRef<HTMLElement>(null);
  // Re-show on every change so the stack is the newest top-layer element (above an open dialog). Without popover support it is a fixed layer.
  useEffect(() => {
    const el = ref.current as (HTMLElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!el?.showPopover) return;
    try { if (el.matches(':popover-open')) el.hidePopover?.(); if (list.length) el.showPopover(); } catch { /* not connected yet */ }
  }, [list]);
  return <section ref={ref} popover="manual" aria-label="Notifications" aria-live="polite" className="game-toasts">
    {list.map(n => { const Icon = ICONS[n.kind]; return <p key={n.id} role="status" className={cn('game-toast', n.kind === 'error' && 'game-toast-error', n.kind === 'success' && 'game-toast-success')}><Icon size={16} strokeWidth={3} aria-hidden className="shrink-0" /><span>{n.text}</span></p>; })}
  </section>;
}
