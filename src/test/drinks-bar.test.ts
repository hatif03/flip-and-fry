import { describe, expect, it } from 'vitest';
import { createDailyHeadline } from '@/management/daily-headline';
import { RestaurantEngine } from '@/management/engine';
import { runService } from '@/management/replay';
import type { Action } from '@/management/replay';
import { BARTENDER_POUR, DRINK_PRICE, createRestaurant, type RestaurantState } from '@/management/types';

/** P10: the drinks bar, the Pour job at the pass and the bartender. */
const headline = createDailyHeadline('2026-12-09');
const withBar = (s: RestaurantState): void => { s.tier = 4; s.expanded = true; s.furniture.push({ id: 90, kind: 'bar', x: 9, z: 5, rotation: 0 }); };
const opened = (mutate: (s: RestaurantState) => void = () => undefined, hire = false): RestaurantEngine => {
  const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state = createRestaurant(); mutate(e.state); e.state.cash = 5000;
  if (hire) expect(e.hire('bartender')).toBeNull();
  expect(e.open(headline)).toBeNull(); return e;
};
const until = (e: RestaurantEngine, test: () => boolean, max = 4000): void => { for (let i = 0; i < max && !test(); i++) e.tick(); expect(test(), 'the awaited moment never came').toBe(true); };
const seconds = (e: RestaurantEngine, n: number): void => { for (let i = 0; i < Math.round(n * 10); i++) e.tick(); };
const asking = (e: RestaurantEngine): number | undefined => { const id = Object.keys(e.state.drinks ?? {})[0]; return id === undefined ? undefined : Number(id); };

describe('the drinks bar', () => {
  it('without a bar nobody asks for a drink, so every old night is as it was', () => {
    const r = runService(createRestaurant(), [], headline); if ('error' in r) throw new Error(r.error); expect('drinks' in r.state).toBe(false);
    const e = opened(); for (let i = 0; i < 2500; i++) { e.tick(); expect(e.state.drinks).toBeUndefined(); }
  });
  it('with a bar some seated guests ask, and pouring at the pass pays $6 once', () => {
    const e = opened(withBar); until(e, () => asking(e) !== undefined); const id = asking(e)!, revenue = e.state.totals.revenue, cash = e.state.cash;
    expect(e.pour(id)).toBeNull(); expect(e.state.totals.revenue).toBe(revenue + DRINK_PRICE); expect(e.state.cash).toBe(cash + DRINK_PRICE);
    expect(e.state.drinks?.[String(id)]).toBeUndefined(); expect(e.pour(id)).toMatch(/Nobody/);
  });
  it('a bartender pours a waiting drink after three seconds; without one it waits for you', () => {
    const e = opened(withBar, true); until(e, () => asking(e) !== undefined); const id = asking(e)!, revenue = e.state.totals.revenue;
    seconds(e, BARTENDER_POUR + .2); expect(e.state.drinks?.[String(id)]).toBeUndefined(); expect(e.state.totals.revenue).toBeGreaterThanOrEqual(revenue + DRINK_PRICE);
    const bar = e.state.furniture.find(f => f.kind === 'bar')!, bartender = e.state.staff.find(m => m.role === 'bartender')!; expect(Math.abs(bartender.x - bar.x) + Math.abs(bartender.z - bar.z)).toBeLessThanOrEqual(2);
    const alone = opened(withBar); until(alone, () => asking(alone) !== undefined); const waiting = asking(alone)!; seconds(alone, BARTENDER_POUR + 1); expect(alone.state.drinks?.[String(waiting)]).toBeGreaterThan(BARTENDER_POUR);
  });
  it('a bartender needs a bar, and a bar opens at tier 4; a lone bartender can still be let go', () => {
    const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state.cash = 5000;
    expect(e.hire('bartender')).toMatch(/drinks bar first/); expect(e.place({ id: -1, kind: 'bar', x: 9, z: 5, rotation: 0 })).toMatch(/opens at tier 4/);
    e.state.tier = 4; expect(e.place({ id: -1, kind: 'bar', x: 9, z: 5, rotation: 0 })).toBeNull(); expect(e.hire('bartender')).toBeNull();
    const bartender = e.state.staff.find(m => m.role === 'bartender')!; expect(e.dismiss(bartender.id)).toBeNull();
  });
  it('a night with a Pour replays to one hash, and earns the drink', () => {
    const start = createRestaurant(); withBar(start); start.cash = 5000;
    const probe = opened(withBar); until(probe, () => asking(probe) !== undefined); const pour: Action = { tick: probe.tickCount() + 1, kind: 'pour', guestId: asking(probe)! };
    const a = runService(start, [pour], headline), b = runService(structuredClone(start), [pour], headline), none = runService(structuredClone(start), [], headline);
    if ('error' in a || 'error' in b || 'error' in none) throw new Error('replay failed');
    expect(a.hash).toBe(b.hash); expect(a.report.revenue).toBe(none.report.revenue + DRINK_PRICE);
  });
});
