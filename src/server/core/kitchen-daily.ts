import { createDailyHeadline } from '../../management/daily-headline';
import { dailyLevel, replayKitchen, validLog } from '../../game/kitchen-replay';
import { utcDate, type Deps, type Fail, type Player } from './game';
import { withinRate } from './store';
import { addPartyStars } from './block';
import { starsFor } from '../../game/config';

/** V5: a Daily Kitchen run's stars count for the block party (and through it the block level): only the stars above your best today, so at most 3 a day each. */
export const KITCHEN_PARTY_MAX = 3;

/**
 * The Daily Kitchen on the server (plan v5, V2). A run arrives as an input log; the server replays it with the same engine and keeps
 * only what the replay scored, never a number the client sends. The day's board holds replayed bests only; a streak counts the days in a
 * row with a replayed run. The kitchen's other rewards (gig, research bonus) are unchanged and stay bounded.
 */
const TTL = 3 * 86400, BOARD_SIZE = 10;
const bestKey = (date: string): string => `kdaily:${date}`, boardKey = (date: string): string => `kboard:${date}`, namesKey = (date: string): string => `kdaily:names:${date}`;
const streakKey = (uid: string): string => `kstreak:${uid}`, logsKey = (date: string): string => `kdaily:logs:${date}`;
const fail = (status: Fail['status'], error: string): Fail => ({ ok: false, status, error });
const dayBefore = (date: string): string => utcDate(Date.parse(`${date}T12:00:00Z`) - 86400000);
export type DailyBoard = { date: string; level: number; top: { name: string; score: number }[]; mine: number | null; rank: number | null; streak: number };

async function board(deps: Deps, user: Player, date: string): Promise<DailyBoard> {
  const rows = await deps.store.zRange(boardKey(date), 0, -1, { reverse: true, by: 'rank' }), names = await deps.store.hGetAll(namesKey(date));
  const index = rows.findIndex(r => r.member === user.id), raw = await deps.store.get(streakKey(user.id));
  const streak = raw ? JSON.parse(raw) as { last: string; count: number } : null, live = streak && (streak.last === date || streak.last === dayBefore(date)) ? streak.count : 0;
  return { date, level: dailyLevel(date), top: rows.slice(0, BOARD_SIZE).map(r => ({ name: names[r.member] ?? 'a cook', score: r.score })), mine: index >= 0 ? rows[index].score : null, rank: index >= 0 ? index + 1 : null, streak: live };
}
export async function dailyBoard(deps: Deps, user: Player): Promise<{ ok: true; value: DailyBoard }> { return { ok: true, value: await board(deps, user, utcDate(deps.now())) }; }

export async function submitDaily(deps: Deps, user: Player, body: unknown): Promise<{ ok: true; value: DailyBoard & { score: number; stars: number; party: number } } | Fail> {
  if (!(await withinRate(deps.store, `rate:kdaily:${user.id}`, 6, 60))) return fail(429, 'Slow down a little and try again.');
  const log = (body as { log?: unknown } | null)?.log, date = utcDate(deps.now());
  if (!validLog(log)) return fail(400, 'That shift log is not valid.');
  if (log.date !== date || log.level !== dailyLevel(date) || log.mode !== 'solo' || log.headline !== createDailyHeadline(date).id) return fail(409, 'That is not today’s Daily Kitchen.');
  const r = replayKitchen(log); if ('error' in r) return fail(400, r.error);
  const prev = Number(await deps.store.hGet(bestKey(date), user.id) ?? -Infinity), before = Number.isFinite(prev) ? starsFor(prev, log.level, 'solo') : 0;
  const party = Math.max(0, Math.min(KITCHEN_PARTY_MAX, r.stars) - before);
  if (party) await addPartyStars(deps.store, date, user.id, party);
  if (r.score > prev) {
    await deps.store.hSet(bestKey(date), { [user.id]: String(r.score) }); await deps.store.hSet(namesKey(date), { [user.id]: user.name });
    await deps.store.hSet(logsKey(date), { [user.id]: JSON.stringify(log) }); // the run behind the best, for ghosts (V3)
    await deps.store.zAdd(boardKey(date), { member: user.id, score: r.score });
    for (const k of [bestKey(date), namesKey(date), boardKey(date), logsKey(date)]) await deps.store.expire(k, TTL);
  }
  const raw = await deps.store.get(streakKey(user.id)), was = raw ? JSON.parse(raw) as { last: string; count: number } : null;
  if (was?.last !== date) await deps.store.set(streakKey(user.id), JSON.stringify({ last: date, count: was?.last === dayBefore(date) ? was.count + 1 : 1 }));
  return { ok: true, value: { ...(await board(deps, user, date)), score: r.score, stars: r.stars, party } };
}

/** A ghost (V3): today's best run, or a named player's best, as its log. Only replayed runs are ever stored, so a ghost is a real run. */
export async function dailyGhost(deps: Deps, name?: string): Promise<{ ok: true; value: { name: string; score: number; log: unknown } } | Fail> {
  const date = utcDate(deps.now()), names = await deps.store.hGetAll(namesKey(date));
  const uid = name ? Object.keys(names).find(id => names[id].toLowerCase() === name.toLowerCase()) : (await deps.store.zRange(boardKey(date), 0, 0, { reverse: true, by: 'rank' }))[0]?.member;
  const raw = uid ? await deps.store.hGet(logsKey(date), uid) : undefined;
  if (!uid || !raw) return fail(409, name ? `u/${name} has no Daily Kitchen run today.` : 'Nobody has run today’s Daily Kitchen yet.');
  return { ok: true, value: { name: names[uid], score: Number(await deps.store.hGet(bestKey(date), uid)), log: JSON.parse(raw) } };
}
