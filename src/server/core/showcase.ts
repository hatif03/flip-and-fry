import { tierOf } from '../../management/tiers';
import { seasonFor } from '../../management/season';
import type { RestaurantState } from '../../management/types';
import { loadWorld } from './worldstore';
import type { Store } from './store';

/**
 * The street showcase (plan v5, P23): the block's restaurants ranked by tier, then this season's points. Written only by the lock, from the
 * replayed night and the server's own season record. Read by `listShowcase` in doors.ts, which names a restaurant only while its door is open.
 */
export const SHOWCASE_KEY = 'showcase', SHOWCASE_TTL = 30 * 86400, SHOWCASE_LIST = 10, TIER_SCALE = 100000;

export async function updateShowcase(store: Store, uid: string, state: RestaurantState, date: string): Promise<void> {
  const season = seasonFor((await loadWorld(store, uid)).season, date);
  await store.zAdd(SHOWCASE_KEY, { member: uid, score: tierOf(state) * TIER_SCALE + Math.min(TIER_SCALE - 1, season.points) });
  await store.expire(SHOWCASE_KEY, SHOWCASE_TTL);
}
