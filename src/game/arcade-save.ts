import { z } from 'zod';
import { OUTFIT_COLORS, PINS, pinUnlocked, type ChefOutfit, type ChefOutfits } from './chef-outfit';
import { SHIFTS, starsFor } from './config';
import type { Progress } from './types';
import type { KitchenDay } from '../arcade/gig';

/**
 * What the Test Kitchen saves for one player. Shared by the client and the server, so the server accepts exactly what the
 * engine produces. The arcade cannot be replayed on the server, so the server only bounds it: whole scores in a sane range,
 * and a best never goes down.
 */
export const ARCADE_MAX_SCORE = 6000;
const colorIds = OUTFIT_COLORS.map(c => c.id) as [string, ...string[]];
/** One score per shift. A save from before the nine shifts (three scores) is padded with zeros. */
const scores = z.array(z.number().int().min(0).max(ARCADE_MAX_SCORE)).min(3).max(SHIFTS.length).transform(a => [...a, ...Array<number>(SHIFTS.length - a.length).fill(0)]);
const outfit = z.object({ hat: z.enum(colorIds), apron: z.enum(colorIds), pin: z.enum(PINS.map(p => p.id) as [string, ...string[]]).optional() });
/** Today's solo bests, for the catering gig (src/arcade/gig.ts). The server keeps it only for its own today. */
const day = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), best: scores });
/** The best endless run (plan v5, X3): only ever goes up. Not a shift score, so it earns no stars, research or gig. */
export const ENDLESS_MAX = 50000;
export const arcadeSaveSchema = z.object({ progress: z.object({ solo: scores, coop: scores }), outfits: z.tuple([outfit, outfit]), day: day.optional(), endless: z.number().int().min(0).max(ENDLESS_MAX).optional() });
export type ArcadeSave = { progress: Progress; outfits: ChefOutfits; day?: KitchenDay; endless?: number };

export const emptyArcade = (): ArcadeSave => ({ progress: { solo: Array<number>(SHIFTS.length).fill(0), coop: Array<number>(SHIFTS.length).fill(0) }, outfits: [{ hat: 'cream', apron: 'cream' }, { hat: 'cream', apron: 'cream' }] });

/** Stars across every shift and both modes (up to 54). */
export const totalStars = (p: Progress): number => (['solo', 'coop'] as const).reduce((sum, mode) => sum + p[mode].reduce((n, score, level) => n + starsFor(score, level, mode), 0), 0);
/** Each newly earned star in the Test Kitchen is worth this much research, at most BONUS_MAX once a day. The arcade is not replayed on the server, so this stays small and bounded. */
export const BONUS_PER_STAR = 5, BONUS_MAX = 10;

/** Best scores only ever go up; outfits are the newest ones the player chose. Today's record is kept only when it is dated `today`. */
export function mergeArcade(saved: ArcadeSave, incoming: ArcadeSave, today?: string): ArcadeSave {
  const best = (a: number[], b: number[]): number[] => SHIFTS.map((_, i) => Math.max(a[i] ?? 0, b[i] ?? 0));
  const days = [saved.day, incoming.day].filter((d): d is KitchenDay => d !== undefined && d.date === today);
  const day = days.length ? { date: days[0].date, best: days.reduce((a, d) => best(a, d.best), Array<number>(SHIFTS.length).fill(0)) } : undefined;
  const endless = Math.max(saved.endless ?? 0, incoming.endless ?? 0);
  const progress = { solo: best(saved.progress.solo, incoming.progress.solo), coop: best(saved.progress.coop, incoming.progress.coop) }, stars = totalStars(progress);
  // A hat pin stays only if the merged scores have earned it (X7): the server's copy of this merge is the check.
  const earned = (o: ChefOutfit): ChefOutfit => pinUnlocked(o.pin, stars) ? o : { hat: o.hat, apron: o.apron };
  return { progress, outfits: [earned(incoming.outfits[0]), earned(incoming.outfits[1])] as ChefOutfits, ...(day ? { day } : {}), ...(endless ? { endless } : {}) };
}
