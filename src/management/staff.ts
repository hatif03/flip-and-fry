import { z } from 'zod';
import type { RestaurantState, Role, Staff } from './types';

/**
 * People who grow (plan v5, P15). Levels 1 to 3 are trained with cash, exactly as before. Past 3, up to the tier's cap, a teammate levels up
 * from verified nights worked (NIGHTS_PER_LEVEL, counted by the lock) or from cash training, which speeds it up. At levels 4, 7 and 10 the
 * owner picks one of two traits: a small named rule in the engine. Every curve below is the original formula for levels 1 to 3, so a
 * restaurant with no one past level 3 plays exactly as it did.
 */
export const STAFF_CAP = [3, 3, 4, 6, 7, 9, 10] as const;
/** The tier read inline (as tiers.ts `tierOf`), so this module does not import tiers.ts and types.ts can import it. */
export const staffLevelCap = (s: Pick<RestaurantState, 'expanded'> & { tier?: number }): number => STAFF_CAP[(s.tier ?? (s.expanded ? 2 : 1)) - 1];
export const NIGHTS_PER_LEVEL = 6;
export const TRAIT_LEVELS = [4, 7, 10] as const;

export const TRAIT_IDS = ['quick', 'light', 'charming', 'tidy'] as const;
export type TraitId = typeof TRAIT_IDS[number];
export const TRAITS: Record<TraitId, { role: Role; name: string; text: string }> = {
  quick: { role: 'chef', name: 'Quick hands', text: 'Cooks 8% faster.' },
  light: { role: 'chef', name: 'Light feet', text: 'Walks 15% faster.' },
  charming: { role: 'server', name: 'Charming', text: 'Tables they serve tip 5% more.' },
  tidy: { role: 'server', name: 'Tidy', text: 'Clears tables 25% faster.' },
};
export const traitSchema = z.record(z.string(), z.array(z.enum(TRAIT_IDS)).max(TRAIT_LEVELS.length));
export type Traits = Record<string, TraitId[]>;

/** How many of a trait this teammate has picked. */
export const traitCount = (s: { traits?: Traits }, staff: Staff, id: TraitId): number => (s.traits?.[String(staff.id)] ?? []).filter(t => t === id).length;
/** Picks the teammate is owed: one at each trait level reached, minus those already made. */
export const traitsOwed = (s: { traits?: Traits }, staff: Staff): number => TRAIT_LEVELS.filter(l => staff.level >= l).length - (s.traits?.[String(staff.id)]?.length ?? 0);

/** The share of a dish's cooking time a chef needs: the original line to level 3, then two points a level. */
export const cookFactor = (s: { traits?: Traits }, staff: Staff): number => (staff.level <= 3 ? 1 - (staff.level - 1) * .2 : .6 - (staff.level - 3) * .02) * (1 - .08 * traitCount(s, staff, 'quick'));
export const walkSpeed = (s: { traits?: Traits }, staff: Staff): number => (staff.level <= 3 ? 2 + (staff.level - 1) * .4 : 2.8 + (staff.level - 3) * .05) * (1 + .15 * traitCount(s, staff, 'light'));
/** Clearing a table runs at `dt / cleanRate`: lower is faster. */
export const cleanRate = (s: { traits?: Traits }, staff: Staff): number => (staff.level <= 3 ? 1 - (staff.level - 1) * .17 : .66 - (staff.level - 3) * .02) * (1 - .25 * traitCount(s, staff, 'tidy'));
