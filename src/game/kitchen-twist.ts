import type { HeadlineId } from '../management/daily-headline';

/**
 * Today's headline in the Test Kitchen (plan v5, K3): the same day's theme across both games. Each headline changes one visible thing in
 * a timed shift (never in practice), and the briefing says what. The kitchen is not replayed, so these are plain numbers on its own rules.
 */
export type Twist = { walk: number; arrival: number; patience: number; tip: number; burger: number; miss: number; dirty: number; line: string };
/**
 * Your produce in the kitchen (plan v5, K6): a recipe whose garden parts (lettuce, tomato) are all in the restaurant's pantry scores 10%
 * more. The pantry is read, never used up. The kitchen is not replayed, so this is a small bonus on its own score only.
 */
/**
 * Tools from the chef skills (plan v5, X5): the ranks bought with kitchen stars help in the kitchen too. Knife: chopping is 8% quicker a
 * rank. Fire (tongs): a cooked patty burns 2 s later a rank. Rhythm: each combo step adds 1 more to a tip a rank. Charm: tips 5% bigger a
 * rank. Rank 0 is the kitchen as it was.
 */
export type Tools = { knife: number; fire: number; rhythm: number; charm: number };
export const NO_TOOLS: Tools = { knife: 0, fire: 0, rhythm: 0, charm: 0 };
export const chopSeconds = (base: number, t: Tools): number => base * (1 - .08 * t.knife);
export const burnAt = (t: Tools): number => 15 + 2 * t.fire;
export const toolLine = (t: Tools): string | null => {
  const parts = [t.knife && `a sharper knife (${t.knife})`, t.fire && `tongs (${t.fire})`, t.rhythm && `rhythm (${t.rhythm})`, t.charm && `charm (${t.charm})`].filter(Boolean);
  return parts.length ? `Your skills in the kitchen: ${parts.join(', ')}.` : null;
};
export const GARDEN_PARTS = ['lettuce', 'tomato'] as const, GARDEN_BONUS = 1.1;
export const gardenBonus = (garden: readonly string[]): number => GARDEN_PARTS.every(p => garden.includes(p)) ? GARDEN_BONUS : 1;
export const NO_TWIST: Twist = { walk: 1, arrival: 1, patience: 1, tip: 1, burger: 1, miss: 20, dirty: 0, line: '' };
export const TWISTS: Record<HeadlineId, Twist> = {
  quiet: { ...NO_TWIST, patience: 1.15, line: 'A quiet street: every order waits 15% longer.' },
  rush: { ...NO_TWIST, arrival: .8, line: 'The street is busy: orders arrive a fifth sooner.' },
  rain: { ...NO_TWIST, walk: .85, line: 'Rain on the roof: the wet floor slows your walk.' },
  supplier: { ...NO_TWIST, burger: .75, line: 'Meat is dear today: a burger earns 60 points, not 80.' },
  critic: { ...NO_TWIST, miss: 40, line: 'A critic is watching: a missed order costs 40 points, not 20.' },
  payday: { ...NO_TWIST, tip: 1.5, line: 'Payday: every tip is half again as big.' },
  inspection: { ...NO_TWIST, dirty: 10, line: 'The inspector comes at the end: each dirty plate left at the hatch costs 10 points.' },
};

/**
 * Your restaurant in the kitchen (plan v5, K7): its best grill and prep counter levels make the kitchen's grill and chopping 10% quicker
 * a level above 1 (level 3 at most), and its tier stacks a clean plate more at tier 3 and another at tier 5. Level 1 and tier 1 are
 * the kitchen as it was, so the bots and star lines are unchanged.
 */
export type House = { grill: number; prep: number; tier: number };
export const NO_HOUSE: House = { grill: 1, prep: 1, tier: 1 };
export const houseSpeed = (level: number): number => 1 - .1 * (Math.min(3, Math.max(1, level)) - 1);
export const housePlates = (tier: number): number => (tier >= 3 ? 1 : 0) + (tier >= 5 ? 1 : 0);
export const houseLine = (h: House, sous: string | null): string | null => {
  const parts = [h.grill > 1 && `grill level ${Math.min(3, h.grill)} (patties ${Math.round((1 - houseSpeed(h.grill)) * 100)}% quicker)`, h.prep > 1 && `prep level ${Math.min(3, h.prep)} (chopping ${Math.round((1 - houseSpeed(h.prep)) * 100)}% quicker)`, housePlates(h.tier) > 0 && `tier ${h.tier} (+${housePlates(h.tier)} clean plate${housePlates(h.tier) > 1 ? 's' : ''})`, sous && `${sous} washes up as your sous-chef`].filter(Boolean);
  return parts.length ? `Your restaurant in the kitchen: ${parts.join(', ')}.` : null;
};
