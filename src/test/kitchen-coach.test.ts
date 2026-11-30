import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenEngine } from '@/game/engine';
import { CHEF_WALK_SPEED, RECIPES, SHIFTS } from '@/game/config';
import { coachStep } from '@/game/coach';
import { spotBeside } from '@/game/kitchen-bot';
import type { PlayerInput, Recipe, Station } from '@/game/types';

/**
 * X6: a new player who does only what the coach says serves their first dish of any recipe within 60 seconds. The player walks at
 * walking speed (straight lines), taps when told to tap, holds Work when told to hold it, and waits when told to wait.
 */
const IDLE: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
const storage = new Map<string, string>();
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); });

function follow(recipe: Recipe): { seconds: number; lines: string[] } {
  const g = new KitchenEngine(), level = SHIFTS.findIndex(s => s.recipes.includes(recipe));
  g.state.progress.solo = SHIFTS.map(() => 99999); g.select(level, 'solo'); g.start(true);
  const s = g.state, chef = s.chefs[0], lines: string[] = [];
  s.orders = [{ id: 99, recipe, remaining: 999, duration: 999 }];
  const tick = (seconds: number, input = IDLE): void => { for (let t = 0; t < seconds - 1e-9; t += .05) g.update(.05, [input, IDLE]); };
  const stand = (st: Station): void => {
    const spot = spotBeside(g, chef, st);
    tick(Math.hypot(spot.x - chef.x, spot.z - chef.z) / CHEF_WALK_SPEED); Object.assign(chef, { x: spot.x, z: spot.z, facing: Math.atan2(st.x - spot.x, st.z - spot.z) });
  };
  while (s.served === 0 && s.elapsed < 60) {
    const step = coachStep(s, chef); if (lines[lines.length - 1] !== step.line) lines.push(step.line);
    const st = s.stations.find(x => x.id === step.station);
    if (step.act === 'wait' || !st) { tick(.25); continue; }
    stand(st);
    if (step.act === 'work') tick(.25, { ...IDLE, work: true }); else g.interact(chef, st);
  }
  return { seconds: s.elapsed, lines };
}

describe('the practice coach', () => {
  for (const recipe of Object.keys(RECIPES) as Recipe[]) it(`gets a new player to serve ${RECIPES[recipe].name.toLowerCase()} within 60 seconds`, () => {
    const run = follow(recipe); expect(run.seconds, run.lines.join('\n')).toBeLessThan(60);
  });
  it('"Show me" says the step and marks its station for four seconds', () => {
    const g = new KitchenEngine(); g.state.progress.solo = SHIFTS.map(() => 99999); g.select(3, 'solo'); g.start(true); g.state.orders = [{ id: 1, recipe: 'soup', remaining: 99, duration: 99 }];
    g.showMe(); expect(g.ghost?.station).toBe(g.state.stations.find(st => st.kind === 'tomato')!.id); expect(g.state.message).toMatch(/tomato/);
  });
  it('says what to do for a detour too: a wrong ingredient goes in the bin', () => {
    const g = new KitchenEngine(); g.start(true); const chef = g.state.chefs[0]; chef.held = { kind: 'patty', state: 'raw' };
    g.state.orders = [{ id: 1, recipe: 'salad', remaining: 99, duration: 99 }];
    expect(coachStep(g.state, chef)).toMatchObject({ act: 'tap', line: expect.stringMatching(/bin/) });
  });
});
