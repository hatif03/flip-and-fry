import { describe, expect, it } from 'vitest';
import { createDailyHeadline } from '@/management/daily-headline';
import { RestaurantEngine } from '@/management/engine';
import { findPath, landing, layoutError } from '@/management/layout';
import { runService } from '@/management/replay';
import { UPSTAIRS_X, createRestaurant, entrance, type Furniture, type RestaurantState } from '@/management/types';

/** P13: the second floor, reached only by the staircase. */
const stairs: Furniture = { id: 80, kind: 'stairs', x: 9, z: 9, rotation: 0 };
const upTable: Furniture = { id: 81, kind: 'table', x: 16, z: 4, rotation: 0 };
const landmark = (s: RestaurantState): void => { s.tier = 6; s.expanded = true; s.cash = 6000; };
const upstairsOnly = (s: RestaurantState): void => { landmark(s); s.furniture = [...s.furniture.filter(f => f.kind !== 'table'), stairs, upTable]; };

describe('the second floor', () => {
  it('does not exist without a staircase, and is reached only through it', () => {
    const ground = createRestaurant().furniture;
    expect(layoutError([...ground, upTable], 14)).toMatch(/inside your terrace/);
    expect(layoutError([...ground, stairs, upTable], 14)).toBeNull();
    const path = findPath([...ground, stairs, upTable], 14, entrance, { x: 16, z: 6 })!; expect(path).not.toBeNull();
    const i = path.findIndex(p => p.x >= UPSTAIRS_X); expect(path[i - 1]).toEqual({ x: stairs.x, z: stairs.z }); expect(path[i]).toEqual(landing(stairs));
    for (let k = 1; k < path.length; k++) if ((path[k].x >= UPSTAIRS_X) !== (path[k - 1].x >= UPSTAIRS_X)) expect(path[k - 1]).toEqual({ x: stairs.x, z: stairs.z }); // the floors touch only at the stairs
  });
  it('keeps the top of the stairs clear, one staircase, in the first ten columns, on the ground floor', () => {
    const ground = createRestaurant().furniture;
    expect(layoutError([...ground, stairs, { id: 82, kind: 'plant', x: landing(stairs).x, z: landing(stairs).z, rotation: 0 }], 14)).toMatch(/top of the stairs/);
    expect(layoutError([...ground, stairs, { ...stairs, id: 83, x: 8 }], 14)).toMatch(/One staircase/);
    expect(layoutError([...ground, { ...stairs, x: 12 }], 14)).toMatch(/first ten columns/);
    expect(layoutError([...ground, { ...stairs, x: 15 }], 14)).toMatch(/ground floor/);
  });
  it('opens at tier 6, and the stairs stay while the second floor is furnished', () => {
    const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state.cash = 6000; e.state.expanded = true;
    expect(e.place({ ...stairs, id: -1 })).toMatch(/opens at tier 6/); e.state.tier = 6; expect(e.place({ ...stairs, id: -1 })).toBeNull();
    expect(e.place({ ...stairs, id: -1, x: 8 })).toMatch(/One staircase/);
    expect(e.place({ ...upTable, id: -1 })).toBeNull(); const s = e.state.furniture.find(f => f.kind === 'stairs')!; expect(e.sell(s.id)).toMatch(/second floor/);
  });
  it('guests climb to a table upstairs and are served there; nobody stands between the floors', () => {
    const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state = createRestaurant(); upstairsOnly(e.state);
    expect(e.open(createDailyHeadline('2026-12-09'))).toBeNull(); let between = 0;
    for (let i = 0; i < 4000 && e.state.phase === 'service'; i++) { e.tick(); for (const a of [...e.state.guests, ...e.state.staff]) if (a.x > 13.5 && a.x < UPSTAIRS_X) between++; }
    expect(between).toBe(0); expect(e.state.history[e.state.history.length - 1].served).toBeGreaterThan(0);
  });
  it('a night upstairs replays to one hash', () => {
    const start = createRestaurant(); upstairsOnly(start); const h = createDailyHeadline('2026-12-09');
    const a = runService(start, [], h), b = runService(structuredClone(start), [], h); if ('error' in a || 'error' in b) throw new Error('replay failed');
    expect(a.hash).toBe(b.hash); expect(a.report.served).toBeGreaterThan(0);
  });
});
