import { weekOf } from './round';
import type { Dish } from './types';

/**
 * The food festival (plan v5, P20): each week features one dish every new restaurant can cook. Serving it counts for the street, and a
 * player who serves FESTIVAL_GOAL of it in a week earns the festival's XP once and a festival badge on their card. Counted only from the
 * first verified result of a service (the replay's served dishes), so a replayed night adds nothing.
 */
export const FESTIVAL_DISHES: readonly Dish[] = ['burger', 'salad', 'bruschetta', 'skewers', 'steak'];
export const FESTIVAL_GOAL = 15, FESTIVAL_XP = 25;
/** Monday 30 November 2026 is week 0, like the season. */
const EPOCH = Date.UTC(2026, 10, 30);
export const festivalWeek = (date: string): string => weekOf(date);
export function festivalDish(date: string): Dish {
  const weeks = Math.floor((Date.parse(`${weekOf(date)}T00:00:00Z`) - EPOCH) / (7 * 86400000));
  return FESTIVAL_DISHES[((weeks % FESTIVAL_DISHES.length) + FESTIVAL_DISHES.length) % FESTIVAL_DISHES.length];
}
