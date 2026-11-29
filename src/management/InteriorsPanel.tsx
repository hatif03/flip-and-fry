import { useState } from 'react';
import { Armchair, ArrowRight, ArrowUpRight, Banknote, Check, Grid2X2, Leaf, LockKeyhole, Move, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { restaurant } from './engine';
import { useLayouts } from './useLayouts';
import { buyPrice, RESEARCH, RESEARCH_GATE, researched, CATALOG, DISHES, DISH_IDS, capacity, comfort, type FurnitureKind, type RestaurantState } from './types';
import { FurnitureArt, Notice, SmallButton, type Action } from './Panels';
import { money } from './format';
import { DECOR_SETS, SET_BONUS, pieceTier, setProgress } from './decor-sets';
import { TIERS, tierOf } from './tiers';

const categories = ['All', 'Dining', 'Decor', 'Kitchen'] as const;
type Category = typeof categories[number];
const catalogOrder: FurnitureKind[] = ['table', 'plant', 'lamp', 'divider', 'bench', ...DECOR_SETS.flatMap(s => s.pieces.filter(k => !['plant', 'lamp', 'divider', 'bench'].includes(k))), 'prep', 'grill', 'pot', 'wok', 'oven'];
/** A set's pieces show in the shop once the set is open or the next tier would open it, so a new player's shop stays short. */
const shown = (kind: FurnitureKind, tier: number): boolean => pieceTier(kind) <= tier + 1;

/** Decor sets (P18): progress on each open set, and the bonus a complete one adds. */
function SetProgress({ state }: { state: RestaurantState }) {
  const tier = tierOf(state), open = DECOR_SETS.filter(s => s.tier <= tier + 1);
  return <section aria-label="Decor sets" className="mb-3 rounded-2xl border border-ink/10 bg-white/40 p-3"><h3 className="text-lg">Decor sets</h3><p className="mb-2 text-[11px] text-ink/60">All four pieces of a set in the room: +{SET_BONUS} atmosphere more.</p>
    <ul className="space-y-1">{open.map(s => { const n = setProgress(state.furniture, s), done = n === s.pieces.length; return <li key={s.id} className="flex items-center justify-between gap-2 text-xs font-extrabold"><span>{s.name}{s.tier > tier && <span className="ml-1 font-normal text-ink/55">opens at tier {s.tier}, {TIERS[s.tier - 1].name}</span>}</span><span className={cn('tabular-nums', done ? 'text-teal' : 'text-ink/60')}>{done ? <><Check className="inline" size={14} aria-hidden /> +{SET_BONUS}</> : `${n}/${s.pieces.length}`}</span></li>; })}</ul></section>;
}
/** The dishes a station unlocks, named from the dish table so a new dish never needs a new line here. */
const kitchenDishes = (kind: FurnitureKind): string => DISH_IDS.filter(d => DISHES[d].station === kind).map(d => DISHES[d].name.toLowerCase()).join(', ');
const matchesCategory = (kind: FurnitureKind, category: Category): boolean => category === 'All' || CATALOG[kind].category === (category === 'Decor' ? 'Atmosphere' : category);

/** Three saved arrangements of the room: save the one you have, or put the room back to one you saved. A rush layout, a cosy one, an inspection one. */
function LayoutSlots() {
  const l = useLayouts(); if (!l) return null;
  return <section aria-label="Saved layouts" className="mt-5 rounded-2xl border border-ink/10 bg-white/40 p-3">
    <h3 className="text-lg">Layouts</h3>
    <p className="mb-2 text-[11px] text-ink/60">Save how the room stands, then switch for free. Rearrange for a rush night, a quiet one or an inspection.</p>
    <ul className="space-y-1.5">{l.slots.map((slot, i) => <li key={i} className="flex items-center gap-2">
      <span className="min-w-0 flex-1 text-sm font-extrabold">Slot {i + 1} <span className="font-normal text-ink/55">{slot ? `${slot.pieces} pieces${slot.fits ? '' : ' · out of date'}` : 'empty'}</span></span>
      <button type="button" disabled={l.busy} onClick={() => void l.save(i)} aria-label={`Save the room in slot ${i + 1}`} className="min-h-[44px] rounded-xl bg-ink/8 px-3 text-xs font-extrabold disabled:opacity-40">Save</button>
      <button type="button" disabled={l.busy || !slot || !slot.fits} onClick={() => void l.use(i)} aria-label={`Use the layout in slot ${i + 1}`} className="min-h-[44px] rounded-xl bg-teal px-3 text-xs font-extrabold text-paper disabled:opacity-40">Use</button>
    </li>)}</ul>
  </section>;
}

/** Reinvest real register cash in the existing, route-validated furniture catalog. */
export function InteriorsPanel({ state, choose, inspect, action }: {
  state: RestaurantState;
  choose: (kind: FurnitureKind) => void;
  inspect: (id: number) => void;
  action: Action;
}) {
  const [category, setCategory] = useState<Category>('All');
  const [view, setView] = useState<'shop' | 'room'>('shop');
  const editable = state.phase === 'planning';
  const owned = state.furniture.filter(item => matchesCategory(item.kind, category));
  return <section aria-label="Interior store">
    <div className="mb-3 hidden rounded-2xl bg-teal px-3 py-2.5 text-paper lg:block">
      <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-xs font-bold"><Banknote size={18} aria-hidden="true" />Available cash</span><span data-testid="interiors-cash" className="font-display text-2xl tabular-nums">{money(state.cash)}</span></div>
      <p className="mt-1 text-[11px] text-paper/80">Earn it at the tables. Make it your own.</p>
    </div>
    {!editable && restaurant.remote && <Notice>Building waits until the doors are shut.</Notice>}{!editable && !restaurant.remote && <Notice>{state.renovation ? 'Renovation queued. Your team will finish the remaining guests, then stay closed for you.' : 'Browse while your team works. Close for renovation before buying or rearranging.'}<SmallButton className="mt-2 w-full" disabled={state.renovation} onClick={() => restaurant.closeEarly()}>{state.renovation ? 'Renovation queued' : 'Close for renovation'}</SmallButton></Notice>}
    <div role="group" aria-label="Interior store views" className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-ink/5 p-1 lg:my-3">
      <button type="button" aria-pressed={view === 'shop'} onClick={() => setView('shop')} className={cn('flex min-h-11 items-center justify-center gap-2 rounded-lg text-xs font-extrabold', view === 'shop' ? 'bg-paper text-teal shadow-sm' : 'text-ink/60')}><ShoppingBag size={16} aria-hidden="true" />Shop</button>
      <button type="button" aria-pressed={view === 'room'} onClick={() => setView('room')} className={cn('flex min-h-11 items-center justify-center gap-1 rounded-lg text-xs font-extrabold', view === 'room' ? 'bg-paper text-teal shadow-sm' : 'text-ink/60')}>In your room <span className="rounded-full bg-teal/10 px-1.5 tabular-nums">{state.furniture.length}</span></button>
    </div>
    <div role="group" aria-label="Furniture categories" className="mb-3 grid grid-cols-4 gap-1">{categories.map(cat => <button type="button" key={cat} aria-pressed={category === cat} onClick={() => setCategory(cat)} className={cn('min-h-11 rounded-full px-1 text-xs font-extrabold', category === cat ? 'bg-teal text-paper' : 'text-ink/65 hover:bg-ink/5')}>{cat}</button>)}</div>
    {view === 'shop' ? <>
      <p className="mb-3 hidden text-xs leading-relaxed text-ink/65 lg:block">Choose a piece, preview it on the grid, then Confirm to buy. Nothing is charged until it fits.</p>
      {category !== 'Kitchen' && category !== 'Dining' && <SetProgress state={state} />}
      <div className="space-y-3">{catalogOrder.filter(kind => matchesCategory(kind, category) && shown(kind, tierOf(state))).map(kind => {
        const item = CATALOG[kind], count = state.furniture.filter(f => f.kind === kind).length, price = buyPrice(state, kind), stored = state.storage.includes(kind), affordable = state.cash >= price;
        const gate = RESEARCH_GATE[kind], tierLocked = pieceTier(kind) > tierOf(state), locked = Boolean(gate && !researched(state, gate)) || tierLocked, study = gate ? RESEARCH.find(r => r.id === gate) : undefined;
        const benefit = kind === 'table' ? 'Table + 2 chairs included' : item.comfort > 0 ? `+${Math.min(item.comfort, 100 - comfort(state))} atmosphere${comfort(state) === 100 ? ' · at maximum' : ''}` : `Cooks ${kitchenDishes(kind)}`;
        return <button type="button" key={kind} data-tour={kind === 'table' ? 'shop-table' : undefined} aria-label={`Preview ${item.name} · ${money(price)}`} disabled={!editable || !affordable || locked} onClick={() => choose(kind)} className="group relative w-full rounded-2xl border border-ink/10 bg-white/40 p-3 text-left transition hover:border-teal/50 hover:bg-white/60 active:scale-[.99] disabled:cursor-not-allowed disabled:hover:border-ink/10 motion-reduce:transition-none">
          <div className="flex items-center gap-3"><div className="w-16 shrink-0"><FurnitureArt kind={kind} /></div><div className="min-w-0 flex-1">{kind === 'table' && affordable && state.history.length <= 3 && <span className="absolute right-2 top-2 rounded bg-gold px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-ink">Best first buy</span>}<h3 className="font-display text-lg leading-tight">{item.name}</h3><p className="mt-1 text-[11px] font-bold text-teal">{benefit}</p><p className="mt-1 flex items-center gap-1 text-[10px] text-ink/60"><Grid2X2 size={12} aria-hidden="true" />{item.size} × {item.size} tiles · {count} placed</p></div></div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/10 pt-2"><span className="font-display text-xl tabular-nums text-teal">{money(price)}{stored && <span className="ml-1.5 align-middle font-body text-[10px] font-extrabold uppercase tracking-wide text-tomato">from storage</span>}</span><span className={cn('flex items-center gap-1 text-[11px] font-extrabold', !affordable ? 'text-tomato' : editable ? 'text-teal' : 'text-ink/55')}>{tierLocked ? `Opens at tier ${pieceTier(kind)}, ${TIERS[pieceTier(kind) - 1].name}` : locked && study ? `Research ${study.title.toLowerCase()}: ${state.research.points}/${study.at}` : !affordable ? `Need ${money(item.price - state.cash)} more` : editable ? <>Preview & place <ArrowRight size={14} aria-hidden="true" /></> : 'After renovation'}</span></div>
        </button>;
      })}</div>
      <p className="mt-3 text-[11px] leading-relaxed text-ink/60">Decor improves patience and tips, up to 100 atmosphere. Chairs come with each table and need a clear aisle.</p>
    </> : <>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-teal"><span className="flex items-center gap-1"><Armchair size={15} aria-hidden="true" />{capacity(state)} seats</span><span className="flex items-center gap-1"><Leaf size={15} aria-hidden="true" />{comfort(state)}/100 atmosphere</span></div>
      <p className="mb-3 text-xs leading-relaxed text-ink/65">Select a piece to move or rotate it for free, or sell it for 70% of its price.</p>
      {!owned.length ? <Notice>No pieces in this category yet. Find something you love in Shop.</Notice> : <div className="space-y-2">{owned.map(item => <button type="button" key={item.id} aria-label={`Edit ${CATALOG[item.kind].name} at column ${item.x + 1}, row ${item.z + 1}`} disabled={!editable} onClick={() => inspect(item.id)} className="flex min-h-20 w-full items-center gap-3 rounded-2xl border border-ink/10 bg-white/40 p-3 text-left transition hover:border-teal/40 disabled:opacity-60 motion-reduce:transition-none"><div className="w-12 shrink-0"><FurnitureArt kind={item.kind} /></div><div className="min-w-0 flex-1"><h3 className="text-base leading-tight">{CATALOG[item.kind].name}</h3><p className="mt-1 text-[11px] text-ink/60">Col {item.x + 1} · Row {item.z + 1}</p><p className="mt-1 text-[11px] font-bold text-teal">Resale {money(Math.floor(CATALOG[item.kind].price * .7))}</p></div><Move size={16} className="shrink-0 text-teal" aria-hidden="true" /></button>)}</div>}
    </>}
    {editable && <LayoutSlots />}
    <div className="mt-5 rounded-2xl border border-dashed border-teal/30 bg-teal/5 p-4"><div className="mb-2 flex items-center justify-between"><h3 className="text-lg">The east terrace</h3>{state.expanded ? <Check size={19} /> : <ArrowUpRight size={20} />}</div><p className="text-xs leading-relaxed text-ink/65">{state.expanded ? 'Forty extra tiles. Your next great idea belongs here.' : 'Room for more tables and little touches. Unlock after 3 service days.'}</p><SmallButton className="mt-3 w-full" disabled={!editable || state.expanded || state.history.length < 3 || state.cash < 900} onClick={() => action(restaurant.expand())}>{state.expanded ? 'Terrace unlocked' : <>{state.history.length < 3 && <LockKeyhole size={14} />}Expand · $900</>}</SmallButton></div>
  </section>;
}
