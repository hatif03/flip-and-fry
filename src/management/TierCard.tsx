import { useState } from 'react';
import { Building2, Check } from 'lucide-react';
import { toast } from '@/components/game/toast';
import { cn } from '@/lib/utils';
import { cue } from '@/audio/cues';
import { restaurant } from './engine';
import { countdown } from './Garden';
import { money } from './format';
import { tierInfo } from './tiers';

/**
 * Your restaurant's tier and the next one (plan v5, P7): what it needs, what it opens, and the button that puts a builder on it. Reddit only:
 * the needs are lifetime verified stars and the server's level, and the project runs on the server clock.
 */
export function TierCard() {
  const world = restaurant.remote?.world, peek = world?.peek?.(), view = peek?.view, s = restaurant.state, [busy, setBusy] = useState(false);
  if (!world || !view?.tier) return null;
  const t = view.tier, next = t.next, now = Date.now() + (peek?.offset ?? 0), name = tierInfo(s).name;
  const start = async (): Promise<void> => {
    setBusy(true); const r = await world.act('tier', {}); setBusy(false);
    if ('error' in r) toast.error(r.error); else { toast.success('The builders are on it.'); cue('coin'); }
  };
  const need = (label: string, have: number, want: number, text = `${have}/${want}`) => <li className={cn('flex items-center justify-between gap-2', have >= want ? 'text-teal' : 'text-ink/70')}><span className="flex items-center gap-1.5">{have >= want ? <Check size={13} aria-hidden /> : <span aria-hidden className="size-[13px]" />}{label}</span><span className="tabular-nums">{text}</span></li>;
  return <section aria-label="Your restaurant" className="mb-3 rounded-2xl border-2 border-gold/60 bg-gold/10 p-3">
    <h3 className="flex items-center gap-2 text-lg"><Building2 size={18} aria-hidden className="text-teal" />{s.name}: {name}</h3>
    {!next ? <p className="text-xs text-ink/65">A Legend: the top of the street.</p> : t.project ? <p className="mt-1 text-sm font-bold">The builders are turning it into a {next.name}: {now >= t.project.readyAt ? 'done, ready at your next planning' : `${countdown(t.project.readyAt - now)} left`}.</p> : t.now < 2 ? <p className="mt-1 text-xs text-ink/65">Next: a Café. Open the east terrace in Build (after 3 services, for {money(900)}).</p> : <>
      <p className="mt-1 text-xs text-ink/65">Next: a <strong>{next.name}</strong>. {next.opens}. Its nights are busier and its goals bigger.</p>
      <ul className="mt-2 space-y-1 text-xs font-bold">
        {need('Level', view.level, next.level)}
        {need('Stars from your nights', t.stars, next.stars)}
        {need('Cash', Math.floor(view.cash), next.cost, money(next.cost))}
      </ul>
      <button type="button" disabled={busy || s.phase !== 'planning' || next.refusal !== null} onClick={() => void start()} className="game-button game-button-primary mt-3 min-h-11 w-full text-sm">Build the {next.name} · {next.hours} h</button>
      {next.refusal && <p className="mt-1 text-[11px] text-ink/60">{next.refusal}</p>}
    </>}
  </section>;
}
