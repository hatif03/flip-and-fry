import { beforeEach, describe, expect, it } from 'vitest';
import { getToday, keys, loadPark, lockService, openService, type Deps, type Player } from '@/server/core/game';
import { listShowcase, setDoor } from '@/server/core/doors';
import { SHOWCASE_KEY } from '@/server/core/showcase';
import type { RestaurantState } from '@/management/types';
import { FakeStore } from './fake-store';

const alice: Player = { id: 't2_alice', name: 'alice' }, bob: Player = { id: 't2_bob', name: 'bob' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
async function night(p: Player): Promise<void> { const t = good(await getToday(deps, p)), o = good(await openService(deps, p, t.rev, [])); good(await lockService(deps, p, o.date, [])); }

describe('the street showcase (P23)', () => {
  it('ranks by tier first, written only by the lock, and names a restaurant only while its door is open', async () => {
    expect((await listShowcase(deps, alice)).rows).toEqual([]);
    const park = await loadPark(deps, bob) as { rev: number; state: RestaurantState }; park.state.expanded = true; park.state.tier = 4; park.state.name = 'Bob Bistro';
    await store.set(keys.park(bob.id), JSON.stringify({ rev: park.rev + 1, state: park.state }));
    await night(alice); await night(bob);
    const rows = (await listShowcase(deps, alice)).rows;
    expect(rows.map(r => [r.tier, r.mine])).toEqual([[4, false], [1, true]]);
    expect(rows[0].name).toBeNull(); expect(rows[0].tierName).toBe('Restaurant');
    good(await setDoor(deps, bob, true, true));
    expect((await listShowcase(deps, alice)).rows[0].name).toBe('Bob Bistro');
    expect(await store.zRange(SHOWCASE_KEY, 0, -1)).toHaveLength(2);
  });
});
