import type { HeadlineId } from './daily-headline';
import { BANQUET_CHAIN, BANQUET_COURSES, BANQUET_STARS } from './banquet';
import type { HeadlineState, Report, RestaurantState, Shift } from './types';
import { headlineEffects } from './daily-headline';
import { nightRating } from './rating';
import { tonight } from './bills';
import { goalScale, scaled } from './tiers';

/**
 * Stars read the receipt; they never replace profit, wages or the ledger. 1★ is tonight's headline goal, 2★ adds two of
 * the three daily challenges, 3★ adds beating your previous service's profit (or the headline's stretch on a first night).
 * The numbers were set from the bots in `bots.ts` over 28 dates: the plain room clears the easy headlines and misses the
 * hard ones, the room with a second server and some decor clears nearly all of them.
 */
/** `k` is the tier's goal scale (tiers.ts): counts and profits grow with the restaurant, ratings do not. 1 for tiers 1 and 2. */
type Goal = { text: (k: number) => string; met: (r: Report, h: HeadlineState, k: number) => boolean; stretch: number };
const n = scaled;

export const GOALS: Record<HeadlineId, Goal> = {
  quiet: { text: k => `Serve ${n(6, k)} guests and finish in profit`, met: (r, _h, k) => r.served >= n(6, k) && r.profit > 0, stretch: 320 },
  rush: { text: k => `Serve ${n(14, k)} guests and keep the rating at 3.8 or better`, met: (r, _h, k) => r.served >= n(14, k) && r.rating >= 3.8, stretch: 340 },
  rain: { text: () => 'Finish with a rating of 4.0 or better', met: r => r.rating >= 4, stretch: 320 },
  supplier: { text: k => `Make $${n(230, k)} profit despite the butcher`, met: (r, _h, k) => r.profit >= n(230, k), stretch: 290 },
  critic: { text: k => `Every VIP leaves happy and at most ${n(3, k)} guests are missed`, met: (r, h, k) => h.walkouts === 0 && r.missed <= n(3, k), stretch: 360 },
  payday: { text: k => `Make $${n(240, k)} profit while guests feel generous`, met: (r, _h, k) => r.profit >= n(240, k), stretch: 400 },
  inspection: { text: () => 'At most one dirty seat at closing and a rating of 3.5 or better', met: (r, h) => h.dirtyAtClose <= 1 && r.rating >= 3.5, stretch: 340 },
};

/**
 * A player's first three nights have a gentler goal that the starter restaurant meets on its own: it is the first week's curve. A new owner
 * who only taps Open still sees a star and starts a streak; from the fourth night the headline's own goal is the one that counts.
 */
export const FIRST_NIGHTS = 3;
const WELCOME: Goal = { text: () => 'Serve 8 guests', met: r => r.served >= 8, stretch: 0 };
/** The goal line to show for a headline on the player's `night`th service (1 is the first ever). */
export const goalText = (id: HeadlineId, night: number, shift: Shift = 'dinner', k = 1): string => shift === 'banquet' ? BANQUET_STARS[0] : shift === 'lunch' ? LUNCH_STARS[0] : night <= FIRST_NIGHTS ? WELCOME.text(1) : GOALS[id].text(k);
/**
 * A lunch is a short service with no daily challenges, so it has its own three lines, the same on every headline: 1 serve five and finish
 * in profit, 2 a rating of 4 or better, 3 a chain of four good actions at the pass (the hustle meter), which only hands can build.
 */
export const LUNCH_STARS = ['Serve 5 guests and finish in profit', 'Finish with a rating of 4.0 or better', 'Reach a ×4 combo at the pass'] as const;
export const LUNCH_CHAIN = 4;

/**
 * The profit a dinner's third star must beat: the last dinner's, never a lunch's (a one-minute lunch earns far less, so beating it was
 * no feat). Null when there is no earlier dinner: the headline's stretch line counts instead.
 */
export const lastDinnerProfit = (history: readonly Report[]): number | null => { for (let i = history.length - 1; i >= 0; i--) if (!history[i].lunch && !history[i].banquet) return history[i].profit; return null; };

export interface Stars {
  stars: 0 | 1 | 2 | 3;
  goal: boolean;
  challenges: number;
  beatPrevious: boolean;
  goalText: string;
}

export function evaluateStars(report: Report, headline: HeadlineState, previousProfit: number | null, night: number = FIRST_NIGHTS + 1, shift: Shift = 'dinner', chain = 0, k = 1): Stars {
  if (shift === 'banquet') {
    const goal = report.served >= BANQUET_COURSES, good = report.rating >= 4, chained = chain >= BANQUET_CHAIN;
    return { stars: !goal ? 0 : !good ? 1 : !chained ? 2 : 3, goal, challenges: good ? 2 : 0, beatPrevious: chained, goalText: BANQUET_STARS[0] };
  }
  if (shift === 'lunch') {
    const goal = report.served >= 5 && report.profit > 0, good = report.rating >= 4, chained = chain >= LUNCH_CHAIN;
    return { stars: !goal ? 0 : !good ? 1 : !chained ? 2 : 3, goal, challenges: good ? 2 : 0, beatPrevious: chained, goalText: LUNCH_STARS[0] };
  }
  const g = GOALS[headline.id], welcome = night <= FIRST_NIGHTS, goal = welcome ? WELCOME.met(report, headline, 1) || g.met(report, headline, k) : g.met(report, headline, k);
  const challenges = report.challenges.filter(c => c.rewarded).length;
  const beatPrevious = previousProfit === null ? report.profit >= n(g.stretch, k) : report.profit > previousProfit;
  const stars = !goal ? 0 : challenges < 2 ? 1 : !beatPrevious ? 2 : 3;
  return { stars, goal, challenges, beatPrevious, goalText: welcome ? WELCOME.text(1) : g.text(k) };
}

/** `stars * 1_000_000 + rating * 1000`, the leaderboard score: stars first, then rating. */
export const packScore = (stars: number, rating: number): number => stars * 1_000_000 + Math.round(rating * 1000);

/**
 * The three stars as they stand during the night, a preview for the night bar (plan v5, 4.4). It reuses the goal tests and the closing
 * rating with what has happened so far (dirty seats now stand in for dirty seats at closing). The server's replay is the only result.
 */
export type StarPreview = { goal: boolean; challenges: number; beat: boolean; rating: number; beatTarget: number | null; chain: number };
export function previewStars(s: RestaurantState): StarPreview {
  const h = s.headline, fx = headlineEffects(h), dirty = s.dirty.length, walkouts = h?.walkouts ?? 0;
  const rating = nightRating(s, fx, dirty, walkouts), profit = tonight(s).net, served = s.totals.served;
  const previous = lastDinnerProfit(s.history), chain = s.hustle.best;
  if (s.shift === 'banquet') return { goal: served >= BANQUET_COURSES, challenges: rating >= 4 ? 2 : 0, beat: chain >= BANQUET_CHAIN, rating, beatTarget: null, chain };
  if (s.shift === 'lunch') return { goal: served >= 5 && profit > 0, challenges: rating >= 4 ? 2 : 0, beat: chain >= LUNCH_CHAIN, rating, beatTarget: null, chain };
  const night = s.history.length + 1, report = { served, missed: s.totals.missed, profit, rating } as Report;
  const state = { ...(h ?? { id: 'quiet', seed: 0, walkouts: 0, dirtyAtClose: 0 }), dirtyAtClose: dirty } as HeadlineState;
  const k = goalScale(s), g = h ? GOALS[h.id] : null, goal = night <= FIRST_NIGHTS ? WELCOME.met(report, state, 1) || Boolean(g?.met(report, state, k)) : Boolean(g?.met(report, state, k));
  const target = previous ?? (g ? n(g.stretch, k) : null);
  return { goal, challenges: s.dailyChallenges.filter(c => c.rewarded).length, beat: target !== null && (previous === null ? profit >= target : profit > target), rating, beatTarget: target, chain };
}
