import { ReceiptText, Target, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { restaurant } from './engine';
import { money } from './format';

/** Quiet, dismissible business updates; opening a receipt never pauses the restaurant. */
export function BusinessUpdates({ onReport, onChallenges }: { onReport: (day: number) => void; onChallenges: () => void }) {
  const away = restaurant.awaySummary, reports = restaurant.state.history;
  const latest = reports[reports.length - 1];
  const challenges = restaurant.state.dailyChallenges, completed = challenges.filter(c => c.rewarded).length;
  // Two chips, not a card: the challenges and the latest receipt, each one tap from its page. The away summary stays a small plate.
  return <section aria-label="Business updates" className="pointer-events-auto flex max-w-full flex-wrap gap-1.5">
    <button type="button" onClick={onChallenges} aria-label="View daily challenges" title={challenges.length ? completed === 3 ? 'All bonuses paid' : `Day ${restaurant.state.day} · earn extra cash` : 'Open the doors to reveal today’s goals'} className={cn('hud-chip', challenges.length > 0 && completed < 3 && 'hud-chip-hot')}><Target size={14} strokeWidth={2.6} aria-hidden />Challenges{challenges.length > 0 && <span className="tabular-nums">{completed}/3</span>}</button>
    {latest && <button type="button" className="hud-chip" onClick={() => onReport(latest.day)} aria-label={`Read latest report: Day ${latest.day}`} title="Saved in the books"><ReceiptText size={14} strokeWidth={2.6} aria-hidden />Day {latest.day}<span className={cn('tabular-nums', latest.profit >= 0 ? 'text-teal' : 'text-tomato')}>{latest.profit >= 0 ? '+' : ''}{money(latest.profit)}</span></button>}
    {away && <div className="hud-plate flex w-full items-start gap-3 p-3"><div><h2 className="text-lg">While you were away</h2><p className="text-xs text-ink/65">{Math.max(1, Math.round(away.seconds / 60))} min at 1× · {away.days} days completed</p><p className="mt-1 text-sm font-extrabold text-teal">{away.served} served · {away.cashChange >= 0 ? '+' : ''}{money(away.cashChange)} balance</p><p className="mt-1 text-[10px] text-ink/60">Includes costs & repayments{away.challengeBonus > 0 ? `, plus ${money(away.challengeBonus)} in challenge bonuses` : ''}.</p></div><button type="button" aria-label="Dismiss offline summary" className="hud-icon ml-auto size-11 sm:size-9" onClick={() => restaurant.dismissAway()}><X size={16} strokeWidth={3} /></button></div>}
  </section>;
}
