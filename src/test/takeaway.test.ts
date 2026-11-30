import { describe, expect, it } from 'vitest';
import { createDailyHeadline } from '@/management/daily-headline';
import { RestaurantEngine } from '@/management/engine';
import { runService, type Action } from '@/management/replay';
import { TAKEAWAY_GAP, TAKEAWAY_TABLE, TAKEAWAY_TEAM, createRestaurant, type RestaurantState } from '@/management/types';

/** P11: the takeaway window, the Box it job at the pass and the team's fallback. */
const headline = createDailyHeadline('2026-12-09');
const withWindow = (s: RestaurantState): void => { s.tier = 4; s.expanded = true; s.furniture.push({ id: 91, kind: 'window', x: 9, z: 6, rotation: 0 }); };
const opened = (mutate: (s: RestaurantState) => void = () => undefined): RestaurantEngine => {
  const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state = createRestaurant(); mutate(e.state); e.state.cash = 5000;
  expect(e.open(headline)).toBeNull(); return e;
};
const until = (e: RestaurantEngine, test: () => boolean, max = 6000): void => { for (let i = 0; i < max && !test(); i++) e.tick(); expect(test(), 'the awaited moment never came').toBe(true); };
const takeaway = (e: RestaurantEngine) => e.state.guests.find(g => g.tableId === TAKEAWAY_TABLE && g.stage !== 'leaving');

describe('the takeaway window', () => {
  it('without a window nobody comes to one, so every old night is as it was', () => {
    const e = opened(); for (let i = 0; i < 3000; i++) { e.tick(); expect(e.state.guests.some(g => g.tableId === TAKEAWAY_TABLE)).toBe(false); }
  });
  it('a passer-by orders at the window every so often, the kitchen cooks it, and Box it pays the menu price', () => {
    const e = opened(withWindow); until(e, () => takeaway(e) !== undefined, Math.round(TAKEAWAY_GAP * 10) + 20);
    const g = takeaway(e)!; expect(g.stage).toBe('waiting'); expect(e.state.elapsed).toBeGreaterThanOrEqual(TAKEAWAY_GAP - .2);
    until(e, () => g.stage === 'ready'); expect(e.state.staff.some(m => m.guestId === g.id && m.role === 'server')).toBe(false);
    const revenue = e.state.totals.revenue, served = e.state.totals.served;
    expect(e.box(g.id)).toBeNull(); expect(e.state.totals.revenue).toBe(revenue + g.price); expect(e.state.totals.served).toBe(served + 1); expect(g.stage).toBe('leaving'); expect(e.box(g.id)).toMatch(/no takeaway/);
  });
  it('the team boxes a ready order after five seconds, and Serve on a takeaway boxes it too', () => {
    const e = opened(withWindow); until(e, () => takeaway(e)?.stage === 'ready'); const g = takeaway(e)!;
    for (let i = 0; i < Math.round(TAKEAWAY_TEAM * 10) + 2; i++) e.tick(); expect(g.paid).toBe(true); expect(g.stage).toBe('leaving');
    const f = opened(withWindow); until(f, () => takeaway(f)?.stage === 'ready'); const h = takeaway(f)!; expect(f.serve(h.id)).toBeNull(); expect(h.paid).toBe(true);
  });
  it('a window opens at tier 4', () => {
    const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state.cash = 5000;
    expect(e.place({ id: -1, kind: 'window', x: 9, z: 6, rotation: 0 })).toMatch(/opens at tier 4/); e.state.tier = 4; expect(e.place({ id: -1, kind: 'window', x: 9, z: 6, rotation: 0 })).toBeNull();
  });
  it('a night with a Box it replays to one hash, and earns the order', () => {
    const start = createRestaurant(); withWindow(start); start.cash = 5000;
    const probe = opened(withWindow); until(probe, () => takeaway(probe)?.stage === 'ready'); const box: Action = { tick: probe.tickCount() + 1, kind: 'box', guestId: takeaway(probe)!.id };
    const a = runService(start, [box], headline), b = runService(structuredClone(start), [box], headline);
    if ('error' in a || 'error' in b) throw new Error('replay failed'); expect(a.hash).toBe(b.hash); expect(a.rejected).toBe(0);
  });
});
