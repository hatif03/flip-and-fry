import type { CropId } from '../../management/crops';
import { isTrophyAward } from '../../management/trophies';
import type { Round } from '../../management/round';
import { SEASON_STEPS, addSeason, seasonStep, type Season } from '../../management/season';
import type { Store } from './store';

/**
 * Where the world between nights is kept: one small JSON value per player in Redis. Kept apart from the rules in world.ts so the saved
 * restaurant's own module (game.ts) can settle finished builder jobs without importing the garden's routes.
 */
export type Plot = { crop: CropId; plantedAt: number; readyAt: number; watered: boolean };
/** One upgrade in progress: the piece, the level it will reach, and the server time it is done. */
export type Job = { furnitureId: number; toLevel: 2 | 3 | 4 | 5; readyAt: number };
/** A restaurant tier being built (plan v5, P7): it takes one builder until it is done. */
export type Project = { tier: number; readyAt: number };
/** One thing cooking in the workshop: the good and the server time it is done. One per good. */
export type Craft = { good: string; readyAt: number };
/** A saved arrangement of the room: where each piece (by its id) stands. */
export type Layout = { items: { id: number; x: number; z: number; rotation: number }[] };
export type World = { layouts: (Layout | null)[]; xp: number; plots: (Plot | null)[]; orders: { date: string; done: number[] }; jobs: Job[]; rushDate: string; crafts: Craft[]; round?: Round; project?: Project; /** The season track (season.ts). */ season?: Season; /** Season trophies earned, by season id (the step-30 reward). */ trophies?: number[]; /** Food festival weeks finished (Monday dates). */ festivals?: string[]; /** Good night award types earned on verified nights, for the trophy shelf (P19). */ awards?: string[]; /** Goods sped by a hands-on batch today (K5), with the date. */ hands?: { date: string; goods: string[] }; /** The UTC date of the last catering gig paid (plan v5, K2). */ gigDate?: string };
export const WORLD_TTL = 30 * 86400;
export const worldKey = (uid: string): string => `world:${uid}`;
export const freshWorld = (): World => ({ layouts: [null, null, null], xp: 0, plots: [null, null], orders: { date: '', done: [] }, jobs: [], rushDate: '', crafts: [] });

export async function loadWorld(store: Store, uid: string): Promise<World> {
  const raw = await store.get(worldKey(uid)); if (!raw) return freshWorld();
  try { const w = JSON.parse(raw) as Partial<World>; return { layouts: [0, 1, 2].map(i => w.layouts?.[i] ?? null), xp: w.xp ?? 0, plots: w.plots ?? [null, null], orders: w.orders ?? { date: '', done: [] }, jobs: w.jobs ?? [], rushDate: w.rushDate ?? '', crafts: w.crafts ?? [], ...(w.round ? { round: w.round } : {}), ...(w.gigDate ? { gigDate: w.gigDate } : {}), ...(w.project ? { project: w.project } : {}), ...(w.season ? { season: w.season } : {}), ...(w.trophies ? { trophies: w.trophies } : {}), ...(w.festivals ? { festivals: w.festivals } : {}), ...(w.awards ? { awards: w.awards } : {}), ...(w.hands ? { hands: w.hands } : {}) }; } catch { return freshWorld(); }
}
export async function saveWorld(store: Store, uid: string, world: World, now: number): Promise<void> {
  await store.set(worldKey(uid), JSON.stringify(world), { expiration: new Date(now + WORLD_TTL * 1000) });
}
/**
 * A playtest aid: move every timer in the world back by `seconds`, as if that much time had passed. It changes nothing but the garden, the
 * builder and the workshop, and only for the one player who asks (a moderator, from the subreddit menu), so a tester can see ready crops
 * and finished jobs on a real device without waiting for them.
 */
export async function fastForward(store: Store, uid: string, seconds: number, now: number): Promise<number> {
  const world = await loadWorld(store, uid), ms = seconds * 1000; let moved = 0;
  world.plots = world.plots.map(p => { if (p) moved++; return p ? { ...p, plantedAt: p.plantedAt - ms, readyAt: p.readyAt - ms } : p; });
  world.jobs = world.jobs.map(j => { moved++; return { ...j, readyAt: j.readyAt - ms }; });
  world.crafts = world.crafts.map(c => { moved++; return { ...c, readyAt: c.readyAt - ms }; });
  if (world.project) { moved++; world.project = { ...world.project, readyAt: world.project.readyAt - ms }; }
  await saveWorld(store, uid, world, now); return moved;
}
/** Jobs whose time has come. */
export const dueJobs = (world: World, now: number): Job[] => world.jobs.filter(j => j.readyAt <= now);

/** A good award type for the trophy shelf, once (P19). The same world back when it is already there or not a trophy award. */
export const withAward = (world: World, id: string): World => !isTrophyAward(id) || world.awards?.includes(id) ? world : { ...world, awards: [...(world.awards ?? []), id] };

/** Season points, and the season's trophy the first time its track is finished. Used by the garden routes (a full round) and the lock (stars). */
export function withSeason(world: World, date: string, points: number): World {
  const season = addSeason(world.season, date, points), trophies = world.trophies ?? [];
  return { ...world, season, ...(seasonStep(season) >= SEASON_STEPS && !trophies.includes(season.id) ? { trophies: [...trophies, season.id] } : {}) };
}
