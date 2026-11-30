import { describe, expect, it } from 'vitest';
import { RestaurantEngine } from '@/management/engine';
import { createRestaurant, comfort, CATALOG, furnitureKind, type Furniture } from '@/management/types';
import { DECOR_SETS, SET_BONUS, completeSets, pieceTier, setProgress } from '@/management/decor-sets';

const engineAt = (tier: number): RestaurantEngine => { const e = new RestaurantEngine(undefined, () => 0); e.autoRoll = false; e.state = { ...createRestaurant(), cash: 9000, tier, expanded: tier >= 2 }; return e; };
const piece = (id: number, kind: Furniture['kind'], x: number, z: number): Furniture => ({ id, kind, x, z, rotation: 0 });

describe('decor sets (P18)', () => {
  it('every set has four distinct pieces in the catalog, and every set piece belongs to exactly one set', () => {
    for (const s of DECOR_SETS) { expect(new Set(s.pieces).size).toBe(4); s.pieces.forEach(k => expect(CATALOG[k].category).toBe('Atmosphere')); }
    const inSets = DECOR_SETS.flatMap(s => s.pieces);
    expect(new Set(inSets).size).toBe(inSets.length);
    for (const k of furnitureKind.options) if (CATALOG[k].description.includes(' set.')) expect(inSets).toContain(k);
  });
  it('a complete set adds ten atmosphere on top of its pieces; three of four add nothing more', () => {
    const s = createRestaurant(), base = s.furniture.filter(f => f.kind !== 'plant' && f.kind !== 'lamp');
    const three = { ...s, furniture: [...base, piece(30, 'plant', 0, 0), piece(31, 'divider', 0, 8), piece(32, 'bench', 9, 9)] };
    const four = { ...three, furniture: [...three.furniture, piece(33, 'trellis', 2, 8)] };
    expect(completeSets(three.furniture)).toBe(0); expect(setProgress(three.furniture, DECOR_SETS[0])).toBe(3);
    expect(completeSets(four.furniture)).toBe(1);
    expect(comfort(four) - comfort(three)).toBe(CATALOG.trellis.comfort + SET_BONUS);
  });
  it('the starter restaurant and every old piece are unchanged: no set is complete without the new pieces', () => {
    expect(completeSets(createRestaurant().furniture)).toBe(0);
    for (const k of ['plant', 'divider', 'bench', 'lamp'] as const) expect(pieceTier(k)).toBe(1);
  });
  it('a set piece is refused below its tier and sold from it', () => {
    expect(engineAt(1).place(piece(-1, 'paperLanterns', 6, 7))).toMatch(/opens at tier 3, Bistro/);
    expect(engineAt(4).place(piece(-1, 'jukebox', 6, 7))).toMatch(/opens at tier 5, Fine dining/);
    const e = engineAt(3), cash = e.state.cash;
    expect(e.place(piece(-1, 'paperLanterns', 6, 7))).toBeNull();
    expect(e.state.cash).toBe(cash - CATALOG.paperLanterns.price);
    expect(engineAt(1).place(piece(-1, 'trellis', 6, 7))).toBeNull();
  });
});
