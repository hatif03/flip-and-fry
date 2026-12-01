import { ChefHat, Crown, Hand } from 'lucide-react';
import { toast } from '@/components/game/toast';
import { cn } from '@/lib/utils';
import { challengeObjective, challengeTitles } from './daily-challenges';
import { restaurant } from './engine';
import { tableNumber as tableAt } from './layout';
import { ladderOn, unlocked } from './ladder';
import { ladderCtx } from './Coach';
import { skill } from './skills';
import { COMPS_PER_NIGHT, COOK_BURN, DEAL_COST, INCIDENT_TTL, MOVE_AT, STATION_MOVE, SWAP_COST, hostDelay, orderDelay, BARTENDER_POUR, TAKEAWAY_TABLE, TAKEAWAY_TEAM, shiftLength, DISHES, guestPatienceSeconds, idealPrep, isCozy, type Guest } from './types';

import { cookZone, type CookZone } from './cook-zone';
export { cookZone, type CookZone };
const ZONE_TEXT: Record<CookZone, string> = { raw: 'Still raw: wait', early: 'A little early', perfect: 'Perfect: plate it now!', over: 'Slightly over', burnt: 'Burning!' };
const ZONE_STYLE: Record<CookZone, string> = { raw: 'text-ink/60', early: 'text-gold', perfect: 'text-teal', over: 'text-tomato', burnt: 'text-tomato' };
/** The bar spans 0 to COOK_BURN times the normal time, so the marker sits at ratio / COOK_BURN. Zone edges follow the engine's bands. */
const BAR = 'linear-gradient(to right, #b9ad94 0 30%, #F2B743 30% 42.5%, #4f9a5c 42.5% 62.5%, #e48a43 62.5% 80%, #DC533C 80% 100%)';

const tell = (error: string | null) => { if (error) toast.error(error); };
/** A VIP guest: a crown, never a star (stars are only ever the night's score). */
const Vip = () => <span className="ml-1 inline-flex align-[-2px]" title="VIP guest"><Crown size={13} aria-hidden className="fill-gold text-ink" /><span className="sr-only">VIP</span></span>;

/**
 * The orders and the dish in your hands. Only on Reddit, only while the doors are open. Every new order lands here, so there is always something to do:
 * cook it, rush it, comp it, or take it out of a chef's hands in the first seconds. The team still covers anything you leave.
 */
export function Pass() {
  const s = restaurant.state;
  if (!restaurant.remote || s.phase !== 'service') return null;
  const cooking = restaurant.myDish(), patience = guestPatienceSeconds(s), left = (g: Guest): number => Math.max(0, 1 - g.waiting / patience);
  // One short list, most urgent first: floor jobs and tickets together. While your hands are full only the floor is listed.
  const rows: { key: string; left: number; step: Step; node: React.ReactNode }[] = floorJobs().map(j => ({ key: j.key, left: j.left, step: j.kind === 'pour' || j.kind === 'box' ? 'serve' : j.kind, node: <FloorRow job={j} /> }));
  if (!cooking) for (const g of s.guests) if (g.stage === 'waiting' || restaurant.canTakeOver(g)) rows.push({ key: `t${g.id}`, left: left(g), step: 'cook', node: <TicketRow guest={g} /> });
  rows.sort((x, y) => x.left - y.left);
  const shown = rows.slice(0, cooking ? 2 : 3);
  // For the first three nights, while the ladder is on: the five jobs in order, with the one in front of you lit.
  const learning = s.history.length < 3 && ladderOn(ladderCtx());
  return <section aria-label="The pass" data-cover="pass" className="mx-auto mb-2 max-w-[1100px] space-y-1.5 rounded-2xl border border-paper/80 bg-paper/95 p-1.5 shadow-[0_4px_0_#73513d30]">
    {learning && <FlowStrip now={cooking ? 'cook' : rows[0]?.step} />}
    <ChallengePips />
    <IncidentCard />
    {cooking && <CookCard guest={cooking} />}
    {shown.length > 0 ? <div aria-label="Your move">
      <ul className="space-y-1">{shown.map((r, i) => <li key={r.key} className="relative list-none">{i === 0 && shown.length > 1 && <span className="absolute -top-1.5 left-2 z-[1] rounded bg-gold px-1 text-[9px] font-extrabold uppercase leading-3 text-ink">Next</span>}{r.node}</li>)}</ul>
      {rows.length > shown.length && <p className="px-2 pt-0.5 text-[10px] font-bold text-ink/55">{rows.length - shown.length} more waiting</p>}
    </div> : cooking ? null : <p className="px-2 py-1 text-xs font-bold text-ink/70">{s.elapsed >= shiftLength(s) ? 'Last orders are out. Your team finishes the service.' : 'Your move: seat, take orders, cook, serve. The next job lands here.'}</p>}
  </section>;
}

type Job = { key: string; left: number; kind: 'seat' | 'order' | 'serve' | 'clear' | 'pour' | 'box'; guest?: Guest; tableId?: number; seat?: number };
/**
 * What the floor needs right now, most urgent first: a party at the door, a guest ready to order, a dish ready to carry, a dirty seat. Each
 * has an automatic fallback (the team does it after a few seconds), so ignoring one is slower, never stuck.
 */
export function floorJobs(): Job[] {
  const s = restaurant.state, patience = guestPatienceSeconds(s), left = (g: Guest) => Math.max(0, 1 - g.waiting / patience), jobs: Job[] = [];
  for (const g of s.guests) {
    if (g.stage === 'queued') jobs.push({ key: `seat${g.id}`, left: left(g), kind: 'seat', guest: g });
    else if (g.stage === 'seated') jobs.push({ key: `order${g.id}`, left: left(g), kind: 'order', guest: g });
    else if (g.stage === 'ready' && g.tableId === TAKEAWAY_TABLE) jobs.push({ key: `box${g.id}`, left: left(g), kind: 'box', guest: g });
    else if (g.stage === 'ready' || g.stage === 'delivering') jobs.push({ key: `serve${g.id}`, left: left(g), kind: 'serve', guest: g });
  }
  // P10: a drink waits at the bar; the guest stays happy, but a bartender (or you) earns the $6.
  for (const [id, waited] of Object.entries(s.drinks ?? {})) { const g = s.guests.find(x => x.id === Number(id)); if (g) jobs.push({ key: `pour${id}`, left: Math.max(.05, 1 - waited / 30), kind: 'pour', guest: g }); }
  for (const key of s.dirty) { const [tableId, seat] = key.split(':').map(Number); jobs.push({ key: `clear${key}`, left: .7, kind: 'clear', tableId, seat }); }
  return jobs.sort((a, b) => a.left - b.left);
}
const tableNumber = (id: number): number => tableAt(restaurant.state.furniture, id);
const who = (g: Guest): string => g.regular ?? g.visitor ?? `a ${g.species}`;

/** The one decision of the moment: a complaint, an allergy, a supplier. Doing nothing takes the default after a few seconds. */
function IncidentCard() {
  const s = restaurant.state, incident = s.incident; if (!incident) return null;
  const guest = s.guests.find(g => g.id === incident.guestId), left = Math.max(0, Math.ceil(INCIDENT_TTL - (s.elapsed - incident.at)));
  const choose = (n: number): void => tell(restaurant.decide(n));
  const title = incident.kind === 'complaint' ? `${guest ? who(guest) : 'A guest'} has a complaint` : incident.kind === 'allergy' ? `${guest ? who(guest) : 'A guest'} mentions an allergy` : 'A supplier is at the door';
  const buttons: { n: number; label: string }[] = incident.kind === 'complaint' ? [{ n: 1, label: 'Comp it' }, { n: 2, label: 'Apologise' }, { n: 0, label: 'Ignore' }]
    : incident.kind === 'allergy' ? [{ n: 1, label: `Swap it · $${SWAP_COST}` }, { n: 0, label: 'Hope for the best' }] : [{ n: 1, label: `Buy the crate · $${DEAL_COST}` }, { n: 0, label: 'No thanks' }];
  return <div role="group" aria-label="A decision" data-tour="incident" className="rounded-xl border-2 border-gold bg-gold/15 p-2">
    <p className="flex items-center justify-between gap-2 px-1 text-sm font-extrabold"><span>{title}</span><span className="shrink-0 text-[11px] text-ink/60">{left}s</span></p>
    <p className="px-1 pb-1.5 text-[11px] text-ink/65">{incident.kind === 'complaint' ? 'Comping keeps them; an apology settles them; ignoring them wears their patience.' : incident.kind === 'allergy' ? 'A swap is safe. Leave it and it might go wrong.' : 'A quarter off ingredients for the rest of the night.'}</p>
    <div className="flex flex-wrap gap-1.5">{buttons.map(b => <button key={b.n} type="button" className={cn('min-h-[44px] flex-1 rounded-xl px-3 text-sm font-extrabold', b.n === 0 ? 'bg-ink/8 text-ink' : 'bg-teal text-paper')} onClick={() => choose(b.n)}>{b.label}</button>)}</div>
  </div>;
}

const rowClass = (urgent: boolean): string => cn('flex items-center gap-2 rounded-xl border px-2 py-1', urgent ? 'border-tomato/60 bg-tomato/10' : 'border-ink/10 bg-white/40');
function PatienceBar({ value }: { value: number }) {
  const urgent = value < .3;
  return <div role="progressbar" aria-label="Guest patience" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} className="mt-0.5 h-1 overflow-hidden rounded-full bg-ink/10"><div className={cn('h-full rounded-full', urgent ? 'bg-tomato' : 'bg-teal')} style={{ width: `${value * 100}%` }} /></div>;
}
const bigButton = 'flex min-h-[44px] items-center justify-center rounded-xl bg-teal px-3 text-sm font-extrabold text-paper';

/** One floor job on one line: what it is and how long until the team does it, then the button. */
function FloorRow({ job: j }: { job: Job }) {
  const s = restaurant.state, g = j.guest, value = g ? Math.max(0, 1 - g.waiting / guestPatienceSeconds(s)) : .7;
  const tables = s.furniture.filter(f => f.kind === 'table').map((table, i) => ({ table, n: i + 1, seat: [0, 1].find(k => restaurant.seatFree(table, k)), cozy: isCozy(s.furniture, table), vip: Boolean(s.privateTables?.includes(table.id)) })).filter(t => t.seat !== undefined).sort((a, b) => (g?.special ? Number(b.vip) - Number(a.vip) : 0) || Number(b.cozy) - Number(a.cozy));
  const title = j.kind === 'seat' ? `${who(g!)} at the door` : j.kind === 'order' ? `Table ${tableNumber(g!.tableId)}: order` : j.kind === 'pour' ? `Table ${tableNumber(g!.tableId)}: a drink` : j.kind === 'box' ? `Takeaway: ${DISHES[g!.dish].name.toLowerCase()} to box` : j.kind === 'serve' ? `${DISHES[g!.dish].name} is ready` : `Table ${tableNumber(j.tableId!)} is dirty`;
  const secs = j.kind === 'seat' ? Math.ceil(hostDelay(s) - g!.waiting) : j.kind === 'order' ? Math.ceil(orderDelay(s) - g!.timer) : j.kind === 'pour' && s.staff.some(m => m.role === 'bartender') ? Math.ceil(BARTENDER_POUR - (s.drinks?.[String(g!.id)] ?? 0)) : j.kind === 'box' ? Math.ceil(TAKEAWAY_TEAM - g!.timer) : null;
  return <div className={rowClass(value < .3)}>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-extrabold leading-tight">{title}{g?.special && <Vip />}{secs !== null && <span className="ml-1.5 text-[10px] font-bold text-ink/50">team in {Math.max(0, secs)}s</span>}</p>
      <PatienceBar value={value} />
    </div>
    {j.kind === 'seat' ? <div className="flex shrink-0 gap-1">{tables.length ? tables.slice(0, 2).map(t => <button key={t.table.id} type="button" data-tour="seat" aria-label={`Seat ${who(g!)} at table ${t.n}${t.cozy ? ', a cosy table' : ''}${t.vip ? ', a VIP table' : ''}`} className={cn(bigButton, 'min-w-11 whitespace-nowrap px-2')} onClick={() => tell(restaurant.seat(g!.id, t.table.id, t.seat!))}>Table {t.n}{t.cozy ? <span aria-hidden className="ml-1 text-gold">✦</span> : ''}{t.vip ? <span aria-hidden className="ml-0.5 text-gold">♛</span> : ''}</button>) : <span className="text-[11px] font-bold text-ink/55">No free table</span>}</div>
      : <button type="button" data-tour={j.kind} className={cn(bigButton, 'min-w-[4.25rem] shrink-0')} onClick={() => tell(j.kind === 'order' ? restaurant.order(g!.id) : j.kind === 'serve' ? restaurant.serve(g!.id) : j.kind === 'pour' ? restaurant.pour(g!.id) : j.kind === 'box' ? restaurant.box(g!.id) : restaurant.clear(j.tableId!, j.seat!))}>{j.kind === 'order' ? 'Take order' : j.kind === 'serve' ? 'Serve' : j.kind === 'pour' ? 'Pour' : j.kind === 'box' ? 'Box it' : 'Clear'}</button>}
  </div>;
}

/** The three daily challenges as thin pips, so the goals stay in view without covering the floor. */
function ChallengePips() {
  const list = restaurant.state.dailyChallenges;
  if (!list.length) return null;
  return <ul aria-label="Daily challenges" className="flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-0.5">
    {list.map(c => <li key={c.kind} title={challengeObjective(c)} className={cn('flex min-h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold', c.rewarded ? 'bg-teal text-paper' : 'bg-ink/8 text-ink/75')}>
      <span aria-hidden>{c.rewarded ? '★' : '☆'}</span><span className="max-w-[9rem] truncate">{challengeTitles[c.kind]}</span><span className="tabular-nums">{c.progress}/{c.target}</span>
    </li>)}
  </ul>;
}

/** A ticket on one line: the dish and its patience, then Cook (or Take over from a chef who has only just started), Rush and Comp. */
function TicketRow({ guest: g }: { guest: Guest }) {
  const s = restaurant.state, comps = COMPS_PER_NIGHT - s.comps, value = Math.max(0, 1 - g.waiting / guestPatienceSeconds(s)), teamHasIt = g.stage === 'cooking';
  return <div className={rowClass(value < .3)}>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-extrabold leading-tight">{DISHES[g.dish].name}{g.special && <Vip />}{g.priority && <span className="ml-1 text-[10px] font-extrabold uppercase text-teal">first</span>}{g.tableId === TAKEAWAY_TABLE && <span className="ml-1 text-[10px] font-extrabold uppercase text-ink/60">takeaway</span>}{teamHasIt && <span className="ml-1.5 text-[10px] font-bold text-ink/50">chef has it</span>}</p>
      <PatienceBar value={value} />
    </div>
    <button data-tour="cook" className={cn('flex min-h-[44px] min-w-[4.25rem] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-extrabold text-paper', teamHasIt ? 'bg-ink/70' : 'bg-teal motion-safe:animate-pulse')} onClick={() => { const result = restaurant.claimTicket(g.id); tell(result); if (!result && restaurant.speed > 1) { restaurant.setSpeed(1); toast('Slowed to 1× while you cook.'); } }}><ChefHat size={16} aria-hidden />{teamHasIt ? 'Take over' : 'Cook'}</button>
    {!teamHasIt && unlocked('rush', restaurant.state.history.length, ladderCtx()) && <>
      <button className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-center rounded-xl bg-ink/8 px-2 text-xs font-extrabold disabled:opacity-40" disabled={g.priority} aria-label={`Rush ${DISHES[g.dish].name} to the front of the line`} onClick={() => tell(restaurant.rush(g.id))}>Rush</button>
      <button className="flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center rounded-xl bg-ink/8 px-2 text-xs font-extrabold leading-tight disabled:opacity-40" disabled={comps <= 0} aria-label={`Comp ${DISHES[g.dish].name}: free meal, the guest stays. ${comps} left tonight`} onClick={() => tell(restaurant.comp(g.id))}><span>Free</span><span aria-hidden className="text-[9px] font-bold text-ink/60">{comps} left</span></button>
    </>}
  </div>;
}

/**
 * Prep by hand: hold the button while the dish is being chopped or seasoned and let go when the bar sits in the green. The engine counts
 * the held seconds, so what the hold was worth is the same on every device and on the server. Optional: skipping it never costs anything.
 */
const PREP_TEXT = ['', 'A rough prep: it will cost you at the plate', 'A decent prep', 'A clean, even prep'] as const;
function Prep({ guest }: { guest: Guest }) {
  const mine = restaurant.state.hands.find(h => h.guestId === guest.id) ?? null, ideal = idealPrep(guest.dish), span = ideal * 1.6;
  const held = mine?.prep ?? 0, holding = mine?.holding ?? false, quality = mine?.quality ?? 0;
  const start = (): void => { tell(restaurant.holdPrep(guest.id)); }, stop = (): void => { if (restaurant.state.hands.find(h => h.guestId === guest.id)?.holding) tell(restaurant.releasePrep(guest.id)); };
  return <div className="mt-2">
    <div role="progressbar" aria-label="Prep" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, held / span) * 100)} aria-valuetext={holding ? 'Preparing' : quality ? PREP_TEXT[quality] : 'Not started'} className="relative h-3 rounded-full bg-ink/10">
      <div className="absolute inset-y-0 rounded-full bg-teal/30" style={{ left: `${.8 * ideal / span * 100}%`, width: `${.4 * ideal / span * 100}%` }} aria-hidden />
      <div className="absolute inset-y-0 left-0 rounded-full bg-gold" style={{ width: `${Math.min(1, held / span) * 100}%` }} />
    </div>
    <button type="button" aria-pressed={holding} className={cn('mt-1.5 flex min-h-[44px] w-full touch-none select-none items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm font-extrabold', holding ? 'border-gold bg-gold text-ink' : 'border-ink/20 bg-white/50 text-ink')}
      onContextMenu={e => e.preventDefault()} onPointerDown={e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } start(); }} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } }}>
      <Hand size={16} aria-hidden />{holding ? 'Release when the bar is in the green' : 'Hold to prep (optional)'}
    </button>
    {quality > 0 && !holding && <p role="status" className="mt-1 text-xs font-extrabold text-teal">{PREP_TEXT[quality]}</p>}
  </div>;
}

/** Flip, stir, toss: one tap while the dish cooks, best when the marker is inside the box on the bar. A well-timed one forgives a late plate. */
function MoveButton({ guest }: { guest: Guest }) {
  const dish = DISHES[guest.dish], verb = STATION_MOVE[dish.station] || 'Turn', mine = restaurant.state.hands.find(h => h.guestId === guest.id), moved = mine?.moved ?? 0;
  return <button type="button" disabled={moved > 0} aria-label={moved ? `${verb}: ${['', 'a little off', 'decent', 'perfect'][moved]}` : `${verb} the ${dish.name.toLowerCase()}`} className={cn('mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm font-extrabold', moved === 3 ? 'border-teal bg-teal text-paper' : moved ? 'border-ink/20 bg-white/50 text-ink/70' : 'border-gold bg-gold text-ink')} onClick={() => tell(restaurant.move(guest.id))}>
    {moved ? `${verb}: ${['', 'a little off', 'decent', 'perfect!'][moved]}` : `${verb}! (when the marker is in the box)`}
  </button>;
}

function CookCard({ guest }: { guest: Guest }) {
  const dish = DISHES[guest.dish], ratio = guest.cook / dish.seconds, zone = cookZone(ratio), at = Math.min(1, ratio / COOK_BURN) * 100, fire = skill(restaurant.state, 'fire');
  return <div data-tour="cook-card" className="rounded-xl border border-teal/50 bg-teal/5 p-2">
    <p className="flex items-center gap-2 text-sm font-extrabold"><Hand size={16} className="text-teal" aria-hidden />You are cooking: {dish.name}</p>
    <div role="progressbar" aria-label="Cooking" aria-valuemin={0} aria-valuemax={COOK_BURN * 100} aria-valuenow={Math.round(ratio * 100)} aria-valuetext={ZONE_TEXT[zone]} className="relative mt-2 h-4 rounded-full" style={{ background: BAR }}>
      <div aria-hidden className="absolute inset-y-0 rounded-sm border-2 border-ink/60" style={{ left: `${(MOVE_AT - fire) / COOK_BURN * 100}%`, width: `${fire * 2 / COOK_BURN * 100}%` }} />
      <div className="absolute -top-1 h-6 w-1.5 -translate-x-1/2 rounded-full border border-paper bg-ink" style={{ left: `${at}%` }} />
    </div>
    <p role="status" aria-live="polite" className={cn('mt-1 text-sm font-extrabold', ZONE_STYLE[zone])}>{ZONE_TEXT[zone]}</p>
    <MoveButton guest={guest} />
    {/* Prep is optional depth: on Reddit it joins the cook card from the fourth night, so a new owner learns two taps, not three. */}
    {(!restaurant.remote || restaurant.state.history.length >= 3) && <Prep guest={guest} />}
    <div className="mt-1.5 flex gap-2">
      <button className="min-h-14 flex-1 rounded-xl bg-tomato px-4 text-base font-extrabold text-paper shadow-[0_3px_0_#9a3a29] active:translate-y-0.5 active:shadow-none" onClick={() => tell(restaurant.plate(guest.id))}>Plate it</button>
      <button className="min-h-14 rounded-xl bg-ink/8 px-3 text-xs font-extrabold" aria-label="Put the dish down; the ingredients are lost" onClick={() => tell(restaurant.abandonCook(guest.id))}>Put down</button>
    </div>
  </div>;
}

type Step = 'seat' | 'order' | 'cook' | 'serve' | 'clear';
const STEPS: Step[] = ['seat', 'order', 'cook', 'serve', 'clear'];
/** Seat › Order › Cook › Serve › Clear: the whole job in one line, so a new owner sees where each row fits. */
function FlowStrip({ now }: { now?: Step }) {
  return <ol aria-label="The five jobs" className="flex items-center justify-center gap-0.5 px-1 text-[10px] font-extrabold uppercase tracking-wide">
    {STEPS.map((step, i) => <li key={step} className="flex items-center gap-0.5"><span aria-current={step === now ? 'step' : undefined} className={cn('rounded px-1', step === now ? 'bg-teal text-paper' : 'text-ink/45')}>{step}</span>{i < STEPS.length - 1 && <span aria-hidden className="text-ink/30">›</span>}</li>)}
  </ol>;
}
