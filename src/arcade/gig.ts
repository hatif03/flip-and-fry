import { CROPS, CROP_IDS, type CropId } from '../management/crops';
import { dayOfYear } from '../management/daily-headline';
import { SHIFTS, starsFor, targets } from '../game/config';
import type { Progress } from '../game/types';
import { shiftOfDay } from './daily-shift';

/**
 * The catering gig (plan v5, K2): today's Test Kitchen shift is a neighbor's catering order. Reach its first star line in solo once today
 * and the restaurant is paid a little cash, some XP and a produce gift. The kitchen is not replayed, so the payout is small, once a day,
 * and checked by the server against the stored kitchen save, never against a number sent with the claim.
 */
export const GIG_CASH = [60, 100, 150] as const, GIG_XP = 15, GIG_GIFT = 2;
export type Gig = { level: number; name: string; target: number; cash: number; xp: number; gift: { crop: CropId; n: number } };
/** Today's solo bests per shift, kept in the kitchen save for the gig. Only today's date is ever accepted by the server. */
export type KitchenDay = { date: string; best: number[] };

const unlockedBy = (progress: Progress) => (level: number): boolean => level === 0 || starsFor(progress.solo[level - 1] ?? 0, level - 1, 'solo') >= 1;

export function gigFor(date: string, progress: Progress, worldLevel: number): Gig {
  const level = shiftOfDay(date, unlockedBy(progress));
  const crops = CROP_IDS.filter(c => CROPS[c].level <= Math.max(1, worldLevel)), crop = crops[dayOfYear(date).index % crops.length];
  return { level, name: SHIFTS[level].name, target: targets(level, 'solo')[0], cash: GIG_CASH[level], xp: GIG_XP, gift: { crop, n: GIG_GIFT } };
}

/** Whether today's kitchen record meets the gig. */
export const gigMet = (gig: Gig, day: KitchenDay | undefined, date: string): boolean => day?.date === date && (day.best[gig.level] ?? 0) >= gig.target;

/**
 * Hands-on batch (plan v5, K5): each star today's solo kitchen record holds (its best stars on any one shift, at most three) takes
 * HANDS_MINUTES off one workshop batch, once a day for each good. Checked by the server against the stored kitchen save.
 */
export const HANDS_MINUTES = 30;
export const handsStars = (day: KitchenDay | undefined, date: string): number => day?.date === date ? Math.min(3, Math.max(0, ...day.best.map((score, level) => starsFor(score, level, 'solo')))) : 0;

/** A new solo result folded into today's record (a new date starts it again). */
export function recordDay(day: KitchenDay | undefined, date: string, level: number, score: number): KitchenDay {
  const best = day?.date === date ? [...day.best] : SHIFTS.map(() => 0);
  best[level] = Math.max(best[level] ?? 0, score);
  return { date, best };
}
