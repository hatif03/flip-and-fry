import { beforeEach, describe, expect, it } from 'vitest';
import { pilotLog } from '@/game/kitchen-pilot';
import { GhostRace, dailyLevel, replayKitchen, type KitchenLog } from '@/game/kitchen-replay';
import { createDailyHeadline } from '@/management/daily-headline';
import { KITCHEN_PARTY_MAX, dailyBoard, dailyGhost, submitDaily } from '@/server/core/kitchen-daily';
import { partyView } from '@/server/core/block';
import { targets } from '@/game/config';
import type { Deps, Player } from '@/server/core/game';
import { FakeStore } from './fake-store';

/** V2: the server replays a Daily Kitchen log, rejects a forged one, and its board holds only replayed scores. */
const alice: Player = { id: 't2_alice', name: 'alice' }, bob: Player = { id: 't2_bob', name: 'bob' };
let store: FakeStore, deps: Deps;
const at = (date: string): number => Date.parse(`${date}T15:00:00Z`);
const today = (date: string): KitchenLog => pilotLog(dailyLevel(date), date, createDailyHeadline(date).id).log;
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
beforeEach(() => { store = new FakeStore(); store.now = at('2026-12-09'); deps = { store, now: () => store.now }; });

describe('the Daily Kitchen on the server', () => {
  it('replays a run to the same score the player played, and puts it on the board', async () => {
    const log = today('2026-12-09'), played = replayKitchen(log); if ('error' in played) throw new Error(played.error);
    const r = good(await submitDaily(deps, alice, { log, score: 99999 })); // a claimed score is ignored
    expect(r.score).toBe(played.score); expect(r.score).toBeGreaterThan(0); expect(r.top).toEqual([{ name: 'alice', score: played.score }]); expect([r.rank, r.streak]).toEqual([1, 1]);
  });
  it('rejects a forged or wrong log: bad shape, another day, another shift, another headline, or out-of-order steps', async () => {
    const log = today('2026-12-09');
    expect(await submitDaily(deps, alice, { log: { ...log, steps: [[9, 0, 0], [3, 0, 0]] } })).toMatchObject({ ok: false, status: 400 });
    expect(await submitDaily(deps, alice, { log: { ...log, date: '2026-12-08' } })).toMatchObject({ ok: false, status: 409 });
    expect(await submitDaily(deps, alice, { log: { ...log, level: (log.level + 1) % 3 } })).toMatchObject({ ok: false, status: 409 });
    expect(await submitDaily(deps, alice, { log: { ...log, headline: log.headline === 'rush' ? 'rain' : 'rush' } })).toMatchObject({ ok: false, status: 409 });
    expect(await submitDaily(deps, alice, { score: 5000 })).toMatchObject({ ok: false, status: 400 });
    expect(good(await dailyBoard(deps, alice)).top).toEqual([]);
  });
  it('the board keeps each player\'s best replayed run, in order', async () => {
    const log = today('2026-12-09'), idle: KitchenLog = { ...log, steps: [] };
    const low = good(await submitDaily(deps, bob, { log: idle })), high = good(await submitDaily(deps, alice, { log }));
    good(await submitDaily(deps, alice, { log: idle })); // a worse run never lowers the best
    const b = good(await dailyBoard(deps, bob)); expect(b.top.map(t => t.name)).toEqual(['alice', 'bob']); expect(b.top[0].score).toBe(high.score); expect(b.mine).toBe(low.score); expect(b.rank).toBe(2);
  });
  it('a streak counts the days in a row with a replayed run, and starts again after a gap', async () => {
    good(await submitDaily(deps, alice, { log: today('2026-12-09') }));
    store.now = at('2026-12-10'); expect(good(await submitDaily(deps, alice, { log: today('2026-12-10') })).streak).toBe(2);
    store.now = at('2026-12-12'); expect(good(await dailyBoard(deps, alice)).streak).toBe(0); expect(good(await submitDaily(deps, alice, { log: today('2026-12-12') })).streak).toBe(1);
  });
  it('a ghost is the run behind a best: it replays to the stored score, for the top run or a named player (V3)', async () => {
    expect(await dailyGhost(deps)).toMatchObject({ ok: false, status: 409 });
    const log = today('2026-12-09'), best = good(await submitDaily(deps, alice, { log })); good(await submitDaily(deps, bob, { log: { ...log, steps: [] } }));
    const top = good(await dailyGhost(deps)); expect(top.name).toBe('alice'); expect(top.score).toBe(best.score);
    const again = replayKitchen(top.log); if ('error' in again) throw new Error(again.error); expect(again.score).toBe(top.score);
    const race = new GhostRace(top.log as KitchenLog, top.name); for (let i = 0; i < 4000; i++) race.step(); expect(race.score).toBe(top.score);
    expect(good(await dailyGhost(deps, 'BOB')).name).toBe('bob'); expect(await dailyGhost(deps, 'carol')).toMatchObject({ ok: false, status: 409 });
  });
  it('the stars of a run count for the block party, only above your best today, at most three a day (V5)', async () => {
    const log = today('2026-12-09'), first = good(await submitDaily(deps, alice, { log }));
    expect(first.party).toBe(Math.min(KITCHEN_PARTY_MAX, first.stars)); expect((await partyView(store, '2026-12-09', alice.id)).mine).toBe(first.party);
    const again = good(await submitDaily(deps, alice, { log })); expect(again.party).toBe(0); // the same run twice counts once
    expect((await partyView(store, '2026-12-09', alice.id)).mine).toBeLessThanOrEqual(KITCHEN_PARTY_MAX);
    expect(targets(log.level, 'solo')).toHaveLength(3); // three stars a shift is the most a day can add
  });
});
