import { useEffect, useState } from 'react';
import { Award, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { restaurant } from './engine';
import { tierInfo } from './tiers';
import { money } from './format';
import type { ShowcaseView } from '../shared/api';

/** Your own card (plan v5, P25): what you have built, from the server's verified numbers. Nothing private: no name, no cash. */
export function ProfileCard() {
  const view = restaurant.remote?.world?.peek?.()?.view, s = restaurant.state;
  if (!view?.tier) return null;
  const best = s.history.reduce((m, r) => r.lunch ? m : Math.max(m, r.profit), -Infinity), signatures = s.signatures?.length ?? 0;
  const facts: [string, string][] = [['Tier', tierInfo(s).name], ['Stars from your nights', String(view.tier.stars)], ['Best dinner', Number.isFinite(best) ? money(best) : '—'], ['Signature dishes', String(signatures)], ['Season', view.season ? `step ${view.season.step}${view.season.title ? ` · ${view.season.title}` : ''}` : '—'], ['Trophies', String(view.season?.trophies.length ?? 0)], ['Festivals', String(view.festivals ?? 0)]];
  return <section aria-label="Your card" className="mb-3 rounded-2xl border-2 border-gold/60 bg-gold/10 p-3">
    <h3 className="flex items-center gap-2 text-lg"><Award size={18} aria-hidden className="text-gold" />{s.name}</h3>
    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-2 border-b border-ink/10 py-0.5"><dt className="text-ink/60">{k}</dt><dd className="font-extrabold">{v}</dd></div>)}</dl>
  </section>;
}

/** The street showcase (plan v5, P23): the block ranked by tier, then this season's points. A restaurant is named only while its door is open. */
export function Showcase() {
  const [view, setView] = useState<ShowcaseView | null>(null), remote = restaurant.remote;
  useEffect(() => { let live = true; void remote?.showcase?.().then(r => { if (live && !('error' in r)) setView(r); }); return () => { live = false; }; }, [remote]);
  if (!view?.rows.length) return null;
  return <section aria-label="Street showcase" className="mb-3 rounded-2xl border border-ink/10 bg-white/40 p-3">
    <h3 className="flex items-center gap-2 text-lg"><Crown size={18} aria-hidden className="text-gold" />Street showcase</h3>
    <p className="text-[11px] text-ink/60">The block's restaurants by tier, then this season's track. A name shows while that door is open.</p>
    <ol className="mt-2 space-y-1">{view.rows.map(r => <li key={r.rank} className={cn('flex items-center gap-2 rounded-lg px-2 py-1 text-sm', r.mine && 'bg-teal/10 font-extrabold')}>
      <span className="w-5 text-right text-xs tabular-nums text-ink/55">{r.rank}</span>
      <span className="min-w-0 flex-1 truncate">{r.mine ? 'You' : r.name ?? `A ${r.tierName} on the block`}</span>
      <span className="shrink-0 text-xs text-ink/65">{r.tierName} · step {r.step}</span>
    </li>)}</ol>
  </section>;
}
