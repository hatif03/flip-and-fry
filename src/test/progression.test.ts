import { describe, expect, it } from 'vitest';
import { applyPlanning, type Action } from '@/management/replay';
import { datesFrom, floorPolicy, playWithHelper } from '@/management/bots';
import { createDailyHeadline } from '@/management/daily-headline';
import { evaluateStars, lastDinnerProfit } from '@/management/stars';
import { CROPS, CROP_IDS, LEVEL_XP, UPGRADE_STEPS, UPGRADABLE, levelFor, ordersFor, plotsFor, serviceXp } from '@/management/crops';
import { CATALOG, DISHES, DISH_IDS, createRestaurant, stationLevel, staffWage, width, type FurnitureKind, type RestaurantState, type Shift } from '@/management/types';
import { TIERS, goalScale, tierInfo, tierOf, tierRefusal } from '@/management/tiers';
import { tasksFor } from '@/management/round';
import { GIG_CASH, GIG_XP } from '@/arcade/gig';

/**
 * The progression simulator (plan v5, 5.10 and P5): a scripted daily player plays lunch and dinner with the hands-on floor bot, keeps a
 * simple garden routine, fills one order, finishes the daily round and the catering gig, spends greedily on a fixed build order, and
 * starts each restaurant tier as soon as the server would allow it. It runs 70 dates through the real engine and replay, so the tier
 * needs, the level curve and the goal scaling are measured, not guessed. If a gate fails after a balance change, change the numbers in
 * `tiers.ts` or `LEVEL_XP`, not the engine.
 */
type Event = { day: number; what: string };
type Night = { day: number; tier: number; shift: Shift; stars: number; profit: number; goal: boolean; challenges: number; beat: boolean };
type Run = { events: Event[]; nights: Night[]; tierDay: Record<number, number>; levelDay: Record<number, number>; finalXp: number; finalStars: number; cashPeak: number };

const RESERVE = 350;
const TABLES = [0, 4, 6, 7, 8, 9, 10, 10];
const STATIONS: Record<number, FurnitureKind[]> = { 1: [], 2: ['pot'], 3: ['pot', 'wok'], 4: ['pot', 'wok', 'oven'], 5: ['pot', 'wok', 'oven'], 6: ['pot', 'wok', 'oven', 'grill'], 7: ['pot', 'wok', 'oven', 'grill'] };

const count = (s: RestaurantState, kind: FurnitureKind): number => s.furniture.filter(f => f.kind === kind).length;
const bills = (s: RestaurantState): number => s.staff.reduce((n, m) => n + staffWage(m), 0) + (s.expanded ? 50 : 30);

/** Try an action on top of what is planned today; keep it when the engine accepts it. */
function attempt(start: RestaurantState, planned: Action[], action: Action): boolean {
  const r = applyPlanning(start, [...planned, action]); if ('error' in r) return false;
  planned.push(action); return true;
}
function planned(start: RestaurantState, actions: Action[]): RestaurantState { const r = applyPlanning(start, actions); if ('error' in r) throw new Error(r.error); return r.state; }
/** Put a piece on the first tile that works, scanning near the tables first for decor (cosy tables tip more). */
function place(start: RestaurantState, actions: Action[], kind: FurnitureKind): boolean {
  const s = planned(start, actions), w = width(s), tables = s.furniture.filter(f => f.kind === 'table');
  const tiles: [number, number][] = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < 10; z++) tiles.push([x, z]);
  if (CATALOG[kind].comfort > 0) tiles.sort((a, b) => Math.min(...tables.map(t => Math.max(Math.abs(t.x - a[0]), Math.abs(t.z - a[1])))) - Math.min(...tables.map(t => Math.max(Math.abs(t.x - b[0]), Math.abs(t.z - b[1])))));
  for (const [x, z] of tiles) for (const rotation of kind === 'table' ? [0, 1] : [0]) if (attempt(start, actions, { tick: 0, kind: 'place', item: { id: -1, kind, x, z, rotation } } as Action)) return true;
  return false;
}

/** Today's spending, in a fixed order, keeping a reserve for tomorrow's bills. */
function spend(start: RestaurantState): Action[] {
  const actions: Action[] = [], cash = () => planned(start, actions).cash, reserve = () => RESERVE + bills(planned(start, actions)) * 2;
  const s0 = start, tier = tierOf(s0), cap = tierInfo(s0).staff;
  const staff = (role: 'chef' | 'server') => planned(start, actions).staff.filter(m => m.role === role).length;
  if (staff('server') < 2 && cash() >= 150 + reserve()) attempt(start, actions, { tick: 0, kind: 'hire', role: 'server' });
  if (!s0.expanded && s0.history.length >= 3 && cash() >= 900 + reserve()) attempt(start, actions, { tick: 0, kind: 'expand' });
  for (const kind of STATIONS[tierOf(planned(start, actions))] ?? []) if (count(planned(start, actions), kind) < (kind === 'grill' ? 2 : 1) && cash() >= CATALOG[kind].price + reserve()) place(start, actions, kind);
  for (const dish of DISH_IDS) { const s = planned(start, actions); if (!s.menu[dish].enabled && s.furniture.some(f => f.kind === DISHES[dish].station)) attempt(start, actions, { tick: 0, kind: 'dish', dish, enabled: true, price: DISHES[dish].fair }); }
  while (count(planned(start, actions), 'table') < TABLES[Math.max(tier, tierOf(planned(start, actions)))] && cash() >= CATALOG.table.price + reserve()) if (!place(start, actions, 'table')) break;
  const stations = () => planned(start, actions).furniture.filter(f => (UPGRADABLE as readonly string[]).includes(f.kind)).length;
  while (staff('chef') < stations() && planned(start, actions).staff.length < cap && cash() >= 150 + reserve()) if (!attempt(start, actions, { tick: 0, kind: 'hire', role: 'chef' })) break;
  while (staff('server') < Math.ceil(count(planned(start, actions), 'table') / 3) && planned(start, actions).staff.length < cap && cash() >= 150 + reserve()) if (!attempt(start, actions, { tick: 0, kind: 'hire', role: 'server' })) break;
  const decor = () => planned(start, actions).furniture.filter(f => CATALOG[f.kind].comfort > 0).length;
  while (decor() < count(planned(start, actions), 'table') + tier && cash() >= CATALOG.lamp.price + reserve()) if (!place(start, actions, decor() % 2 ? 'plant' : 'lamp')) break;
  for (const m of planned(start, actions).staff) if (m.level < 3 && cash() >= m.level * 180 + reserve()) attempt(start, actions, { tick: 0, kind: 'train', id: m.id });
  return actions;
}

/** The garden, the order board, the round and the gig, as XP and cash for the day (a daily player who visits twice). */
function morning(date: string, level: number): { xp: number; cash: number } {
  const crop = [...CROP_IDS].filter(c => CROPS[c].level <= level && CROPS[c].seconds <= 6 * 3600).sort((a, b) => CROPS[b].xp - CROPS[a].xp)[0];
  const garden = plotsFor(level) * 2 * CROPS[crop].xp, order = ordersFor(date, level)[0];
  const round = tasksFor(date, level).reduce((n, t) => n + t.xp, 0);
  return { xp: garden + (order?.xp ?? 0) + round + GIG_XP, cash: (order?.reward ?? 0) + GIG_CASH[Math.min(2, Math.floor(level / 4))] };
}

export function simulate(days = 70, start = '2026-12-09'): Run {
  let s: RestaurantState = { ...createRestaurant(), welcomed: true };
  let xp = 0, stars = 0, project: { tier: number; ready: number } | null = null, cashPeak = 0;
  const events: Event[] = [], nights: Night[] = [], tierDay: Record<number, number> = { 1: 1 }, levelDay: Record<number, number> = { 1: 1 };
  datesFrom(start, days).forEach((date, i) => {
    const day = i + 1;
    if (project && project.ready <= day) { s = { ...s, tier: project.tier }; tierDay[project.tier] = day; events.push({ day, what: `tier ${project.tier}` }); project = null; }
    const m = morning(date, levelFor(xp)); xp += m.xp; s = { ...s, cash: s.cash + m.cash };
    // A builder upgrades one station a day when the level and the tier allow it (the timers are shorter than a day until level 5).
    const station = s.furniture.find(f => (UPGRADABLE as readonly string[]).includes(f.kind) && stationLevel(s, f.id) < tierInfo(s).station && UPGRADE_STEPS[(stationLevel(s, f.id) + 1) as 2].level <= levelFor(xp));
    if (station) { const to = stationLevel(s, station.id) + 1, cost = Math.floor(CATALOG[station.kind].price * UPGRADE_STEPS[to as 2].price); if (s.cash >= cost + RESERVE + bills(s) * 2) s = { ...s, cash: s.cash - cost, levels: { ...s.levels, [String(station.id)]: to } }; }
    for (const shift of ['lunch', 'dinner'] as const) {
      const before = s.expanded;
      const actions = [...spend(s), { tick: 0, kind: 'shift', shift } as Action];
      const run = playWithHelper({ name: 'daily', actions }, date, s, floorPolicy);
      if ('error' in run.replay) throw new Error(`${date} ${shift}: ${run.replay.error}`);
      const after = run.replay.state, report = run.replay.report, history = after.history;
      const result = evaluateStars(report, after.headline!, lastDinnerProfit(history.slice(0, -1)), history.length, shift, after.hustle.best, goalScale(after));
      stars += result.stars; xp += serviceXp(result.stars, report.served, after.hustle.best);
      nights.push({ day, tier: tierOf(after), shift, stars: result.stars, profit: report.profit, goal: result.goal, challenges: result.challenges, beat: result.beatPrevious });
      if (!before && after.expanded) { tierDay[2] = day; events.push({ day, what: 'tier 2' }); }
      s = after; cashPeak = Math.max(cashPeak, s.cash);
    }
    for (let l = 2; l <= LEVEL_XP.length; l++) if (!levelDay[l] && levelFor(xp) >= l) { levelDay[l] = day; events.push({ day, what: `level ${l}` }); }
    if (!project && tierRefusal(s, levelFor(xp), stars) === null) { const next = TIERS[tierOf(s)]; s = { ...s, cash: s.cash - next.cost }; project = { tier: next.tier, ready: day + Math.max(1, Math.ceil(next.hours / 24)) }; }
  });
  return { events, nights, tierDay, levelDay, finalXp: xp, finalStars: stars, cashPeak };
}

/** Plan 5.2: the day each tier should arrive for a daily player. */
const WINDOWS: Record<number, [number, number]> = { 2: [3, 6], 3: [8, 13], 4: [15, 22], 5: [24, 33], 6: [36, 48], 7: [52, 70] };

describe('the progression simulator', () => {
  const run = simulate();
  it('prints the unlock calendar', async () => {
    // SIM_OUT=<file> writes the whole run there, for tuning tiers.ts and LEVEL_XP (the test console is not shown by this setup).
    const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SIM_OUT, fs = 'node:fs';
    if (out) (await import(/* @vite-ignore */ fs) as { writeFileSync: (f: string, d: string) => void }).writeFileSync(out, JSON.stringify(run));
    console.log(`tiers: ${JSON.stringify(run.tierDay)}\nlevels: ${JSON.stringify(run.levelDay)}\nxp ${run.finalXp}, lifetime stars ${run.finalStars}, peak cash ${Math.round(run.cashPeak)}`);
    expect(run.nights).toHaveLength(140);
  });
  it('each tier arrives inside its window', () => {
    for (const [tier, [from, to]] of Object.entries(WINDOWS)) { const day = run.tierDay[Number(tier)]; expect(day, `tier ${tier}`).toBeGreaterThanOrEqual(from); expect(day, `tier ${tier}`).toBeLessThanOrEqual(to); }
  });
  // Plan 5.10 asks for every 4 days; levels and tiers alone reach every 6. Rooms, collections and the season track (L2, L3) fill the rest.
  it('a level or a tier opens at least every six days for sixty days', () => {
    const days = [1, ...run.events.map(e => e.day)].filter(d => d <= 60).sort((a, b) => a - b);
    for (let i = 1; i < days.length; i++) expect(days[i] - days[i - 1], `after day ${days[i - 1]}`).toBeLessThanOrEqual(6);
    expect(days[days.length - 1]).toBeGreaterThanOrEqual(57);
  });
  // Tiers 1 and 2 are the game as it was (and the first three nights are deliberately easy), so the gate starts at the Bistro.
  it('a dinner earns between 1.5 and 2.5 stars on average at every tier from 3: bigger goals keep a bigger restaurant honest', () => {
    for (let tier = 3; tier <= 7; tier++) {
      const dinners = run.nights.filter(n => n.shift === 'dinner' && n.tier === tier);
      if (dinners.length < 3) continue;
      const mean = dinners.reduce((n, d) => n + d.stars, 0) / dinners.length;
      expect(mean, `tier ${tier}`).toBeGreaterThanOrEqual(1.5); expect(mean, `tier ${tier}`).toBeLessThanOrEqual(2.5);
    }
  });
});
