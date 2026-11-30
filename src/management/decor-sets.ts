import type { FurnitureKind } from './types';

/**
 * Decor sets (plan v5, P18), RollerCoaster Tycoon's themes for a restaurant: four pieces each. A set opens at a tier; a complete set in
 * the room adds SET_BONUS atmosphere on top of its pieces. Only the new pieces are gated, so nothing a player owns is ever locked, and
 * no saved park can hold a complete set before these pieces exist: old nights replay unchanged.
 */
export const SET_BONUS = 10;
export type DecorSet = { id: 'garden' | 'lantern' | 'retro' | 'seaside'; name: string; tier: number; pieces: readonly FurnitureKind[] };
export const DECOR_SETS: readonly DecorSet[] = [
  { id: 'garden', name: 'Garden set', tier: 1, pieces: ['plant', 'divider', 'bench', 'trellis'] },
  { id: 'lantern', name: 'Lantern set', tier: 3, pieces: ['lamp', 'paperLanterns', 'candles', 'lanternArch'] },
  { id: 'retro', name: 'Retro set', tier: 5, pieces: ['jukebox', 'neonSign', 'retroClock', 'phoneBooth'] },
  { id: 'seaside', name: 'Seaside set', tier: 6, pieces: ['parasol', 'surfboard', 'shellPlanter', 'lifebuoy'] },
];
/** The tier a piece opens at: its set's, except the four pieces that were in the shop before sets (always open). */
const ALWAYS_OPEN: readonly FurnitureKind[] = ['plant', 'divider', 'bench', 'lamp'];
/** Pieces that open at a tier of their own (P10, P11). */
const TIER_PIECES: Partial<Record<FurnitureKind, number>> = { bar: 4, window: 4, stairs: 6 };
export const pieceTier = (kind: FurnitureKind): number => TIER_PIECES[kind] ?? (ALWAYS_OPEN.includes(kind) ? 1 : DECOR_SETS.find(s => s.pieces.includes(kind))?.tier ?? 1);
export const setProgress = (furniture: readonly { kind: FurnitureKind }[], set: DecorSet): number => set.pieces.filter(k => furniture.some(f => f.kind === k)).length;
export const completeSets = (furniture: readonly { kind: FurnitureKind }[]): number => DECOR_SETS.filter(s => setProgress(furniture, s) === s.pieces.length).length;
