import { QUEUE_MAX, staffWage, type RestaurantState } from './types';

/**
 * Restaurant tiers (plan v5, 5.2): the spine of the long game, the way a Town Hall orders every unlock. Tier 1 is the starter roof and
 * tier 2 is the east terrace, both exactly the game as it was, so old saves and the golden replays are unchanged. Tiers 3 to 7 are builder
 * projects on real time: each opens more staff and station levels, and makes the nights bigger (guests come faster) and the goals larger
 * (counts and profits scale; ratings do not), so a big restaurant still has to be played well.
 *
 * The needs and factors were set by the progression simulator (`src/test/progression.test.ts`), not guessed.
 */
export type Tier = { tier: number; name: string; staff: number; station: number; goal: number; gap: number; needs: { level: number; stars: number }; cost: number; hours: number; opens: string };
export const TIERS: readonly Tier[] = [
  { tier: 1, name: 'Rooftop stall', staff: 6, station: 3, goal: 1, gap: 1, needs: { level: 1, stars: 0 }, cost: 0, hours: 0, opens: 'The starter roof' },
  { tier: 2, name: 'Café', staff: 6, station: 3, goal: 1, gap: 1, needs: { level: 1, stars: 0 }, cost: 900, hours: 0, opens: 'The east terrace: forty more tiles' },
  { tier: 3, name: 'Bistro', staff: 7, station: 4, goal: 1.5, gap: .92, needs: { level: 6, stars: 25 }, cost: 1800, hours: 6, opens: 'The Lounge (a longer, calmer queue at the door), a seventh teammate and station level 4' },
  { tier: 4, name: 'Restaurant', staff: 8, station: 4, goal: 1.65, gap: .86, needs: { level: 9, stars: 60 }, cost: 3500, hours: 12, opens: 'An eighth teammate' },
  { tier: 5, name: 'Fine dining', staff: 8, station: 5, goal: 1.7, gap: .8, needs: { level: 12, stars: 110 }, cost: 6000, hours: 24, opens: 'The private room (two VIP tables) and station level 5' },
  { tier: 6, name: 'Landmark', staff: 10, station: 5, goal: 1.75, gap: .75, needs: { level: 15, stars: 180 }, cost: 10000, hours: 36, opens: 'A team of ten' },
  { tier: 7, name: 'Legend', staff: 10, station: 5, goal: 1.85, gap: .7, needs: { level: 18, stars: 260 }, cost: 16000, hours: 48, opens: 'The top of the street' },
];
export const MAX_TIER = TIERS.length;

/**
 * Rooms (plan v5, 5.3), the rides of the restaurant: each arrives with a tier and changes the night in one clear way.
 * The Lounge (Bistro): two more places at the door, and a party waiting there loses patience half as fast.
 * The private room (Fine dining): up to two tables marked as VIP tables; a VIP seated at one tips 50% more and waits 50% longer.
 */
export const ROOMS = { lounge: 3, private: 5 } as const;
export const PRIVATE_TABLES = 2, PRIVATE_TIP = 1.5, PRIVATE_PATIENCE = 1.5;
export const hasRoom = (s: { tier?: number; expanded: boolean }, room: keyof typeof ROOMS): boolean => tierOf(s) >= ROOMS[room];
export const queueMax = (s: { tier?: number; expanded: boolean }): number => hasRoom(s, 'lounge') ? 6 : QUEUE_MAX;

/** A saved park without a tier is tier 1, or tier 2 once the terrace is open. */
export const tierOf = (s: { tier?: number; expanded: boolean }): number => s.tier ?? (s.expanded ? 2 : 1);
export const tierInfo = (s: { tier?: number; expanded: boolean }): Tier => TIERS[tierOf(s) - 1];
/** The scale on goal counts and profits: 1 for tiers 1 and 2. */
export const goalScale = (s: { tier?: number; expanded: boolean }): number => tierInfo(s).goal;
/** A count or a sum at this tier's scale, rounded to whole numbers (exactly the number itself at scale 1). */
export const scaled = (n: number, k: number): number => k === 1 ? n : Math.round(n * k);

/** Why the next tier's project cannot start yet, or null when it can. Tier 2 is the terrace, bought in Build. */
/** What the doors need after paying for a project: a full night's wages and rent and the starting ingredients (the engine's own rule). */
export const openingReserve = (s: Pick<RestaurantState, 'staff' | 'expanded'>): number => s.staff.reduce((n, m) => n + staffWage(m), 0) + (s.expanded ? 50 : 30) + 30;

export function tierRefusal(s: Pick<RestaurantState, 'tier' | 'expanded' | 'cash' | 'staff'>, level: number, stars: number): string | null {
  const now = tierOf(s), next = TIERS[now];
  if (!next) return 'Your restaurant is a Legend. There is nothing above it.';
  if (now < 2) return 'Open the east terrace in Build first.';
  if (level < next.needs.level) return `The ${next.name} needs level ${next.needs.level}.`;
  if (stars < next.needs.stars) return `The ${next.name} needs ${next.needs.stars} stars from your nights (you have ${stars}).`;
  if (s.cash < next.cost + openingReserve(s)) return `The ${next.name} costs $${next.cost.toLocaleString('en-US')}, and $${openingReserve(s)} must stay for tonight's wages and rent.`;
  return null;
}
