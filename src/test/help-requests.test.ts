import { beforeEach, describe, expect, it } from 'vitest';
import { HELP_XP } from '@/management/crops';
import { keys, loadPark, openService, getToday, type Deps, type Player } from '@/server/core/game';
import { askHelp, collectHelp, getWorld, giveHelp } from '@/server/core/world';
import { helpToken } from '@/server/core/block';
import { loadWorld } from '@/server/core/worldstore';
import type { RestaurantState } from '@/management/types';
import { FakeStore } from './fake-store';

const alice: Player = { id: 't2_alice', name: 'alice' }, bob: Player = { id: 't2_bob', name: 'bob' }, cleo: Player = { id: 't2_cleo', name: 'cleo' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
const rev = async (p: Player): Promise<number> => { const park = await loadPark(deps, p); if ('status' in park) throw new Error(park.error); return park.rev; };
async function stock(p: Player, crop: string, n: number): Promise<void> { const park = await loadPark(deps, p) as { rev: number; state: RestaurantState }; park.state.pantry[crop] = n; await store.set(keys.park(p.id), JSON.stringify({ rev: park.rev + 1, state: park.state })); }

describe('help requests (P24)', () => {
  it('ask once a day; a neighbor sends one for XP; the asker collects it; nobody is named', async () => {
    good(await askHelp(deps, alice, await rev(alice), 'tomato'));
    expect('error' in await askHelp(deps, alice, await rev(alice), 'basil')).toBe(true);
    const seen = good(await getWorld(deps, bob)).block.help!;
    expect(seen.open).toEqual([{ id: helpToken(alice.id, '2026-12-09'), crop: 'tomato' }]); expect(JSON.stringify(seen)).not.toContain('alice');
    expect(good(await getWorld(deps, alice)).block.help!.open).toEqual([]); // not your own
    expect('error' in await giveHelp(deps, bob, await rev(bob), seen.open[0].id)).toBe(true); // bob has no tomatoes
    expect(good(await getWorld(deps, bob)).block.help!.gave).toBe(false); // a refused send is undone
    await stock(bob, 'tomato', 2);
    const xp = (await loadWorld(store, bob.id)).xp, sent = good(await giveHelp(deps, bob, await rev(bob), seen.open[0].id));
    expect(sent.park.pantry.tomato).toBe(1); expect((await loadWorld(store, bob.id)).xp).toBe(xp + HELP_XP);
    expect('error' in await giveHelp(deps, cleo, await rev(cleo), seen.open[0].id)).toBe(true); // filled once
    const before = (await loadPark(deps, alice) as { state: RestaurantState }).state.pantry.tomato ?? 0;
    expect(good(await collectHelp(deps, alice, await rev(alice))).park.pantry.tomato).toBe(before + 1);
    expect('error' in await collectHelp(deps, alice, await rev(alice))).toBe(true); // once
  });
  it('a giver helps once a day, and never with the doors open', async () => {
    good(await askHelp(deps, alice, await rev(alice), 'tomato')); good(await askHelp(deps, cleo, await rev(cleo), 'tomato'));
    await stock(bob, 'tomato', 5);
    const open = good(await getWorld(deps, bob)).block.help!.open;
    good(await giveHelp(deps, bob, await rev(bob), open[0].id));
    expect('error' in await giveHelp(deps, bob, await rev(bob), open[1].id)).toBe(true);
    const t = good(await getToday(deps, alice)); good(await openService(deps, alice, t.rev, []));
    expect('error' in await collectHelp(deps, alice, await rev(alice))).toBe(true);
  });
});
