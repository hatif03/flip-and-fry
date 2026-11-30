import { beforeEach, describe, expect, it } from 'vitest';
import { FESTIVAL_DISHES, FESTIVAL_GOAL, FESTIVAL_XP, festivalDish } from '@/management/festival';
import { addFestival, festivalView } from '@/server/core/festival';
import { BLOCK_KEY, PARTY_TIERS, addPartyStars, blockLevel, partyReward, partyView } from '@/server/core/block';
import { getToday, lockService, openService, type Deps, type Player } from '@/server/core/game';
import { claimParty, getWorld } from '@/server/core/world';
import { loadWorld } from '@/server/core/worldstore';
import { shiftDate } from '@/management/daily-headline';
import { FakeStore } from './fake-store';

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };

describe('the food festival (P20)', () => {
  it('features one starter dish a week, the same all week, and rotates', () => {
    expect(festivalDish('2026-12-07')).toBe(festivalDish('2026-12-13')); expect(festivalDish('2026-12-14')).not.toBe(festivalDish('2026-12-13'));
    expect(new Set(Array.from({ length: 5 }, (_, i) => festivalDish(shiftDate('2026-12-07', i * 7)))).size).toBe(FESTIVAL_DISHES.length);
  });
  it('counts only the featured dish, and pays the goal’s XP once a week', async () => {
    const dish = festivalDish('2026-12-09'), other = FESTIVAL_DISHES.find(d => d !== dish)!;
    await addFestival(store, alice.id, '2026-12-09', { [other]: 9 }, store.now);
    expect((await festivalView(store, alice.id, '2026-12-09')).mine).toBe(0);
    await addFestival(store, alice.id, '2026-12-09', { [dish]: FESTIVAL_GOAL - 1 }, store.now); expect((await loadWorld(store, alice.id)).xp).toBe(0);
    await addFestival(store, alice.id, '2026-12-09', { [dish]: 3 }, store.now); expect((await loadWorld(store, alice.id)).xp).toBe(FESTIVAL_XP);
    await addFestival(store, alice.id, '2026-12-10', { [dish]: 5 }, store.now); expect((await loadWorld(store, alice.id)).xp).toBe(FESTIVAL_XP);
    const view = await festivalView(store, alice.id, '2026-12-10'); expect(view.done).toBe(true); expect(view.total).toBe(FESTIVAL_GOAL + 7);
    expect(good(await getWorld(deps, alice)).festivals).toBe(1);
  });
  it('the lock adds a verified night’s serves from its first result only', async () => {
    const play = async () => { const t = good(await getToday(deps, alice)), o = good(await openService(deps, alice, t.rev, [])); good(await lockService(deps, alice, o.date, [])); };
    await play(); const first = (await festivalView(store, alice.id, '2026-12-09')).mine;
    await play(); expect((await festivalView(store, alice.id, '2026-12-09')).mine).toBe(first);
  });
});

describe('the block level (P22)', () => {
  it('rises with every party tier reached and makes the gifts bigger', async () => {
    expect((await blockLevel(store)).level).toBe(1);
    await addPartyStars(store, '2026-12-09', alice.id, PARTY_TIERS[2].at); // three tiers at once
    expect(await store.hGet(BLOCK_KEY, 'xp')).toBe('3'); expect((await blockLevel(store)).level).toBe(2);
    expect((await partyView(store, '2026-12-09', alice.id)).tiers[0].reward).toBe(partyReward(PARTY_TIERS[0].reward, 2));
    expect(partyReward(100, 1)).toBe(100); expect(partyReward(100, 2)).toBe(110); expect(partyReward(100, 99)).toBe(150);
    const t = good(await getToday(deps, alice)), cash = t.park.cash;
    expect(good(await claimParty(deps, alice, t.rev, 0)).park.cash).toBe(cash + partyReward(PARTY_TIERS[0].reward, 2));
    await addPartyStars(store, '2026-12-10', alice.id, 5); expect(await store.hGet(BLOCK_KEY, 'xp')).toBe('3'); // no new tier
  });
});
