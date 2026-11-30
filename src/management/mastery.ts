import type { Dish } from './types';
import { starsFor, targets } from '../game/config';
import type { Progress } from '../game/types';

/**
 * The recipe book (plan v5, P16): each dish has mastery 0 to 3 from the owner's perfect plates at the pass on verified nights. Mastery 3
 * makes it a signature dish, which tips a little more. The counts live on the server (`mastery:<uid>`), written only by the lock from the
 * replay; the signature list is copied into the saved restaurant, so a night replays with the signatures it opened with.
 */
export const MASTERY_AT = [10, 30, 75] as const;
export const SIGNATURE_TIP = 1.05;
export const masteryLevel = (perfect: number): 0 | 1 | 2 | 3 => perfect >= MASTERY_AT[2] ? 3 : perfect >= MASTERY_AT[1] ? 2 : perfect >= MASTERY_AT[0] ? 1 : 0;
export type Mastery = Partial<Record<Dish, number>>;
export const signaturesOf = (m: Mastery): Dish[] => (Object.keys(m) as Dish[]).filter(d => masteryLevel(m[d] ?? 0) === 3).sort();

/**
 * The Test Kitchen's shortcut (K4): two stars in solo on Golden Hour is the garden salad's first mastery star, on Dinner Rush the burger's.
 * Once a dish has it, only real perfect plates take it further. Read from the stored kitchen save, so it cannot be claimed twice.
 */
export const KITCHEN_DISH: readonly { level: number; dish: Dish }[] = [{ level: 0, dish: 'salad' }, { level: 1, dish: 'burger' }, { level: 3, dish: 'soup' }, { level: 4, dish: 'fries' }, { level: 5, dish: 'flatbread' }, { level: 6, dish: 'stirfry' }];
export function withKitchen(m: Mastery, progress: Progress): Mastery {
  const out = { ...m };
  for (const { level, dish } of KITCHEN_DISH) if (starsFor(progress.solo[level] ?? 0, level, 'solo') >= 2) out[dish] = Math.max(out[dish] ?? 0, MASTERY_AT[0]);
  return out;
}
/** What the kitchen needs for that dish's first star, for the recipe book's hint. */
export const kitchenTarget = (dish: Dish): { level: number; score: number } | null => { const k = KITCHEN_DISH.find(x => x.dish === dish); return k ? { level: k.level, score: targets(k.level, 'solo')[1] } : null; };
