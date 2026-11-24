import { describe, expect, it } from 'vitest';
import type { Action } from '@/management/actions';
import { createDailyHeadline } from '@/management/daily-headline';
import { applyPlanning, runService } from '@/management/replay';
import { NIGHTS_PER_LEVEL, cleanRate, cookFactor, staffLevelCap, traitsOwed, walkSpeed } from '@/management/staff';
import { createRestaurant, type RestaurantState } from '@/management/types';
import { growStaff } from '@/server/core/game';

const at = (tier: number, extra: Partial<RestaurantState> = {}): RestaurantState => ({ ...createRestaurant(), expanded: tier >= 2, ...(tier >= 3 ? { tier } : {}), cash: 9000, ...extra });
const chef = (s: RestaurantState) => s.staff.find(m => m.role === 'chef')!;

describe('staff growth (P15)', () => {
  it('levels 1 to 3 use exactly the old formulas; past 3 they keep improving a little', () => {
    const s = createRestaurant(), m = { ...chef(s) };
    for (const level of [1, 2, 3]) { m.level = level; expect(cookFactor(s, m)).toBe(1 - (level - 1) * .2); expect(walkSpeed(s, m)).toBe(2 + (level - 1) * .4); expect(cleanRate(s, m)).toBe(1 - (level - 1) * .17); }
    m.level = 6; expect(cookFactor(s, m)).toBeLessThan(.6); expect(cookFactor(s, m)).toBeGreaterThan(.4); m.level = 10; expect(walkSpeed(s, m)).toBeGreaterThan(2.8);
  });
  it('the training cap follows the tier', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(t => staffLevelCap(at(t)))).toEqual([3, 3, 4, 6, 7, 9, 10]);
    const train = (s: RestaurantState, n: number): Action[] => Array.from({ length: n }, () => ({ tick: 0, kind: 'train', id: chef(s).id }) as Action);
    expect('error' in applyPlanning(at(2), train(at(2), 2))).toBe(false); expect('error' in applyPlanning(at(2), train(at(2), 3))).toBe(true);
    expect('error' in applyPlanning(at(3), train(at(3), 3))).toBe(false); expect('error' in applyPlanning(at(3), train(at(3), 4))).toBe(true);
  });
  it('a trait is owed at level 4, only for the right role, and it changes the night', () => {
    const s = at(4), id = chef(s).id, four = applyPlanning(s, Array.from({ length: 3 }, () => ({ tick: 0, kind: 'train', id }) as Action));
    if ('error' in four) throw new Error(four.error);
    expect(traitsOwed(four.state, chef(four.state))).toBe(1);
    expect('error' in applyPlanning(four.state, [{ tick: 0, kind: 'trait', id, trait: 'tidy' }])).toBe(true); // a server's trait
    const picked = applyPlanning(four.state, [{ tick: 0, kind: 'trait', id, trait: 'quick' }]); if ('error' in picked) throw new Error(picked.error);
    expect(picked.state.traits).toEqual({ [String(id)]: ['quick'] }); expect(traitsOwed(picked.state, chef(picked.state))).toBe(0);
    expect('error' in applyPlanning(picked.state, [{ tick: 0, kind: 'trait', id, trait: 'light' }])).toBe(true); // nothing owed until level 7
    expect(cookFactor(picked.state, chef(picked.state))).toBeLessThan(cookFactor(four.state, chef(four.state)));
    const headline = createDailyHeadline('2026-12-09'), a = runService(four.state, [], headline), b = runService(picked.state, [], headline);
    if ('error' in a || 'error' in b) throw new Error('replay failed');
    expect(b.hash).not.toBe(a.hash);
    const dismissed = applyPlanning(picked.state, [{ tick: 0, kind: 'hire', role: 'chef' }, { tick: 0, kind: 'dismiss', id }]); if ('error' in dismissed) throw new Error(dismissed.error);
    expect('traits' in dismissed.state).toBe(false);
  });
  it('verified nights grow a teammate past level 3, up to the cap, and nobody below 3 or at the cap', () => {
    const s = at(4); s.staff[0].level = 3; s.staff[1].level = 2;
    for (let i = 0; i < NIGHTS_PER_LEVEL - 1; i++) growStaff(s);
    expect(s.staff[0].level).toBe(3); expect(s.staffNights).toEqual({ [String(s.staff[0].id)]: NIGHTS_PER_LEVEL - 1 });
    growStaff(s); expect(s.staff[0].level).toBe(4); expect(s.staff[1].level).toBe(2); expect('staffNights' in s).toBe(false);
    const capped = at(2); capped.staff[0].level = 3; growStaff(capped); expect('staffNights' in capped).toBe(false);
  });
});
