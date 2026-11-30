import type { AwardId } from './awards';

/**
 * The trophy shelf (plan v5, P19): what a restaurant has earned, read only from verified results. Good night awards (the lock records
 * each type the first time a verified night earns it), finished season tracks, festival weeks, signature dishes and the tier.
 * An untidy close or a confusing layout is a banner on the card, never a cup.
 */
export const TROPHY_AWARDS: readonly AwardId[] = ['food', 'warm', 'prices'];
export const isTrophyAward = (id: string): id is AwardId => (TROPHY_AWARDS as readonly string[]).includes(id);
export type Trophy = { id: string; label: string; shape: 'cup' | 'plate' | 'medal' | 'star'; color: string };
const AWARD_TROPHY: Record<string, { label: string; color: string }> = { food: { label: 'Best food', color: '#DC533C' }, warm: { label: 'Warmest room', color: '#F2B743' }, prices: { label: 'Sharp prices', color: '#3d8a7c' } };
export const SHELF_MAX = 8;
export function trophyShelf(p: { awards?: readonly string[]; seasons?: readonly number[]; festivals?: number; signatures?: readonly string[]; tier?: number }): Trophy[] {
  const out: Trophy[] = [];
  for (const id of p.seasons ?? []) out.push({ id: `season-${id}`, label: `Season ${id} finished`, shape: 'cup', color: '#F2B743' });
  if ((p.tier ?? 1) >= 3) out.push({ id: `tier-${p.tier}`, label: `Tier ${p.tier}`, shape: 'cup', color: '#c9d1cc' });
  for (const id of p.awards ?? []) if (isTrophyAward(id)) out.push({ id: `award-${id}`, label: AWARD_TROPHY[id].label, shape: 'medal', color: AWARD_TROPHY[id].color });
  for (const dish of p.signatures ?? []) out.push({ id: `signature-${dish}`, label: `Signature ${dish}`, shape: 'star', color: '#F2B743' });
  for (let i = 0; i < Math.min(3, p.festivals ?? 0); i++) out.push({ id: `festival-${i}`, label: 'Festival week', shape: 'plate', color: '#c9d1cc' });
  return out.slice(0, SHELF_MAX);
}
