import { DISHES, type Dish } from './types';

/**
 * The regulars' album (plan v5, P17): every regular has a five-visit story. On a happy fifth visit (or the first happy one after it) the
 * regular's portrait goes on the wall: +2 atmosphere for good, and their seat frees up for a new regular. Twelve names, twelve portraits.
 */
export const STORY_VISITS = 5, PORTRAIT_COMFORT = 2;
const BEATS = [
  (n: string, d: string) => `${n} found the rooftop by chance and ordered the ${d}.`,
  (n: string) => `${n} came back and asked for the same table.`,
  (n: string, d: string) => `${n} brought a friend and would not stop talking about the ${d}.`,
  (n: string) => `${n} now nods to your team like an old friend.`,
  (n: string) => `${n} asked if their portrait could hang on your wall.`,
] as const;
/** The story so far, one line per visit made. */
export const storyOf = (r: { name: string; dish: Dish; visits: number }): string[] => BEATS.slice(0, Math.min(STORY_VISITS, r.visits)).map(b => b(r.name, DISHES[r.dish].name.toLowerCase()));
export const nextBeat = (r: { name: string; dish: Dish; visits: number }): string | null => r.visits >= STORY_VISITS ? null : BEATS[r.visits](r.name, DISHES[r.dish].name.toLowerCase());
