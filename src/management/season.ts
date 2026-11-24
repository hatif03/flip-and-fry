/**
 * The season track (plan v5, P21): four weeks, thirty steps, moved only by verified stars (the same gain rule as lifetime stars: a
 * replayed service adds only what it beat) and by full daily rounds. Rewards are titles and a trophy, never money (decision 11). Kept in
 * the player's world record; a new season starts at zero when the date crosses into it, so no scheduler is needed.
 */
export const SEASON_DAYS = 28, SEASON_STEPS = 30, POINTS_PER_STEP = 6, ROUND_POINTS = 2;
/** Monday 30 November 2026: season 1 starts here. */
const EPOCH = Date.UTC(2026, 10, 30);
export type Season = { id: number; points: number };
export const SEASON_TITLES: Record<number, string> = { 10: 'Season regular', 20: 'Season favorite', 30: 'Season legend' };

const daysSince = (date: string): number => Math.floor((Date.parse(`${date}T00:00:00Z`) - EPOCH) / 86400000);
export const seasonId = (date: string): number => Math.max(1, Math.floor(daysSince(date) / SEASON_DAYS) + 1);
export const seasonDaysLeft = (date: string): number => SEASON_DAYS - (((daysSince(date) % SEASON_DAYS) + SEASON_DAYS) % SEASON_DAYS);
/** The season as of `date`: a record from an earlier season starts again at zero. */
export const seasonFor = (s: Season | undefined, date: string): Season => s && s.id === seasonId(date) ? s : { id: seasonId(date), points: 0 };
export const seasonStep = (s: Season): number => Math.min(SEASON_STEPS, Math.floor(s.points / POINTS_PER_STEP));
export const addSeason = (s: Season | undefined, date: string, points: number): Season => { const now = seasonFor(s, date); return points > 0 ? { ...now, points: now.points + points } : now; };
/** The title earned so far this season, if any. */
export const seasonTitle = (s: Season): string | null => { const step = seasonStep(s); let title: string | null = null; for (const [at, t] of Object.entries(SEASON_TITLES)) if (step >= Number(at)) title = t; return title; };
export const nextTitle = (s: Season): { at: number; title: string } | null => { const step = seasonStep(s); const e = Object.entries(SEASON_TITLES).find(([at]) => step < Number(at)); return e ? { at: Number(e[0]), title: e[1] } : null; };
