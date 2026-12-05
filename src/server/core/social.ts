import { ARCADE_MODES, arcadeComment } from '../../game/arcade-comment';
import { uploadKitchenImage, type MediaApi } from './media';
import { SHIFTS } from '../../game/config';
import type { Mode } from '../../game/types';
import { cleanNote, flairForStreak, FLAIR, receiptComment } from '../../management/social';
import { loadArcade } from './arcade';
import type { StoredRun } from '../../shared/api';
import { POSTS_KEY } from './daily-post';
import { keys, runOfDay, streakFor, utcDate, type Deps, type Fail, type Player } from './game';
import { withinRate } from './store';

/**
 * The things a player can post, each from its own explicit button. Rules from Reddit's user-action policy: ask first (the client shows
 * the exact text), act only after a tap, keep comment, flair and follow separate, never gate play on any of them. The Reddit calls
 * sit behind this adapter so the rules are tested without Reddit.
 */
export interface SocialApi {
  /** Comment as the player. Before the app is approved Reddit posts it as the app account, so the text then names the player. */
  comment(parentId: string, text: string, player: string): Promise<{ id: string }>;
  setFlair(username: string, text: string, background: string): Promise<void>;
  subscribe(): Promise<void>;
}
export const COMMENTS_KEY = 'comments';
const commented = (date: string) => `commented:${date}`;
const TTL = 45 * 86400;
const fail = (status: Fail['status'], error: string): Fail => ({ ok: false, status, error });
const limited = async (deps: Deps, uid: string, action: string): Promise<Fail | null> => (await withinRate(deps.store, `rate:${action}:${uid}`, 6, 60)) ? null : fail(429, 'Slow down a little and try again.');

/** The exact comment, built from the stored receipt. The client previews this same text before anything is sent. */
export async function commentPreview(deps: Deps, user: Player, note: string): Promise<{ ok: true; value: { text: string; reply: boolean } } | Fail> {
  const cleaned = cleanNote(note); if ('error' in cleaned) return fail(400, cleaned.error);
  const date = utcDate(deps.now()), raw = (await runOfDay(deps.store, date, user.id, ['dinner', 'banquet']))?.raw; // results are posted for a dinner or a banquet, as the card offers
  if (!raw) return fail(409, 'Finish a service today to post a result.');
  const run = JSON.parse(raw) as StoredRun, streak = await streakFor(deps.store, user.id, date);
  const line = receiptComment({ name: run.name, style: run.style, award: run.night.award.title, rating: run.report.rating, streak });
  return { ok: true, value: { text: cleaned.note ? `${line}\n\n${cleaned.note}` : line, reply: !cleaned.note } };
}

/** Post today's result as the player: a reply to the sticky results comment, or a top-level comment if they added a note. One a day. */
export async function postResult(deps: Deps, api: SocialApi, user: Player, note = ''): Promise<{ ok: true; value: { commentId: string; text: string } } | Fail> {
  const guard = await limited(deps, user.id, 'comment'); if (guard) return guard;
  const preview = await commentPreview(deps, user, note); if ('error' in preview) return preview;
  const date = utcDate(deps.now()), post = await deps.store.hGet(POSTS_KEY, date), stored = post ? JSON.parse(post) as { postId?: string; stickyId?: string | null } : null;
  if (!stored?.postId) return fail(409, 'Today’s post is not ready yet.');
  // The claim comes first, so two quick taps can never post twice.
  if ((await deps.store.hSetNX(commented(date), user.id, 'pending')) === 0) return fail(409, 'You already posted today’s result.');
  await deps.store.expire(commented(date), TTL);
  try {
    const parent = preview.value.reply ? (stored.stickyId ?? stored.postId) : stored.postId, made = await api.comment(parent, preview.value.text, user.name);
    await deps.store.hSet(COMMENTS_KEY, { [made.id]: `${user.id}:${date}` });
    await deps.store.hSet(commented(date), { [user.id]: made.id });
    const found = await runOfDay(deps.store, date, user.id, ['dinner', 'banquet']);
    if (found) await deps.store.hSet(keys.runs(date, found.shift), { [user.id]: JSON.stringify({ ...(JSON.parse(found.raw) as StoredRun), commentId: made.id }) });
    return { ok: true, value: { commentId: made.id, text: preview.value.text } };
  } catch (error) {
    console.error('[comment] result', error instanceof Error ? error.message : error);
    await deps.store.hDel(commented(date), [user.id]); // release, so the player can try again
    return fail(500, error instanceof Error ? 'Reddit could not post the comment.' : 'Could not post.');
  }
}

// ---- a Test Kitchen result, as a comment --------------------------------------------------------------------------------------
const arcadeCommented = (date: string): string => `arcade-commented:${date}`;
async function arcadeText(deps: Deps, user: Player, level: unknown, mode: unknown): Promise<{ ok: true; value: string } | Fail> {
  if (!Number.isInteger(level) || (level as number) < 0 || (level as number) >= SHIFTS.length || !ARCADE_MODES.includes(mode as Mode)) return fail(400, 'That shift does not exist.');
  const best = (await loadArcade(deps, user)).value.progress[mode as Mode][level as number];
  return best > 0 ? { ok: true, value: arcadeComment(level as number, mode as Mode, best) } : fail(409, 'Play that shift first.');
}
/** The exact line that would be posted, for the confirm step. */
export const arcadePreview = arcadeText;
/** Post a Test Kitchen best as the player, under today's results comment. One a day, its own button, separate from the restaurant's result. */
/** `image` (V6): the player's scorecard as a small PNG data URI, uploaded and linked under the line; a bad or failed picture leaves the line alone. */
export async function postArcadeResult(deps: Deps, api: SocialApi, user: Player, level: unknown, mode: unknown, image?: unknown, media: MediaApi | null = null): Promise<{ ok: true; value: { commentId: string; text: string; picture: boolean } } | Fail> {
  const guard = await limited(deps, user.id, 'comment'); if (guard) return guard;
  const text = await arcadeText(deps, user, level, mode); if ('error' in text) return text;
  const date = utcDate(deps.now()), post = await deps.store.hGet(POSTS_KEY, date), stored = post ? JSON.parse(post) as { postId?: string; stickyId?: string | null } : null;
  if (!stored?.postId) return fail(409, 'Today’s post is not ready yet.');
  if ((await deps.store.hSetNX(arcadeCommented(date), user.id, 'pending')) === 0) return fail(409, 'You already posted a Test Kitchen result today.');
  await deps.store.expire(arcadeCommented(date), TTL);
  const picture = image === undefined ? undefined : await uploadKitchenImage(media, image), body = picture ? `${text.value}\n\n[My scorecard](${picture})` : text.value;
  try { const made = await api.comment(stored.stickyId ?? stored.postId, body, user.name); await deps.store.hSet(arcadeCommented(date), { [user.id]: made.id }); return { ok: true, value: { commentId: made.id, text: body, picture: Boolean(picture) } }; }
  catch (error) { console.error('[comment] kitchen', error instanceof Error ? error.message : error); await deps.store.hDel(arcadeCommented(date), [user.id]); return fail(500, 'Reddit could not post the comment.'); }
}

/** Set the player's flair from their streak. The flair is a reward for a real streak, never for a comment or a vote. */
export async function wearFlair(deps: Deps, api: SocialApi, user: Player): Promise<{ ok: true; value: { text: string } } | Fail> {
  const guard = await limited(deps, user.id, 'flair'); if (guard) return guard;
  const text = flairForStreak(await streakFor(deps.store, user.id, utcDate(deps.now())));
  if (!text) return fail(409, 'Earn a star today to start a streak, then you can wear the flair.');
  try { await api.setFlair(user.name, text, FLAIR.background); return { ok: true, value: { text } }; } catch { return fail(500, 'Reddit could not set your flair here.'); }
}

/** Follow this kitchen's community. Its own button; skipping it changes nothing. There is no API to ask whether they already do. */
export async function follow(deps: Deps, api: SocialApi, user: Player): Promise<{ ok: true; value: { followed: true } } | Fail> {
  const guard = await limited(deps, user.id, 'follow'); if (guard) return guard;
  // Before Reddit approves the app it refuses this for everyone (seen 5 Dec); Reddit's own Join button always works.
  try { await api.subscribe(); } catch (error) { console.error('[follow]', error instanceof Error ? error.message : error); return fail(500, 'Reddit could not follow for you. Use Join at the top of the post.'); }
  await deps.store.set(`subscribed:${user.id}`, '1', { expiration: new Date(deps.now() + 30 * 86400 * 1000) });
  return { ok: true, value: { followed: true } };
}

// ---- deletion ---------------------------------------------------------------------------------------------------------------
// Triggers can fire more than once, so both are idempotent.

/** A deleted comment drops its stored id everywhere, and the player may post again. */
export async function commentDeleted(deps: Deps, commentId: string): Promise<void> {
  const owner = await deps.store.hGet(COMMENTS_KEY, commentId); if (!owner) return;
  const [uid, date] = owner.split(':');
  const rawRun = await deps.store.hGet(keys.runs(date), uid);
  if (rawRun) { const { commentId: _gone, ...run } = JSON.parse(rawRun) as StoredRun; void _gone; await deps.store.hSet(keys.runs(date), { [uid]: JSON.stringify(run) }); }
  await deps.store.hDel(commented(date), [uid]); await deps.store.hDel(COMMENTS_KEY, [commentId]);
}

/** A deleted daily post is forgotten, so the next request creates today's post again instead of pointing at a dead one. */
export async function postDeleted(deps: Deps, postId: string): Promise<void> {
  const all = await deps.store.hGetAll(POSTS_KEY), dates = Object.entries(all).filter(([, raw]) => { try { return (JSON.parse(raw) as { postId?: string }).postId === postId; } catch { return false; } }).map(([date]) => date);
  if (dates.length) await deps.store.hDel(POSTS_KEY, dates);
}
