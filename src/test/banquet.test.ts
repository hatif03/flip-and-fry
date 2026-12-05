import { describe, expect, it } from 'vitest';
import { BANQUET_COURSES, BANQUET_PRICE, banquetDay } from '@/management/banquet';
import { createDailyHeadline } from '@/management/daily-headline';
import { RestaurantEngine } from '@/management/engine';
import { runService, type Action } from '@/management/replay';
import { evaluateStars } from '@/management/stars';
import { DISHES, billsShare, createRestaurant, type RestaurantState } from '@/management/types';
import { getToday, keys, lockService, openService, type Deps, type Player } from '@/server/core/game';
import { FakeStore } from './fake-store';
import { commentPreview } from '@/server/core/social';
import { setDoor } from '@/server/core/doors';

/** P14: the chef's table, a weekly five-course banquet cooked at the pass. */
const SUNDAY = '2026-12-06', headline = createDailyHeadline(SUNDAY);
const legend = (s: RestaurantState): void => { s.tier = 7; s.expanded = true; s.cash = 5000; };
const banquet = (): RestaurantEngine => {
  const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state = createRestaurant(); legend(e.state);
  expect(e.setShift('banquet')).toBeNull(); expect(e.open(headline)).toBeNull(); return e;
};
const course = (e: RestaurantEngine) => e.state.guests.find(g => g.stage !== 'leaving');
/** Cook the waiting course at the pass and plate it when it is done. */
function cookCourse(e: RestaurantEngine): boolean {
  for (let i = 0; i < 400 && course(e)?.stage !== 'waiting'; i++) e.tick();
  const g = course(e); if (!g || g.stage !== 'waiting') return false;
  expect(e.claimTicket(g.id)).toBeNull(); for (let i = 0; i < 400 && g.cook < DISHES[g.dish].seconds; i++) e.tick();
  expect(e.plate(g.id)).toBeNull(); return true;
}

describe('the chef’s table', () => {
  it('is set on Sundays for a restaurant at tier 7, and pays no share of the bills', () => {
    expect(banquetDay(SUNDAY)).toBe(true); expect(banquetDay('2026-12-09')).toBe(false); expect(billsShare({ shift: 'banquet' })).toBe(0);
    const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; expect(e.setShift('banquet')).toMatch(/tier 7/); legend(e.state); expect(e.setShift('banquet')).toBeNull();
  });
  it('serves five courses one at a time at the chef’s table, at three times the fair price, and the chefs leave them to you', () => {
    const e = banquet(); let cooked = 0; const prices: number[] = [];
    while (cooked < BANQUET_COURSES && e.state.phase === 'service') {
      const g = course(e); if (g) { expect(e.state.guests.filter(x => x.stage !== 'leaving')).toHaveLength(1); prices.push(g.price); expect(g.price).toBe(Math.round(DISHES[g.dish].fair * BANQUET_PRICE)); }
      for (let i = 0; i < 30; i++) { e.tick(); expect(e.state.staff.some(m => m.role === 'chef' && m.task !== 'idle')).toBe(false); }
      if (cookCourse(e)) cooked++;
    }
    for (let i = 0; i < 3000 && e.state.phase === 'service'; i++) e.tick();
    const report = e.state.history[e.state.history.length - 1]; expect(report.served).toBe(BANQUET_COURSES); expect(report.banquet).toBe(true);
    expect(evaluateStars(report, e.state.headline!, null, 9, 'banquet').stars).toBeGreaterThanOrEqual(1);
  });
  it('a banquet left alone cooks nothing and earns no star', () => {
    const e = banquet(); for (let i = 0; i < 6000 && e.state.phase === 'service'; i++) e.tick();
    const report = e.state.history[e.state.history.length - 1]; expect(report.served).toBe(0); expect(evaluateStars(report, e.state.headline!, null, 9, 'banquet').stars).toBe(0);
  });
  it('replays to one hash with the owner’s cooking in the log', () => {
    const start = createRestaurant(); legend(start); start.shift = 'banquet';
    const probe = banquet(); const log: Action[] = []; probe.onAction = a => { if (a.tick > 0) log.push(a); }; cookCourse(probe); cookCourse(probe);
    const a = runService(start, log, headline), b = runService(structuredClone(start), log, headline);
    if ('error' in a || 'error' in b) throw new Error('replay failed'); expect(a.hash).toBe(b.hash); expect(a.rejected).toBe(0); expect(a.report.served).toBeGreaterThanOrEqual(1);
  });
  it('the server opens it only on Sunday at tier 7, and keeps it apart from the dinner', async () => {
    const store = new FakeStore(), deps: Deps = { store, now: () => store.now }, alice: Player = { id: 't2_alice', name: 'alice' };
    store.now = Date.UTC(2026, 11, 9, 12); // a Wednesday
    const park = (tier: number): Promise<void> => store.set(keys.park(alice.id), JSON.stringify({ rev: 1, state: { ...createRestaurant(), tier, expanded: true, welcomed: true, cash: 5000 } })).then(() => undefined);
    await park(7); let t = await getToday(deps, alice); if ('error' in t) throw new Error(t.error);
    expect(await openService(deps, alice, t.value.rev, [{ tick: 0, kind: 'shift', shift: 'banquet' }])).toMatchObject({ ok: false, error: expect.stringMatching(/Sundays/) });
    store.now = Date.UTC(2026, 11, 6, 12); await park(7); t = await getToday(deps, alice); if ('error' in t) throw new Error(t.error);
    const opened = await openService(deps, alice, t.value.rev, [{ tick: 0, kind: 'shift', shift: 'banquet' }]); if ('error' in opened) throw new Error(opened.error);
    expect(opened.value.snapshot.shift).toBe('banquet');
    const locked = await lockService(deps, alice, SUNDAY, [], 'banquet'); if ('error' in locked) throw new Error(locked.error);
    expect(await store.hGet(keys.runs(SUNDAY, 'banquet'), alice.id)).toBeTruthy(); expect(await store.hGet(keys.runs(SUNDAY), alice.id)).toBeUndefined();
    // A banquet replaces dinner, so its result can be posted and the door opens after it.
    expect(await commentPreview(deps, alice, '')).toMatchObject({ ok: true }); expect(await setDoor(deps, alice, true, true)).toMatchObject({ ok: true });
  });
});
