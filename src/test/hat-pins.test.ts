import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PINS, cleanOutfits, pinUnlocked } from '@/game/chef-outfit';
import { arcadeSaveSchema, emptyArcade, mergeArcade, totalStars } from '@/game/arcade-save';
import { targets, SHIFTS } from '@/game/config';
import { KitchenEngine } from '@/game/engine';
import { saveArcade } from '@/server/core/arcade';
import type { Deps, Player } from '@/server/core/game';
import { FakeStore } from './fake-store';

/** X7: hat pins unlocked by kitchen stars; the server keeps only a pin the stored scores have earned. */
const storage = new Map<string, string>();
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); });
const threeStars = (n: number): number[] => SHIFTS.map((_, level) => level < n ? targets(level, 'solo')[2] : 0);
describe('hat pins', () => {
  it('unlock at 3, 9, 18 and 30 kitchen stars, and an old outfit without a pin still reads', () => {
    expect(PINS.map(p => p.stars)).toEqual([3, 9, 18, 30]); expect(pinUnlocked('star', 2)).toBe(false); expect(pinUnlocked('star', 3)).toBe(true); expect(pinUnlocked(undefined, 0)).toBe(true);
    expect(cleanOutfits([{ hat: 'gold', apron: 'teal' }, { hat: 'x' }])).toEqual([{ hat: 'gold', apron: 'teal' }, { hat: 'cream', apron: 'cream' }]);
    expect(cleanOutfits([{ hat: 'gold', apron: 'teal', pin: 'crown' }, null])[0].pin).toBe('crown');
  });
  it('the merge (the server\'s check) strips a pin the scores have not earned, and keeps one they have', () => {
    const earned = { ...emptyArcade(), progress: { solo: threeStars(1), coop: SHIFTS.map(() => 0) } }; expect(totalStars(earned.progress)).toBe(3);
    const asks = (pin: 'star' | 'heart') => ({ ...earned, outfits: [{ hat: 'cream', apron: 'cream', pin }, { hat: 'cream', apron: 'cream' }] as typeof earned.outfits });
    expect(mergeArcade(emptyArcade(), asks('star')).outfits[0].pin).toBe('star'); expect(mergeArcade(emptyArcade(), asks('heart')).outfits[0].pin).toBeUndefined();
    expect(arcadeSaveSchema.safeParse({ ...asks('star'), outfits: [{ hat: 'cream', apron: 'cream', pin: 'rocket' }, { hat: 'cream', apron: 'cream' }] }).success).toBe(false);
  });
  it('the server keeps a pin only when the stored scores earn it', async () => {
    const store = new FakeStore(), deps: Deps = { store, now: () => Date.UTC(2026, 11, 9, 12) }, alice: Player = { id: 't2_alice', name: 'alice' };
    const body = (solo: number[], pin: string) => ({ progress: { solo, coop: SHIFTS.map(() => 0) }, outfits: [{ hat: 'cream', apron: 'cream', pin }, { hat: 'cream', apron: 'cream' }] });
    const first = await saveArcade(deps, alice, body(SHIFTS.map(() => 0), 'star')); if ('error' in first) throw new Error(first.error); expect(first.value.outfits[0].pin).toBeUndefined();
    const later = await saveArcade(deps, alice, body(threeStars(1), 'star')); if ('error' in later) throw new Error(later.error); expect(later.value.outfits[0].pin).toBe('star');
  });
  it('the engine will not put on a locked pin', () => {
    const g = new KitchenEngine(); g.setOutfitPin(0, 'star'); expect(g.state.outfits[0].pin).toBeUndefined();
    g.state.progress = { solo: threeStars(3), coop: SHIFTS.map(() => 0) }; g.setOutfitPin(0, 'heart'); expect(g.state.outfits[0].pin).toBe('heart'); g.setOutfitPin(0, null); expect(g.state.outfits[0].pin).toBeUndefined();
  });
});
