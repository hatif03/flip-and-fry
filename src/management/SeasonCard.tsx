import { PartyPopper, Trophy } from 'lucide-react';
import { DISHES } from './types';
import { FESTIVAL_XP } from './festival';
import { restaurant } from './engine';
import { POINTS_PER_STEP } from './season';

/** The four-week season track in Goals (plan v5, P21): moved by verified stars and full daily rounds; titles and a trophy, never money. */
export function SeasonCard() {
  const season = restaurant.remote?.world?.peek?.()?.view.season;
  if (!season) return null;
  const into = season.points % POINTS_PER_STEP, done = season.step >= season.steps;
  return <section aria-label="Season" className="mt-3 rounded-2xl border border-ink/10 bg-white/40 p-3">
    <h3 className="flex items-center gap-2 text-lg"><Trophy size={18} aria-hidden className="text-gold" />Season {season.id}<span className="ml-auto text-xs font-extrabold text-ink/55">{season.daysLeft} {season.daysLeft === 1 ? 'day' : 'days'} left</span></h3>
    <p className="text-[11px] text-ink/60">Every star from your nights is a point, and every full daily round two. {POINTS_PER_STEP} points make a step.</p>
    <p className="mt-2 flex items-baseline justify-between text-sm font-extrabold"><span>Step {season.step} of {season.steps}</span>{!done && <span className="text-xs tabular-nums text-ink/55">{into}/{POINTS_PER_STEP} to the next</span>}</p>
    <div role="progressbar" aria-label="Season track" aria-valuemin={0} aria-valuemax={season.steps} aria-valuenow={season.step} className="mt-1 h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-gold" style={{ width: `${season.step / season.steps * 100}%` }} /></div>
    <p className="mt-2 text-xs text-ink/70">{season.title ? <>Your title: <strong>{season.title}</strong>. </> : null}{season.next ? `Step ${season.next.at}: ${season.next.title}${season.next.at === season.steps ? ' and the season trophy' : ''}.` : 'The season’s trophy is yours.'}</p>
    {season.trophies.length > 0 && <p className="mt-1 text-[11px] font-bold text-teal">Trophies: {season.trophies.map(id => `Season ${id}`).join(', ')}</p>}
  </section>;
}

/** This week's food festival (plan v5, P20): the featured dish, your serves toward the goal, and the block's total. */
export function FestivalCard() {
  const f = restaurant.remote?.world?.peek?.()?.view.block.festival;
  if (!f) return null;
  const dish = DISHES[f.dish];
  return <section aria-label="Food festival" className="mt-3 rounded-2xl border border-ink/10 bg-white/40 p-3">
    <h3 className="flex items-center gap-2 text-lg"><PartyPopper size={18} aria-hidden className="text-tomato" />{dish.name} week</h3>
    <p className="text-[11px] text-ink/60">This week's festival dish. Serve {f.goal} {dish.plural} from your nights for {FESTIVAL_XP} XP and a festival badge. The block has served {f.total}.</p>
    <p className="mt-2 flex items-baseline justify-between text-sm font-extrabold"><span>{f.done ? 'Festival goal reached' : `${f.mine}/${f.goal} served`}</span></p>
    <div role="progressbar" aria-label="Festival" aria-valuemin={0} aria-valuemax={f.goal} aria-valuenow={Math.min(f.goal, f.mine)} className="mt-1 h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-tomato" style={{ width: `${Math.min(100, f.mine / f.goal * 100)}%` }} /></div>
    {!restaurant.state.menu[f.dish].enabled && <p className="mt-1 text-[11px] font-bold text-ink/60">It is not on your menu: switch it on in Menu{restaurant.state.furniture.some(x => x.kind === dish.station) ? '' : ' (it needs its station from Build)'}.</p>}
  </section>;
}
