import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenEngine } from '../game/engine';
import { RECIPES } from '../game/config';
import { CRATE_PLATES, CRATE_SECONDS, FLICKER_SECONDS, HAZARDS, MOP_SECONDS, SPILL_AT, VIP_POINTS, hazardSummary } from '../game/hazards';
import type { PlayerInput, SoundEvent } from '../game/types';

/** X4: each hazard has a cue (a sound and a line), a counter and a rule. */
let game: KitchenEngine, sounds: SoundEvent[];
const none: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
const storage = new Map<string, string>();
const tick = (seconds: number, input: PlayerInput = none): void => { for (let i = 0; i < Math.ceil(seconds / .02); i++) game.update(.02, [input, none]); };
const until = (at: number): void => tick(Math.max(0, at - game.state.elapsed) + .05);
const shift = (level: number): void => { game.select(level, 'solo'); game.state.progress.solo = [9999, 9999, 9999]; game.select(level, 'solo'); game.start(); sounds = []; game.onSound = e => sounds.push(e); };
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); game = new KitchenEngine(); });

describe('kitchen hazards', () => {
  it('come on a fixed timetable, the same for everyone, and never in practice', () => {
    expect(HAZARDS.map(p => p.length)).toEqual([2, 4, 5]); for (const plan of HAZARDS) expect(plan.every((h, i) => i === 0 || h.at > plan[i - 1].at)).toBe(true);
    game.start(true); tick(60); expect(game.state.stations.some(s => s.item?.kind === 'crate')).toBe(false); expect(game.state.hazardNext).toBe(0);
  });
  it('a spill slows the walk, and holding Work in it mops it for the counter', () => {
    shift(1); until(35); expect(game.state.spill).not.toBeNull(); expect(sounds).toContain('spill');
    const chef = game.state.chefs[0]; Object.assign(chef, { x: SPILL_AT.x, z: SPILL_AT.z - .7 }); const z0 = chef.z; tick(.1, { ...none, y: -1 }); const wet = Math.abs(chef.z - z0);
    Object.assign(chef, { x: -4.6, z: -1 }); const dryZ = chef.z; tick(.1, { ...none, y: -1 }); expect(wet).toBeLessThan(Math.abs(chef.z - dryZ) * .7);
    Object.assign(chef, { x: SPILL_AT.x, z: SPILL_AT.z }); tick(MOP_SECONDS + .1, { ...none, work: true }); expect(game.state.spill).toBeNull(); expect(game.state.hazards.spill).toBe(1);
  });
  it('a power flicker stops the grills for a few seconds', () => {
    shift(2); const grill = game.state.stations.find(s => s.kind === 'grill')!; until(54); grill.item = { kind: 'patty', state: 'raw' }; grill.heat = 0;
    until(55); const heat = grill.heat; tick(FLICKER_SECONDS - .5); expect(grill.heat).toBeCloseTo(heat, 1); expect(game.state.hazards.flicker).toBe(1); tick(1); expect(grill.heat).toBeGreaterThan(heat);
  });
  it('a VIP order waits less and pays half again, and is served first', () => {
    shift(0); until(100); const vip = game.state.orders.find(o => o.vip)!; expect(vip).toBeTruthy(); expect(sounds).toContain('vip');
    const chef = game.state.chefs[0], serve = game.state.stations.find(s => s.kind === 'serve')!; chef.held = { kind: 'plate', parts: [...RECIPES[vip.recipe].parts] };
    const before = game.state.orderPoints; game.interact(chef, serve);
    expect(game.state.orderPoints - before).toBe(Math.round(RECIPES[vip.recipe].points * VIP_POINTS)); expect(game.state.orders.some(o => o.id === vip.id)).toBe(false); expect(game.state.hazards.vip).toBe(1);
  });
  it('a delivery crate lands on a free front counter, and carried to the plates adds two', () => {
    shift(0); until(45); const counter = game.state.stations.find(st => st.item?.kind === 'crate')!; expect(counter.kind).toBe('counter'); expect(counter.z).toBeGreaterThan(3); expect(sounds).toContain('crate');
    const chef = game.state.chefs[0]; game.interact(chef, counter); expect(chef.held).toEqual({ kind: 'crate' }); expect(counter.item).toBeNull();
    const plates = game.state.plates; game.interact(chef, game.state.stations.find(st => st.kind === 'plates')!); expect(game.state.plates).toBe(plates + CRATE_PLATES); expect(game.state.hazards.crate).toBe(1);
  });
  it('an untouched crate goes back, and a crate waits for a free counter', () => {
    shift(0); const front = game.state.stations.filter(st => st.kind === 'counter' && st.z > 3); front.forEach(st => { st.item = { kind: 'bun', state: 'raw' }; });
    until(46); expect(game.state.stations.some(st => st.item?.kind === 'crate')).toBe(false);
    front[0].item = null; tick(.1); expect(front[0].item).toEqual({ kind: 'crate' });
    tick(CRATE_SECONDS + .2); expect(front[0].item).toBeNull(); expect(game.state.hazards.crate).toBe(0);
  });
  it('a rush brings three tickets at once, and the results card counts it', () => {
    shift(2); until(24.5); const before = game.state.orders.length; until(25); expect(game.state.orders.length).toBe(before + 3); expect(sounds).toContain('rush');
    game.state.time = 0; tick(.05); expect(game.state.results?.hazards?.rush).toBe(1); expect(hazardSummary(game.state.results?.hazards)).toContain('1 rush');
    expect(hazardSummary({ spill: 0, flicker: 0, vip: 0, crate: 0, rush: 0 })).toBeNull();
  });
});
