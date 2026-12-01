import { createContext, useContext, useId, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { withAction } from './dialog';

/** An on/off switch: a chunky pill with an ink outline and a knob that slides. */
export function Switch({ checked, onCheckedChange, className, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & { checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={checked} {...rest} onClick={() => onCheckedChange(!checked)} className={cn('game-switch', className)}><span aria-hidden className="game-switch-knob" /></button>;
}

/** One choice of several: arrow keys move along the group, as in any radio group. Items draw their own look; the span is the checked dot. */
const RadioContext = createContext<{ value: string; set: (value: string) => void } | null>(null);
export function RadioGroup({ value, onValueChange, className, children, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> & { value: string; onValueChange: (value: string) => void }) {
  const move = (e: KeyboardEvent<HTMLDivElement>): void => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)')], at = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = items[(at + step + items.length) % items.length]; if (!next) return;
    e.preventDefault(); next.focus(); next.click();
  };
  return <div role="radiogroup" {...rest} onKeyDown={move} className={className}><RadioContext.Provider value={{ value, set: onValueChange }}>{children}</RadioContext.Provider></div>;
}
export function RadioGroupItem({ value, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { value: string }) {
  const group = useContext(RadioContext), on = group?.value === value;
  return <button type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} {...rest} onClick={() => group?.set(value)} className={cn('relative rounded-full', className)}>{on && <span aria-hidden className="absolute inset-[30%] rounded-full bg-ink" />}</button>;
}

/** Show and hide a block: the trigger says whether it is open, the content is only there while it is. */
const FoldContext = createContext<{ open: boolean; setOpen: (open: boolean) => void; id: string } | null>(null);
export function Collapsible({ open, onOpenChange, asChild, children }: { open: boolean; onOpenChange: (open: boolean) => void; asChild?: boolean; children: ReactNode }) {
  const id = useId();
  return <FoldContext.Provider value={{ open, setOpen: onOpenChange, id }}>{asChild ? children : <div>{children}</div>}</FoldContext.Provider>;
}
export function CollapsibleTrigger({ asChild, children }: { asChild?: boolean; children: ReactNode }) {
  const fold = useContext(FoldContext)!;
  const extra = { 'aria-expanded': fold.open, 'aria-controls': fold.id };
  return asChild ? withAction(children, () => fold.setOpen(!fold.open), extra) : <button type="button" {...extra} onClick={() => fold.setOpen(!fold.open)}>{children}</button>;
}
export function CollapsibleContent({ className, children }: { className?: string; children: ReactNode }) {
  const fold = useContext(FoldContext)!;
  return fold.open ? <div id={fold.id} data-state="open" className={className}>{children}</div> : null;
}
