import { beforeEach, describe, expect, it } from 'vitest';
import { POINTS_PER_STEP, SEASON_STEPS, addSeason, seasonDaysLeft, seasonFor, seasonId, seasonStep, seasonTitle } from '@/management/season';
import { getToday, lockService, openService, type Deps, type Player } from '@/server/core/game';
import { getWorld, plant } from '@/server/core/world';
import { loadWorld, saveWorld, withSeason } from '@/server/core/worldstore';
import { tasksFor, weekOf } from '@/management/round';
import { FakeStore } from './fake-store';

describe('the season track (P21)', () => {
  it('is four weeks long from Monday 30 November 2026, and a new season starts at zero', () => {
    expect(seasonId('2026-11-30')).toBe(1); expect(seasonId('2026-12-27')).toBe(1); expect(seasonId('2026-12-28')).toBe(2);
    expect(seasonDaysLeft('2026-11-30')).toBe(28); expect(seasonDaysLeft('2026-12-27')).toBe(1);
    const s = addSeason(undefined, '2026-12-01', 10); expect(s).toEqual({ id: 1, points: 10 });
    expect(seasonFor(s, '2026-12-28')).toEqual({ id: 2, points: 0 });
  });
  it('steps every six points to thirty, with titles at 10, 20 and 30', () => {
    expect(seasonStep({ id: 1, points: POINTS_PER_STEP * 10 - 1 })).toBe(9); expect(seasonTitle({ id: 1, points: POINTS_PER_STEP * 10 })).toBe('Season regular');
    expect(seasonStep({ id: 1, points: 9999 })).toBe(SEASON_STEPS); expect(seasonTitle({ id: 1, points: 9999 })).toBe('Season legend');
  });
  it('the finished track gives that season’s trophy once', () => {
    const w = withSeason({ layouts: [], xp: 0, plots: [], orders: { date: '', done: [] }, jobs: [], rushDate: '', crafts: [] }, '2026-12-09', POINTS_PER_STEP * SEASON_STEPS);
    expect(w.trophies).toEqual([1]); expect(withSeason(w, '2026-12-10', 5).trophies).toEqual([1]);
  });
});

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };

describe('the season on the server', () => {
  it('moves by the stars a verified result adds, never by a replay that did not beat it', async () => {
    const play = async () => { const t = good(await getToday(deps, alice)), o = good(await openService(deps, alice, t.rev, [])); return good(await lockService(deps, alice, o.date, [])); };
    const first = await play(); expect(good(await getWorld(deps, alice)).season?.points).toBe(first.stars.stars);
    const again = await play(); expect(good(await getWorld(deps, alice)).season?.points).toBe(Math.max(first.stars.stars, again.stars.stars));
  });
  it('a full daily round adds two points', async () => {
    // The first date from 9 December whose round asks for planting; its other two tasks are already done, so a planting finishes it.
    let day = 9; while (!tasksFor(`2026-12-${String(day).padStart(2, '0')}`, 1).some(t => t.kind === 'plant')) day++;
    const date = `2026-12-${String(day).padStart(2, '0')}`, tasks = tasksFor(date, 1); store.now = Date.UTC(2026, 11, day, 9);
    const w = await loadWorld(store, alice.id), rest = tasks.filter(t => t.kind !== 'plant');
    w.round = { date, level: 1, progress: Object.fromEntries(rest.map(t => [t.kind, t.target])), done: rest.map(t => t.kind), week: weekOf(date), full: 0, crate: false };
    const plantTask = tasks.find(t => t.kind === 'plant')!; w.round.progress.plant = plantTask.target - 1; await saveWorld(store, alice.id, w, store.now);
    const t = good(await getToday(deps, alice)); good(await plant(deps, alice, t.rev, 0, 'tomato'));
    expect(good(await getWorld(deps, alice)).season?.points).toBe(2);
  });
});
