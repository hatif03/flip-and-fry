import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenEngine } from '@/game/engine';
import { SHIFTS } from '@/game/config';
import { houseLine, housePlates, houseSpeed } from '@/game/kitchen-twist';

/** K7: the restaurant's station levels, tier and hired chef in the Test Kitchen. */
const storage = new Map<string, string>();
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); });
const BASIS = { rx: 1, rz: 0, fx: 0, fz: -1 };
const run = (g: KitchenEngine, seconds: number): void => { for (let t = 0; t < seconds; t += .05) g.update(.05, [], BASIS); };

describe('your restaurant in the kitchen', () => {
  it('a better grill and prep counter work quicker, and a higher tier stacks more plates; level 1 and tier 1 change nothing', () => {
    expect([1, 2, 3, 9].map(houseSpeed)).toEqual([1, .9, .8, .8]); expect([1, 2, 3, 5, 7].map(housePlates)).toEqual([0, 0, 1, 2, 2]);
    expect(houseLine({ grill: 1, prep: 1, tier: 1 }, null)).toBeNull(); expect(houseLine({ grill: 3, prep: 1, tier: 3 }, 'Sage')).toMatch(/grill level 3.*20% quicker.*\+1 clean plate.*Sage washes up/);
    const g = new KitchenEngine(); g.house = { grill: 3, prep: 1, tier: 5 }; g.start(); expect(g.state.plates).toBe(6);
    const grill = g.state.stations.find(s => s.kind === 'grill')!; grill.item = { kind: 'patty', state: 'raw' }; run(g, 4.1); expect(grill.item).toEqual({ kind: 'patty', state: 'cooked' });
    const plain = new KitchenEngine(); plain.start(); const g2 = plain.state.stations.find(s => s.kind === 'grill')!; g2.item = { kind: 'patty', state: 'raw' }; run(plain, 4.1); expect(g2.item).toEqual({ kind: 'patty', state: 'raw' });
  });
  it('a hired chef washes up in solo: dirty plates come back clean to the stack, and never touches the food', () => {
    for (const level of [0, 2, 5]) {
      const g = new KitchenEngine(); g.state.progress.solo = SHIFTS.map(() => 99999); g.select(level, 'solo'); g.sous = 'Sage'; g.start(true);
      g.state.plates = 0; g.state.dirty = 2; run(g, 40);
      expect(g.state.plates, `shift ${level}`).toBe(2); expect(g.state.dirty).toBe(0); expect(g.state.stations.filter(s => s.item && s.kind !== 'sink').length).toBe(0);
    }
  });
  it('without a hired chef the solo kitchen is as it was: one chef', () => {
    const g = new KitchenEngine(); g.start(true); g.state.dirty = 2; g.state.plates = 0; run(g, 20); expect(g.state.plates).toBe(0);
  });
});
