import { useState } from 'react';
import { Gift, Hand, Minus, Plus, Star } from 'lucide-react';
import { toast } from '@/components/game/toast';
import { cn } from '@/lib/utils';
import { cue } from '@/audio/cues';
import { restaurant } from './engine';
import { CROPS } from './crops';
import { money } from './format';
import { SKILL_IDS, SKILL_MAX, SKILLS, rankLabel, spent, type Skills } from './skills';
import type { Results } from '@/game/types';
import { flushArcade } from '@/client/arcade-sync';

/** The owner's chef skills (K1): each Test Kitchen star is a point, each point a rank in one perk. Reddit only (the server checks the points). */
export function ChefSkills() {
  const world = restaurant.remote?.world, kitchen = world?.peek?.()?.view.kitchen, s = restaurant.state;
  const [draft, setDraft] = useState<Skills | null>(null), [busy, setBusy] = useState(false);
  if (!world || !kitchen) return null;
  const ranks = draft ?? s.skills ?? {}, left = kitchen.points - spent(ranks), editable = s.phase === 'planning' && !busy;
  const bump = (id: typeof SKILL_IDS[number], by: number): void => setDraft({ ...ranks, [id]: Math.max(0, Math.min(SKILL_MAX, (ranks[id] ?? 0) + by)) });
  const save = async (): Promise<void> => {
    setBusy(true); const r = await world.act('skills', { skills: ranks }); setBusy(false);
    if ('error' in r) toast.error(r.error); else { setDraft(null); toast.success('Your skills are set for the next night.'); cue('coin'); }
  };
  return <section aria-label="Chef skills" className="mb-5 rounded-2xl border border-ink/10 bg-white/40 p-3">
    <h3 className="flex items-center gap-2 text-lg"><Hand size={18} aria-hidden className="text-teal" />Your hands at the pass</h3>
    <p className="text-[11px] text-ink/60">Every star you earn in the Test Kitchen is a skill point. {left > 0 ? `${left} to spend.` : kitchen.points ? 'All spent: move them any time between nights.' : 'Cook a shift there to earn your first.'}</p>
    <ul className="mt-2 space-y-2">{SKILL_IDS.map(id => { const rank = ranks[id] ?? 0, info = SKILLS[id]; return <li key={id} className="flex items-center gap-2">
      <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-sm font-extrabold">{info.name}<span aria-label={`rank ${rank} of ${SKILL_MAX}`} className="flex">{Array.from({ length: SKILL_MAX }, (_, i) => <Star key={i} size={12} aria-hidden className={i < rank ? 'fill-gold text-gold' : 'text-ink/25'} />)}</span><span className="text-[11px] font-bold text-teal">{rank ? rankLabel(id, rank) : ''}</span></p><p className="text-[11px] text-ink/60">{info.text}</p></div>
      <button type="button" aria-label={`Lower ${info.name}`} disabled={!editable || rank === 0} onClick={() => bump(id, -1)} className="grid size-11 place-items-center rounded-xl border border-ink/15 bg-white/50 disabled:opacity-35"><Minus size={15} /></button>
      <button type="button" aria-label={`Raise ${info.name}`} disabled={!editable || rank === SKILL_MAX || left <= 0} onClick={() => bump(id, 1)} className="grid size-11 place-items-center rounded-xl border border-ink/15 bg-white/50 disabled:opacity-35"><Plus size={15} /></button>
    </li>; })}</ul>
    {draft && <button type="button" disabled={!editable} onClick={() => void save()} className="game-button game-button-primary mt-3 min-h-11 w-full text-sm">Keep these skills</button>}
  </section>;
}

/** Under the Test Kitchen's receipt (K8): what this shift gave the restaurant, and the gig to collect when it was met. */
export function KitchenReward({ result }: { result: Results }) {
  const world = restaurant.remote?.world, gig = world?.peek?.()?.view.kitchen?.gig, [state, setState] = useState<'idle' | 'busy' | 'paid'>('idle');
  if (!world) return null;
  const met = gig && !gig.done && result.mode === 'solo' && result.level === gig.level && result.score >= gig.target;
  const collect = async (): Promise<void> => {
    setState('busy'); await flushArcade(); const r = await world.act('gig', {});
    if ('error' in r) { setState('idle'); toast.error(r.error); } else { setState('paid'); cue('coin'); }
  };
  if (!result.gained && !met && state !== 'paid') return null;
  return <section aria-label="For your restaurant" className="paper w-full max-w-[510px] px-5 py-3 text-left text-ink">
    <p className="text-[10px] font-extrabold uppercase tracking-widest text-teal">For your restaurant</p>
    {result.gained > 0 && <p className="mt-1 flex items-center gap-2 text-sm font-extrabold"><Star size={16} aria-hidden className="fill-gold text-gold" />+{result.gained} skill {result.gained === 1 ? 'point' : 'points'}: spend {result.gained === 1 ? 'it' : 'them'} in Team, under Your hands.</p>}
    {gig && (met || state === 'paid') && <div className="mt-2 flex items-center gap-2">
      <Gift size={18} aria-hidden className="shrink-0 text-gold" />
      <p className="min-w-0 flex-1 text-sm font-bold">{state === 'paid' ? `Catering paid: ${money(gig.cash)}, ${gig.xp} XP and ${gig.gift.n} ${CROPS[gig.gift.crop].name.toLowerCase()}.` : `Catering gig done: ${money(gig.cash)}, ${gig.xp} XP and ${gig.gift.n} ${CROPS[gig.gift.crop].name.toLowerCase()}.`}</p>
      {state !== 'paid' && <button type="button" disabled={state === 'busy'} onClick={() => void collect()} className={cn('min-h-11 shrink-0 rounded-xl bg-gold px-3 text-sm font-extrabold text-ink disabled:opacity-50')}>Collect</button>}
    </div>}
  </section>;
}
