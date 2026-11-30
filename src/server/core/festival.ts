import { FESTIVAL_GOAL, FESTIVAL_XP, festivalDish, festivalWeek } from '../../management/festival';
import type { Dish } from '../../management/types';
import type { Store } from './store';
import { loadWorld, saveWorld } from './worldstore';

/** The food festival on the server (plan v5, P20): the block's and each player's serves of the week's dish, from verified results only. */
const key = (week: string): string => `festival:${week}`, TTL = 21 * 86400;
export type FestivalView = { dish: Dish; goal: number; mine: number; total: number; done: boolean };

/** Add a verified service's serves of the featured dish. The goal pays its XP the first time it is crossed in a week. */
export async function addFestival(store: Store, uid: string, date: string, served: Partial<Record<Dish, number>>, now: number): Promise<void> {
  const n = served[festivalDish(date)] ?? 0; if (n <= 0) return;
  const week = festivalWeek(date), mine = await store.hIncrBy(key(week), uid, n);
  await store.hIncrBy(key(week), 'total', n); await store.expire(key(week), TTL);
  if (mine - n < FESTIVAL_GOAL && mine >= FESTIVAL_GOAL) {
    const world = await loadWorld(store, uid);
    await saveWorld(store, uid, { ...world, xp: world.xp + FESTIVAL_XP, festivals: [...(world.festivals ?? []), week].slice(-60) }, now);
  }
}
export async function festivalView(store: Store, uid: string, date: string): Promise<FestivalView> {
  const raw = await store.hGetAll(key(festivalWeek(date))), mine = Number(raw[uid] ?? 0);
  return { dish: festivalDish(date), goal: FESTIVAL_GOAL, mine, total: Number(raw.total ?? 0), done: mine >= FESTIVAL_GOAL };
}
