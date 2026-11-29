import { CROP_IDS, type CropId } from '../../management/crops';
import { shiftDate, weekday } from '../../management/daily-headline';
import type { Store } from './store';

/**
 * The block: what the subreddit does together. A weekly party fed by every verified star (the lock adds them; nothing else does), with cash
 * gifts at three tiers for those who helped, and a shared fridge where a neighbor can leave one crop a day and another can take one. Counters
 * only, ids only, no names, and nothing here can be negative or written by a client's own claim.
 */
export const PARTY_TIERS = [{ at: 12, reward: 100 }, { at: 40, reward: 200 }, { at: 100, reward: 300 }] as const;
const DAY = 86400, PARTY_TTL = 21 * DAY, FRIDGE_TTL = 3 * DAY;
/** The Monday of the week a date falls in. */
export const weekOf = (date: string): string => shiftDate(date, -((weekday(date) + 6) % 7));
const partyKey = (week: string): string => `party:${week}`, byKey = (week: string): string => `party:${week}:by`, claimKey = (week: string): string => `party:${week}:claimed`;
const fridgeKey = (): string => 'fridge', fridgeDay = (date: string, kind: 'left' | 'took'): string => `fridge:${kind}:${date}`;

/** Add stars a verified service earned. A star taken back (a better result replacing one) is never subtracted: the party only counts up. */
export async function addPartyStars(store: Store, date: string, uid: string, delta: number): Promise<void> {
  if (delta <= 0) return;
  const week = weekOf(date);
  const after = await store.hIncrBy(partyKey(week), 'stars', delta); await store.expire(partyKey(week), PARTY_TTL);
  // Block XP (P22): one for every party tier the community reaches. The counter only goes up.
  const reached = PARTY_TIERS.filter(t => after - delta < t.at && after >= t.at).length;
  if (reached) await store.hIncrBy(BLOCK_KEY, 'xp', reached);
  await store.hIncrBy(byKey(week), uid, delta); await store.expire(byKey(week), PARTY_TTL);
}

/**
 * Block level (plan v5, P22): one counter per community, raised by reaching party tiers. Each level adds 10% to the party gifts, up to
 * +50% at level 6. Street decorations for the level are a later, visual step.
 */
export const BLOCK_KEY = 'block', BLOCK_XP_PER_LEVEL = 3, BLOCK_BONUS = .1, BLOCK_BONUS_MAX = .5;
export const blockLevelOf = (xp: number): number => 1 + Math.floor(xp / BLOCK_XP_PER_LEVEL);
export const partyReward = (reward: number, level: number): number => Math.round(reward * (1 + Math.min(BLOCK_BONUS_MAX, (level - 1) * BLOCK_BONUS)));
export async function blockLevel(store: Store): Promise<{ level: number; xp: number; next: number }> { const xp = Number(await store.hGet(BLOCK_KEY, 'xp') ?? 0); const level = blockLevelOf(xp); return { level, xp, next: level * BLOCK_XP_PER_LEVEL }; }

export type PartyView = { week: string; stars: number; mine: number; tiers: { at: number; reward: number; reached: boolean; claimed: boolean; canClaim: boolean }[] };
export async function partyView(store: Store, date: string, uid: string): Promise<PartyView> {
  const week = weekOf(date), stars = Number(await store.hGet(partyKey(week), 'stars') ?? 0), mine = Number(await store.hGet(byKey(week), uid) ?? 0), { level } = await blockLevel(store);
  const tiers = await Promise.all(PARTY_TIERS.map(async (t, i) => { const claimed = (await store.hGet(claimKey(week), `${uid}:${i}`)) === '1', reached = stars >= t.at; return { at: t.at, reward: partyReward(t.reward, level), reached, claimed, canClaim: reached && !claimed && mine > 0 }; }));
  return { week, stars, mine, tiers };
}
/** Mark a tier claimed. Returns false if it was already, so a gift is paid once. */
export async function claimTier(store: Store, date: string, uid: string, index: number): Promise<boolean> {
  const week = weekOf(date), won = await store.hSetNX(claimKey(week), `${uid}:${index}`, '1'); await store.expire(claimKey(week), PARTY_TTL); return won === 1;
}
export async function unclaimTier(store: Store, date: string, uid: string, index: number): Promise<void> { await store.hDel(claimKey(weekOf(date)), [`${uid}:${index}`]); }

export type FridgeView = { items: Partial<Record<CropId, number>>; left: boolean; took: boolean };
export async function fridgeView(store: Store, date: string, uid: string): Promise<FridgeView> {
  const raw = await store.hGetAll(fridgeKey()), items: Partial<Record<CropId, number>> = {};
  for (const crop of CROP_IDS) { const n = Number(raw[crop] ?? 0); if (n > 0) items[crop] = n; }
  return { items, left: (await store.hGet(fridgeDay(date, 'left'), uid)) === '1', took: (await store.hGet(fridgeDay(date, 'took'), uid)) === '1' };
}
/** Put one in. Once a player a day. */
export async function fridgeLeave(store: Store, date: string, uid: string, crop: CropId): Promise<boolean> {
  if ((await store.hSetNX(fridgeDay(date, 'left'), uid, '1')) !== 1) return false;
  await store.expire(fridgeDay(date, 'left'), 2 * DAY);
  await store.hIncrBy(fridgeKey(), crop, 1); await store.expire(fridgeKey(), FRIDGE_TTL); return true;
}
export async function fridgeUnleave(store: Store, date: string, uid: string, crop: CropId): Promise<void> { await store.hIncrBy(fridgeKey(), crop, -1); await store.hDel(fridgeDay(date, 'left'), [uid]); }
/** Take one out. Once a player a day, and only if there is one: the count never goes below zero. */
export async function fridgeTake(store: Store, date: string, uid: string, crop: CropId): Promise<'ok' | 'empty' | 'already'> {
  if ((await store.hSetNX(fridgeDay(date, 'took'), uid, '1')) !== 1) return 'already';
  await store.expire(fridgeDay(date, 'took'), 2 * DAY);
  const left = await store.hIncrBy(fridgeKey(), crop, -1);
  if (left < 0) { await store.hIncrBy(fridgeKey(), crop, 1); await store.hDel(fridgeDay(date, 'took'), [uid]); return 'empty'; }
  return 'ok';
}
export async function fridgeUntake(store: Store, date: string, uid: string, crop: CropId): Promise<void> { await store.hIncrBy(fridgeKey(), crop, 1); await store.hDel(fridgeDay(date, 'took'), [uid]); }

// ---- help requests (plan v5, P24) ----------------------------------------------------------------------------------------------------
/**
 * Ask the block for one crop, once a day. A neighbor who sends one (once a day) earns XP; the asker collects it into their own pantry.
 * Requests are shown by an opaque token, never by who asked. Nothing is taken from anyone who did not choose to give.
 */
export const HELP_LIST = 8;
export { HELP_XP } from '../../management/crops';
const helpKey = (date: string, part = ''): string => `help:${date}${part}`;
/** An opaque, stable token for a request: who asked is not shown to the street. */
export function helpToken(uid: string, date: string): string { let h = 0x811c9dc5; for (const c of `${uid}|${date}|help`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); }
export type HelpView = { mine: { crop: CropId; filled: boolean; collected: boolean } | null; open: { id: string; crop: CropId }[]; gave: boolean };
export async function helpView(store: Store, date: string, uid: string): Promise<HelpView> {
  const asks = await store.hGetAll(helpKey(date)), filled = await store.hGetAll(helpKey(date, ':filled')), got = await store.hGetAll(helpKey(date, ':got'));
  const own = asks[uid] as CropId | undefined;
  const open = Object.entries(asks).filter(([who, crop]) => who !== uid && !filled[who] && (CROP_IDS as readonly string[]).includes(crop)).slice(0, HELP_LIST).map(([who, crop]) => ({ id: helpToken(who, date), crop: crop as CropId }));
  return { mine: own ? { crop: own, filled: Boolean(filled[uid]), collected: got[uid] === '1' } : null, open, gave: (await store.hGet(helpKey(date, ':gave'), uid)) === '1' };
}
export async function helpAsk(store: Store, date: string, uid: string, crop: CropId): Promise<boolean> {
  const ok = (await store.hSetNX(helpKey(date), uid, crop)) === 1; await store.expire(helpKey(date), FRIDGE_TTL); return ok;
}
/** Fill a request by its token. Returns the asker's id, or a reason it could not be filled. */
export async function helpGive(store: Store, date: string, giver: string, token: string): Promise<{ asker: string; crop: CropId } | string> {
  const asks = await store.hGetAll(helpKey(date)), entry = Object.entries(asks).find(([who]) => helpToken(who, date) === token);
  if (!entry) return 'That request has gone.';
  const [asker, crop] = entry as [string, CropId];
  if (asker === giver) return 'That is your own request.';
  if ((await store.hSetNX(helpKey(date, ':gave'), giver, '1')) !== 1) return 'You already helped someone today.';
  await store.expire(helpKey(date, ':gave'), FRIDGE_TTL);
  if ((await store.hSetNX(helpKey(date, ':filled'), asker, giver)) !== 1) { await store.hDel(helpKey(date, ':gave'), [giver]); return 'Someone got there first.'; }
  await store.expire(helpKey(date, ':filled'), FRIDGE_TTL);
  return { asker, crop };
}
export async function helpUngive(store: Store, date: string, giver: string, asker: string): Promise<void> { await store.hDel(helpKey(date, ':gave'), [giver]); await store.hDel(helpKey(date, ':filled'), [asker]); }
/** Collect what a neighbor sent. Once. */
export async function helpCollect(store: Store, date: string, uid: string): Promise<CropId | string> {
  const crop = await store.hGet(helpKey(date), uid) as CropId | undefined;
  if (!crop || !(await store.hGet(helpKey(date, ':filled'), uid))) return 'Nobody has sent it yet.';
  if ((await store.hSetNX(helpKey(date, ':got'), uid, '1')) !== 1) return 'You already collected it.';
  await store.expire(helpKey(date, ':got'), FRIDGE_TTL); return crop;
}
export async function helpUncollect(store: Store, date: string, uid: string): Promise<void> { await store.hDel(helpKey(date, ':got'), [uid]); }
