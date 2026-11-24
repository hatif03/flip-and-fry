import { beforeEach, describe, expect, it } from 'vitest';
import type { Action } from '@/management/actions';
import { RestaurantEngine } from '@/management/engine';
import { createDailyHeadline } from '@/management/daily-headline';
import { createDailyChallenges } from '@/management/daily-challenges';
import { applyPlanning, runService } from '@/management/replay';
import { evaluateStars, goalText } from '@/management/stars';
import { LEVEL_XP, levelFor } from '@/management/crops';
import { levelUnlocks } from '@/management/road-ahead';
import { TIERS, goalScale, openingReserve, scaled, tierOf, tierRefusal } from '@/management/tiers';
import { createRestaurant, type RestaurantState } from '@/management/types';
import { getToday, keys, lifetimeStars, loadPark, lockService, openService, settleUpgrades, type Deps, type Player } from '@/server/core/game';
import { getWorld, startTier, upgrade } from '@/server/core/world';
import { loadWorld, saveWorld } from '@/server/core/worldstore';
import { FakeStore } from './fake-store';

const ok = (r: ReturnType<typeof runService>) => { if ('error' in r) throw new Error(r.error); return r; };
const at = (tier: number, extra: Partial<RestaurantState> = {}): RestaurantState => ({ ...createRestaurant(), expanded: tier >= 2, ...(tier >= 3 ? { tier } : {}), ...extra });

describe('tiers in the night (P6)', () => {
  it('an old save is tier 1, or tier 2 with the terrace; tiers 1 and 2 change nothing', () => {
    expect(tierOf(createRestaurant())).toBe(1); expect(tierOf(at(2))).toBe(2); expect(tierOf(at(5))).toBe(5);
    expect(goalScale(at(1))).toBe(1); expect(goalScale(at(2))).toBe(1); expect(TIERS[0].gap).toBe(1); expect(TIERS[1].gap).toBe(1);
    expect('tier' in at(2)).toBe(false);
    expect(scaled(7, 1)).toBe(7); expect(scaled(6, 1.5)).toBe(9);
  });
  it('a bigger tier has bigger goals and challenges, never a higher rating line', () => {
    expect(goalText('quiet', 9, 'dinner', goalScale(at(3)))).toBe(`Serve ${scaled(6, goalScale(at(3)))} guests and finish in profit`);
    expect(goalText('rain', 9, 'dinner', 1.8)).toBe('Finish with a rating of 4.0 or better');
    const h = { id: 'quiet' as const, date: '2026-12-09', seed: 1, walkouts: 0, dirtyAtClose: 0, closed: true }, report = { served: 7, profit: 50, rating: 4, missed: 0, challenges: [] } as never;
    expect(evaluateStars(report, h, null, 9).goal).toBe(true); expect(evaluateStars(report, h, null, 9, 'dinner', 0, 1.5).goal).toBe(false);
    const headline = createDailyHeadline('2026-12-09'), challengesAt = (s: RestaurantState) => createDailyChallenges({ ...s, headline: { id: headline.id, date: headline.date, seed: headline.seed, walkouts: 0, dirtyAtClose: 0, closed: false } });
    const small = challengesAt(at(2)), big = challengesAt(at(4));
    big.forEach((c, i) => { expect(c.target).toBe(scaled(small[i].target, goalScale(at(4)))); expect(c.reward).toBe(scaled(small[i].reward, goalScale(at(4)))); });
  });
  it('a bigger tier is a busier night, and its night replays to the same hash', () => {
    const date = '2026-12-09', headline = createDailyHeadline(date);
    const two = ok(runService(at(2), [], headline)), four = ok(runService(at(4), [], headline));
    expect(four.state.night.arrivals).toBeGreaterThan(two.state.night.arrivals);
    expect(ok(runService(at(4), [], headline)).hash).toBe(four.hash);
  });
  it('the staff cap grows with the tier', () => {
    const hire: Action = { tick: 0, kind: 'hire', role: 'server' }, four = Array.from({ length: 4 }, () => hire), cash = { cash: 5000 };
    expect('error' in applyPlanning(at(2, cash), four)).toBe(false); // 2 + 4 = 6
    expect('error' in applyPlanning(at(2, cash), [...four, hire])).toBe(true);
    expect('error' in applyPlanning(at(3, cash), [...four, hire])).toBe(false); // the Bistro holds 7
    const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state = structuredClone(at(2, { cash: 5000, staff: at(2).staff })); for (let i = 0; i < 4; i++) e.hire('chef');
    expect(e.hire('server')).toMatch(/room for 6/);
  });
  it('levels go to 20, and the levels that tiers need say so on the road ahead', () => {
    expect(LEVEL_XP).toHaveLength(20); expect(levelFor(17800)).toBe(20); expect(levelFor(17799)).toBe(19);
    for (const t of TIERS.slice(2)) expect(levelUnlocks(t.needs.level)).toContain(`the ${t.name} project`);
  });
  it('a project needs the level, the stars and the cost plus a night’s reserve', () => {
    const s = at(2, { cash: 10000 });
    expect(tierRefusal(at(1, { cash: 99999 }), 20, 999)).toMatch(/east terrace/);
    expect(tierRefusal(s, 5, 999)).toMatch(/level 6/); expect(tierRefusal(s, 6, 24)).toMatch(/25 stars/);
    expect(tierRefusal({ ...s, cash: 1800 }, 6, 25)).toMatch(/must stay/); expect(tierRefusal({ ...s, cash: 1800 + openingReserve(s) }, 6, 25)).toBeNull();
    expect(tierRefusal(at(7, { cash: 1e6 }), 20, 999)).toMatch(/Legend/);
  });
});

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
const rev = async (): Promise<number> => { const p = await loadPark(deps, alice); if ('status' in p) throw new Error(p.error); return p.rev; };
async function setPark(change: (s: RestaurantState) => void): Promise<void> { const p = await loadPark(deps, alice); if ('status' in p) throw new Error(p.error); change(p.state); await store.set(keys.park(alice.id), JSON.stringify({ rev: p.rev + 1, state: p.state })); }

describe('lifetime verified stars (P4)', () => {
  it('the lock adds only what a result gains, and nothing else writes them', async () => {
    const play = async () => { const t = good(await getToday(deps, alice)), o = good(await openService(deps, alice, t.rev, [])); return good(await lockService(deps, alice, o.date, [])); };
    const first = await play(); expect(await lifetimeStars(store, alice.id)).toBe(first.stars.stars);
    const again = await play(); // a replay of the same day only counts when it is better, and then only the difference
    expect(await lifetimeStars(store, alice.id)).toBe(Math.max(first.stars.stars, again.stars.stars));
    expect(good(await getWorld(deps, alice)).tier?.stars).toBe(await lifetimeStars(store, alice.id));
  });
});

describe('tier projects (P7)', () => {
  const ready = async (): Promise<void> => {
    await setPark(s => { s.expanded = true; s.cash = 5000; });
    const w = await loadWorld(store, alice.id); w.xp = LEVEL_XP[5]; await saveWorld(store, alice.id, w, store.now); // level 6
    await store.set(keys.stars(alice.id), '25');
  };
  it('is refused without the needs, then runs on the server clock and lands at the next planning', async () => {
    await setPark(s => { s.expanded = true; s.cash = 5000; });
    expect(await startTier(deps, alice, await rev())).toMatchObject({ ok: false, error: expect.stringMatching(/level 6/) });
    await ready();
    const started = good(await startTier(deps, alice, await rev()));
    expect(started.park.cash).toBe(5000 - TIERS[2].cost); expect(started.tier?.project?.tier).toBe(3);
    expect(await startTier(deps, alice, await rev())).toMatchObject({ ok: false });
    store.now += TIERS[2].hours * 3600_000 - 1000;
    expect(good(await getToday(deps, alice)).park.tier).toBeUndefined();
    store.now += 2000;
    const today = good(await getToday(deps, alice)); expect(today.park.tier).toBe(3);
    expect(good(await getWorld(deps, alice)).tier?.project).toBeNull();
  });
  it('is never written while a service is open', async () => {
    await ready(); good(await startTier(deps, alice, await rev()));
    store.now += TIERS[2].hours * 3600_000 - 5 * 60_000; // the doors open five minutes before the project is done
    good(await openService(deps, alice, await rev(), []));
    store.now += 6 * 60_000;
    const p = await loadPark(deps, alice); if ('status' in p) throw new Error(p.error);
    expect((await settleUpgrades(deps, alice, p)).state.tier).toBeUndefined();
  });
  it('takes a builder, and a level-4 station needs the Bistro', async () => {
    await ready(); const park = (await loadPark(deps, alice) as { state: RestaurantState }).state, grill = park.furniture.find(f => f.kind === 'grill')!.id, prep = park.furniture.find(f => f.kind === 'prep')!.id;
    good(await startTier(deps, alice, await rev()));
    good(await upgrade(deps, alice, await rev(), grill)); // level 6 has two builders: the project takes one
    expect(await upgrade(deps, alice, await rev(), prep)).toMatchObject({ ok: false, error: expect.stringMatching(/busy/) });
    const w0 = await loadWorld(store, alice.id); w0.jobs = []; await saveWorld(store, alice.id, w0, store.now);
    await setPark(s => { s.levels[String(grill)] = 3; delete s.tier; });
    const w = await loadWorld(store, alice.id); delete w.project; w.xp = LEVEL_XP[9]; await saveWorld(store, alice.id, w, store.now);
    expect(await upgrade(deps, alice, await rev(), grill)).toMatchObject({ ok: false, error: expect.stringMatching(/bigger restaurant/) });
    await setPark(s => { s.tier = 3; s.cash = 5000; });
    good(await upgrade(deps, alice, await rev(), grill));
  });
});
