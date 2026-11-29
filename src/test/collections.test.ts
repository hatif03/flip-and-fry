import { beforeEach, describe, expect, it } from 'vitest';
import { floorPolicy, playWithHelper } from '@/management/bots';
import { createDailyHeadline } from '@/management/daily-headline';
import { applyPlanning, runService } from '@/management/replay';
import { MASTERY_AT, masteryLevel, signaturesOf, withKitchen } from '@/management/mastery';
import { hasRoom, queueMax } from '@/management/tiers';
import { SPECIES, comfort, createRestaurant, type RestaurantState } from '@/management/types';
import { PORTRAIT_COMFORT, nextBeat, storyOf } from '@/management/album';
import { getToday, keys, loadMastery, lockService, openService, type Deps, type Player } from '@/server/core/game';
import { getWorld } from '@/server/core/world';
import { saveArcade } from '@/server/core/arcade';
import { emptyArcade } from '@/game/arcade-save';
import { FakeStore } from './fake-store';

const at = (tier: number): RestaurantState => ({ ...createRestaurant(), expanded: tier >= 2, ...(tier >= 3 ? { tier } : {}) });

describe('the Lounge (P9)', () => {
  it('comes with the Bistro: two more places at the door', () => {
    expect(hasRoom(at(2), 'lounge')).toBe(false); expect(queueMax(at(2))).toBe(4);
    expect(hasRoom(at(3), 'lounge')).toBe(true); expect(queueMax(at(3))).toBe(6);
  });
});

describe('the recipe book (P16) and the kitchen shortcut (K4)', () => {
  it('mastery has three lines and a signature at the third', () => {
    expect([0, 9, 10, 29, 30, 74, 75].map(masteryLevel)).toEqual([0, 0, 1, 1, 2, 2, 3]);
    expect(signaturesOf({ salad: 80, burger: 74, soup: 75 })).toEqual(['salad', 'soup']);
  });
  it('two kitchen stars give a dish its first star once, and never more', () => {
    const two = { solo: [300, 0, 0], coop: [0, 0, 0] }, one = { solo: [180, 0, 0], coop: [0, 0, 0] };
    expect(withKitchen({}, one).salad).toBeUndefined(); expect(withKitchen({}, two).salad).toBe(MASTERY_AT[0]);
    expect(withKitchen({ salad: 40 }, two).salad).toBe(40); expect(withKitchen({}, two).burger).toBeUndefined();
  });
  it('a signature dish tips more, and the night still replays to one hash', () => {
    const date = '2026-12-09', headline = createDailyHeadline(date), plain = createRestaurant(), signed: RestaurantState = { ...plain, signatures: ['salad', 'burger'] };
    const a = runService(plain, [], headline), b = runService(signed, [], headline);
    if ('error' in a || 'error' in b) throw new Error('replay failed');
    expect(b.report.tips).toBeGreaterThan(a.report.tips); expect('signatures' in a.state).toBe(false);
    const again = runService(signed, [], headline); if ('error' in again) throw new Error(again.error); expect(again.hash).toBe(b.hash);
  });
});

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
async function playNight(): Promise<{ perfect: number }> {
  const t = good(await getToday(deps, alice)), o = good(await openService(deps, alice, t.rev, []));
  const played = playWithHelper({ name: 'owner', actions: [] }, o.date, o.snapshot, floorPolicy), owner = played.actions.filter(a => a.tick > 0);
  const replay = runService(o.snapshot, owner, createDailyHeadline(o.date)); if ('error' in replay) throw new Error(replay.error);
  good(await lockService(deps, alice, o.date, owner));
  return { perfect: Object.values(replay.perfect).reduce((n, x) => n + (x ?? 0), 0) };
}

describe('the recipe book on the server', () => {
  it('the first result of a service adds its perfect plates; a replay of it adds nothing', async () => {
    const first = await playNight(); expect(first.perfect).toBeGreaterThan(0);
    const after = await loadMastery(store, alice.id), total = Object.values(after).reduce((n, x) => n + (x ?? 0), 0);
    expect(total).toBe(first.perfect);
    await playNight();
    expect(Object.values(await loadMastery(store, alice.id)).reduce((n, x) => n + (x ?? 0), 0)).toBe(total);
    expect(good(await getWorld(deps, alice)).mastery).toEqual(after);
  });
  it('a dish that reaches mastery 3 is a signature in the saved restaurant', async () => {
    await store.hSet(keys.mastery(alice.id), { salad: String(MASTERY_AT[2] - 1), burger: String(MASTERY_AT[2] - 1) });
    await playNight();
    const park = good(await getToday(deps, alice)).park;
    expect(park.signatures?.length).toBeGreaterThan(0);
  });
  it('the world view adds the kitchen shortcut from the stored kitchen save', async () => {
    await saveArcade(deps, alice, { ...emptyArcade(), progress: { solo: [300, 0, 0], coop: [0, 0, 0] } });
    expect(good(await getWorld(deps, alice)).mastery?.salad).toBe(MASTERY_AT[0]);
    expect(await loadMastery(store, alice.id)).toEqual({}); // a view, not a write
  });
});

describe('the private room (P12)', () => {
  const fine = (): RestaurantState => ({ ...createRestaurant(), expanded: true, tier: 5 });
  it('comes with Fine dining, holds two tables, and forgets a table that is sold', () => {
    expect('error' in applyPlanning(at(4), [{ tick: 0, kind: 'private', id: 3, on: true }])).toBe(true);
    const two = applyPlanning(fine(), [{ tick: 0, kind: 'private', id: 3, on: true }, { tick: 0, kind: 'private', id: 4, on: true }]);
    if ('error' in two) throw new Error(two.error); expect(two.state.privateTables).toEqual([3, 4]);
    expect('error' in applyPlanning(two.state, [{ tick: 0, kind: 'private', id: 5, on: true }])).toBe(true);
    const sold = applyPlanning(two.state, [{ tick: 0, kind: 'sell', id: 3 }, { tick: 0, kind: 'private', id: 4, on: false }]);
    if ('error' in sold) throw new Error(sold.error); expect('privateTables' in sold.state).toBe(false);
  });
  it('on a critic night (every guest a VIP) VIP tables tip more, and the night replays to one hash', () => {
    const date = '2026-12-11', headline = createDailyHeadline(date); expect(headline.id).toBe('critic');
    const vip: RestaurantState = { ...fine(), privateTables: [3, 4] };
    const a = runService(fine(), [], headline), b = runService(vip, [], headline), c = runService(vip, [], headline);
    if ('error' in a || 'error' in b || 'error' in c) throw new Error('replay failed');
    expect(b.report.tips).toBeGreaterThan(a.report.tips); expect(c.hash).toBe(b.hash);
  });
});

describe('the regulars’ album (P17)', () => {
  it('a story has five beats, and a told regular goes on the wall at closing for +2 atmosphere', () => {
    const r = { name: 'Maple' as const, species: SPECIES[0], dish: 'salad' as const, visits: 4, streak: 4 };
    expect(storyOf(r)).toHaveLength(4); expect(nextBeat(r)).toMatch(/portrait/); expect(nextBeat({ ...r, visits: 5 })).toBeNull();
    const first = runService(createRestaurant(), [], createDailyHeadline('2026-12-08')); if ('error' in first) throw new Error(first.error);
    const start: RestaurantState = { ...first.state, regulars: [{ ...r, visits: 5 }] };
    expect(comfort({ ...start, album: [{ name: 'Basil', species: SPECIES[1] }] })).toBe(comfort(start) + PORTRAIT_COMFORT);
    const night = runService(start, [], createDailyHeadline('2026-12-09')); if ('error' in night) throw new Error(night.error);
    expect(night.state.album?.map(a => a.name)).toEqual(['Maple']); expect(night.state.regulars.some(x => x.name === 'Maple')).toBe(false);
    expect('album' in (runService(createRestaurant(), [], createDailyHeadline('2026-12-09')) as { state: RestaurantState }).state).toBe(false);
  });
});
