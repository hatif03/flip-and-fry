import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { vi } from 'vitest';
import { Toaster } from '@/components/game/toast';
import { restaurant } from '@/management/engine';
import ManagementGame from '@/management/ManagementGame';
import { ChefSkills, KitchenReward } from '@/management/ChefSkills';
import { Session, type Http } from '@/client/session';
import { emptyArcade } from '@/game/arcade-save';
import { getToday, type Deps, type Player } from '@/server/core/game';
import { saveArcade } from '@/server/core/arcade';
import { claimGig, getWorld, setSkills } from '@/server/core/world';
import { FakeStore } from './fake-store';
import '@/index.css';

vi.mock('@/management/RestaurantScene', () => ({ default: () => <div data-testid="mock-scene" /> }));

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
function network(): Http {
  return async (method, path, raw) => {
    const body = raw === undefined ? undefined : JSON.parse(JSON.stringify(raw)) as { rev: number; skills?: unknown };
    const out = (r: { ok: true; value: unknown } | { ok: false; status: number; error: string; conflict?: boolean }) => 'error' in r ? { status: r.status, body: { type: 'error', error: r.error, conflict: r.conflict } } : { status: 200, body: r.value };
    if (method === 'GET' && path === '/api/today') return out(await getToday(deps, alice));
    if (method === 'GET' && path === '/api/world') return out(await getWorld(deps, alice));
    if (path === '/api/world/skills') return out(await setSkills(deps, alice, body!.rev, body!.skills));
    if (path === '/api/world/gig') return out(await claimGig(deps, alice, body!.rev));
    return { status: 404, body: null };
  };
}
async function start(): Promise<Session> {
  const session = new Session(restaurant, network(), { set: () => 0, clear: () => undefined }); expect(await session.start()).toBeNull(); session.tour.seen.add('skip');
  await restaurant.remote!.world!.load(); return session;
}
beforeEach(async () => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; restaurant.reset(); restaurant.remote = null; await page.viewport(360, 760); });
afterEach(() => { restaurant.remote = null; restaurant.autoRoll = true; });

describe('chef skills in Team (K1)', () => {
  it('spends kitchen stars as ranks and shows them as stars', async () => {
    await saveArcade(deps, alice, { ...emptyArcade(), progress: { solo: [300, 0, 0], coop: [0, 0, 0] } }); // two stars
    await start();
    const screen = await render(<><ManagementGame /><Toaster /></>);
    await screen.getByRole('button', { name: 'Team', exact: true }).click();
    const card = screen.getByRole('region', { name: 'Chef skills' });
    await expect.element(card).toHaveTextContent('2 to spend');
    await card.getByRole('button', { name: 'Raise Knife' }).click(); await card.getByRole('button', { name: 'Raise Knife' }).click();
    await expect.element(card.getByRole('button', { name: 'Raise Fire' })).toBeDisabled(); // no points left
    await card.getByRole('button', { name: 'Keep these skills' }).click();
    await expect.poll(() => restaurant.state.skills).toEqual({ knife: 2 });
    await expect.element(card.getByLabelText('rank 2 of 3').first()).toBeVisible();
  });
  it('is not shown in the browser game', async () => {
    const screen = await render(<ChefSkills />);
    expect(screen.container.textContent).toBe('');
  });
});

describe('the kitchen result for the restaurant (K8)', () => {
  it('says what a shift gave, and collects the catering gig', async () => {
    await start();
    const gig = restaurant.remote!.world!.peek!()!.view.kitchen!.gig, best = [0, 0, 0]; best[gig.level] = gig.target;
    await saveArcade(deps, alice, { ...emptyArcade(), progress: { solo: [0, 0, 0], coop: [0, 0, 0] }, day: { date: '2026-12-09', best } }); // the record, not the bests: the gig stays today's shift
    const cash = restaurant.state.cash;
    const screen = await render(<><KitchenReward result={{ score: gig.target, orderPoints: gig.target, tips: 0, penalties: 0, served: 3, missed: 0, stars: 1, gained: 1, level: gig.level, mode: 'solo', newBest: true, unlocked: false }} /><Toaster /></>);
    await expect.element(screen.getByText(/\+1 skill point/)).toBeVisible();
    await screen.getByRole('button', { name: 'Collect' }).click();
    await expect.element(screen.getByText(/Catering paid/)).toBeVisible();
    expect(restaurant.state.cash).toBe(cash + gig.cash);
  });
});
