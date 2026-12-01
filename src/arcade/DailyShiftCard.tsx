import { CalendarDays, Gift } from 'lucide-react';
import { SHIFTS } from '@/game/config';
import { engine } from '@/game/engine';
import { shiftOfDay } from './daily-shift';
import type { GigOffer } from './TestKitchen';

/**
 * One tap into the shift the date picked. Shown on the Test Kitchen's menu, solo only (two chefs need two keyboards). On Reddit it is the
 * day's catering gig: reach the target once today and the restaurant is paid (K2).
 */
export function DailyShiftCard({ date, gig }: { date: string; gig?: GigOffer }) {
  const level = gig?.level ?? shiftOfDay(date, l => engine.unlocked(l, 'solo')), Icon = gig ? Gift : CalendarDays;
  const label = gig ? gig.done ? `Catering done today · ${SHIFTS[level].name}` : `Catering gig · ${SHIFTS[level].name} · ${gig.target} pts for $${gig.cash}` : `Today’s shift · ${SHIFTS[level].name}`;
  return <button type="button" onClick={() => { engine.select(level, 'solo'); engine.start(false); }} className="pointer-events-auto mb-3 flex min-h-11 w-fit max-w-full items-center gap-2 rounded-xl bg-gold px-3 text-left text-sm font-extrabold text-ink shadow-md" aria-label={gig ? `Play the catering gig: ${SHIFTS[level].name}, reach ${gig.target} points` : `Play today's shift: ${SHIFTS[level].name}`}>
    <Icon size={18} aria-hidden className="shrink-0" />{label}
  </button>;
}
