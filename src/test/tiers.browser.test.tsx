import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { vi } from 'vitest';
import { Toaster } from '@/components/game/toast';
import { restaurant } from '@/management/engine';
import ManagementGame from '@/management/ManagementGame';
import { Session, type Http } from '@/client/session';
import { LEVEL_XP } from '@/management/crops';
import { TIERS } from '@/management/tiers';
import { getToday, keys, loadPark, type Deps, type Player } from '@/server/core/game';
import { getWorld, startTier } from '@/server/core/world';
import { loadWorld, saveWorld } from '@/server/core/worldstore';
import { FakeStore } from './fake-store';
import '@/index.css';

vi.mock('@/management/RestaurantScene', () => ({ default: () => <div data-testid="mock-scene" /> }));

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
function network(): Http {
  return async (method, path, raw) => {
    const body = raw === undefined ? undefined : JSON.parse(JSON.stringify(raw)) as { rev: number };
    const out = (r: { ok: true; value: unknown } | { ok: false; status: number; error: string; conflict?: boolean }) => 'error' in r ? { status: r.status, body: { type: 'error', error: r.error, conflict: r.conflict } } : { status: 200, body: r.value };
    if (method === 'GET' && path === '/api/today') return out(await getToday(deps, alice));
    if (method === 'GET' && path === '/api/world') return out(await getWorld(deps, alice));
    if (path === '/api/world/tier') return out(await startTier(deps, alice, body!.rev));
    return { status: 404, body: null };
  };
}
beforeEach(async () => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; restaurant.reset(); restaurant.remote = null; await page.viewport(360, 760); });
afterEach(() => { restaurant.remote = null; restaurant.autoRoll = true; });

describe('your restaurant in Goals (P7)', () => {
  it('shows what the next tier needs and puts a builder on it', async () => {
    const p = await loadPark(deps, alice); if ('status' in p) throw new Error(p.error);
    p.state.expanded = true; p.state.cash = 5000; await store.set(keys.park(alice.id), JSON.stringify({ rev: p.rev + 1, state: p.state }));
    const w = await loadWorld(store, alice.id); w.xp = LEVEL_XP[5]; await saveWorld(store, alice.id, w, store.now); await store.set(keys.stars(alice.id), '30');
    const session = new Session(restaurant, network(), { set: () => 0, clear: () => undefined }); expect(await session.start()).toBeNull(); session.tour.seen.add('skip');
    await restaurant.remote!.world!.load();
    const screen = await render(<><ManagementGame /><Toaster /></>);
    await screen.getByRole('button', { name: 'Goals', exact: true }).click();
    const card = screen.getByRole('region', { name: 'Your restaurant' });
    await expect.element(card).toHaveTextContent('Café'); await expect.element(card).toHaveTextContent('Stars from your nights');
    await card.getByRole('button', { name: /Build the Bistro/ }).click();
    await expect.element(card).toHaveTextContent('turning it into a Bistro');
    expect(restaurant.state.cash).toBe(5000 - TIERS[2].cost);
  });
});
