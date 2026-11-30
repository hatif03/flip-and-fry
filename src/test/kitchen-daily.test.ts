import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenEngine } from '@/game/engine';
import { FIXED_BASIS, GhostRace, STEP, dailyLevel, kitchenStateHash, replayKitchen } from '@/game/kitchen-replay';
import { pilotLog } from '@/game/kitchen-pilot';
import { createDailyHeadline } from '@/management/daily-headline';
import type { PlayerInput } from '@/game/types';

/** V2: a live Daily Kitchen run records a log that replays to exactly the shift the player played. */
const storage = new Map<string, string>();
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); });
const DATE = '2026-12-09';
export function liveDaily(seed: number, bonuses = false): KitchenEngine {
  const g = new KitchenEngine(); g.setDay(DATE, createDailyHeadline(DATE).id);
  if (bonuses) { g.house = { grill: 3, prep: 3, tier: 7 }; g.tools = { knife: 3, fire: 3, rhythm: 3, charm: 3 }; g.garden = ['lettuce', 'tomato']; g.sous = 'Sage'; }
  g.startDaily(dailyLevel(DATE)); let r = seed;
  const rnd = (): number => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  let input: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
  for (let tick = 0; tick < 4000 && g.state.phase === 'playing'; tick++) {
    if (tick % 7 === 0) input = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, pick: rnd() < .3, work: rnd() < .4, dash: rnd() < .05 }; // analog, as a real stick gives
    g.update(STEP, [input, input], FIXED_BASIS); input = { ...input, pick: false, dash: false };
  }
  return g;
}
describe('the Daily Kitchen', () => {
  it('the live run and the replay of its log are the same shift: same score, same final state', () => {
    for (const seed of [1, 2, 3]) {
      const g = liveDaily(seed), log = g.lastLog!; expect(g.state.results?.daily).toBe(true); expect(log.level).toBe(dailyLevel(DATE)); expect(log.headline).toBe(createDailyHeadline(DATE).id);
      const r = replayKitchen(log); if ('error' in r) throw new Error(r.error); expect(r.score).toBe(g.state.results!.score); expect(r.hash).toBe(kitchenStateHash(g));
    }
  });
  it('plays plain for everyone: the restaurant\'s bonuses are set aside for the run and come back after', () => {
    const g = liveDaily(4, true); const r = replayKitchen(g.lastLog!); if ('error' in r) throw new Error(r.error); expect(r.score).toBe(g.state.results!.score);
    expect(g.house.grill).toBe(3); expect(g.sous).toBe('Sage'); expect(g.tools.knife).toBe(3);
  });
  it('a practice or another shift started instead abandons the recording', () => {
    const g = new KitchenEngine(); g.setDay(DATE, null); g.startDaily(0); expect(g.recording).not.toBeNull(); g.start(true); expect(g.recording).toBeNull(); expect(g.lastLog?.steps.length).toBe(0);
  });
  it('watching a run plays it in your kitchen to the same score, and saves nothing (V3)', () => {
    const { log, score } = pilotLog(dailyLevel(DATE), DATE, createDailyHeadline(DATE).id), g = new KitchenEngine(), before = JSON.stringify(g.state.progress);
    g.watch(log, 'alice'); for (let i = 0; i < 4000 && g.state.phase === 'playing'; i++) g.update(STEP, [], FIXED_BASIS);
    expect(g.state.results).toMatchObject({ score, watched: true, newBest: false }); expect(JSON.stringify(g.state.progress)).toBe(before); expect(g.state.day?.best.some(b => b > 0) ?? false).toBe(false);
  });
  it('a race steps the ghost beside your run, in lockstep', () => {
    const { log, score } = pilotLog(dailyLevel(DATE), DATE, createDailyHeadline(DATE).id), g = new KitchenEngine(); g.setDay(DATE, createDailyHeadline(DATE).id);
    g.startDaily(dailyLevel(DATE), new GhostRace(log, 'alice')); for (let i = 0; i < 4000 && g.state.phase === 'playing'; i++) g.update(STEP, [], FIXED_BASIS);
    expect(g.race?.score).toBe(score); expect(g.state.results?.daily).toBe(true);
  });
});
