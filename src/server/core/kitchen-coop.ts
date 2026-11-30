import { createDailyHeadline, type HeadlineId } from '../../management/daily-headline';
import { SHIFTS } from '../../game/config';
import { utcDate, type Deps, type Fail, type Player } from './game';
import { withinRate } from './store';

/**
 * Online kitchen co-op rooms (plan v5, V4). The host opens a room for one shift; a friend joins it by the host's username. The server only
 * relays: the helper's input requests to the host, and the host's stamped inputs and heartbeats to everyone, over one realtime channel.
 * The lockstep itself (src/game/kitchen-coop.ts) keeps both kitchens one. The kitchen is not scored on the server, so nothing here pays.
 */
type Room = { hostId: string; host: string; helperId: string | null; helper: string | null; level: number; date: string; headline: HeadlineId };
export type KitchenRoom = { channel: string; level: number; date: string; headline: HeadlineId; host: string; helper: string | null };
export type Send = (channel: string, message: unknown) => Promise<void>;
const TTL = 3600, roomKey = (uid: string): string => `kcoop:${uid}`, NAMES = 'kcoop:names';
export const kitchenChannel = (hostId: string): string => `kcoop_${hostId}`;
const fail = (status: Fail['status'], error: string): Fail => ({ ok: false, status, error });
const view = (r: Room): KitchenRoom => ({ channel: kitchenChannel(r.hostId), level: r.level, date: r.date, headline: r.headline, host: r.host, helper: r.helper });
async function load(deps: Deps, hostId: string): Promise<Room | null> { const raw = await deps.store.get(roomKey(hostId)); try { return raw ? JSON.parse(raw) as Room : null; } catch { return null; } }
async function save(deps: Deps, r: Room): Promise<void> { await deps.store.set(roomKey(r.hostId), JSON.stringify(r), { expiration: new Date(deps.now() + TTL * 1000) }); }

export async function startKitchenRoom(deps: Deps, host: Player, level: unknown): Promise<{ ok: true; value: KitchenRoom } | Fail> {
  if (!(await withinRate(deps.store, `rate:kcoop-start:${host.id}`, 6, 60))) return fail(429, 'Slow down a little and try again.');
  if (!Number.isInteger(level) || (level as number) < 0 || (level as number) >= SHIFTS.length) return fail(400, 'Pick a shift.');
  const date = utcDate(deps.now()), room: Room = { hostId: host.id, host: host.name, helperId: null, helper: null, level: level as number, date, headline: createDailyHeadline(date).id };
  await save(deps, room); await deps.store.hSet(NAMES, { [host.name.toLowerCase()]: host.id }); await deps.store.expire(NAMES, TTL);
  return { ok: true, value: view(room) };
}
export async function joinKitchenRoom(deps: Deps, user: Player, hostName: unknown, send: Send): Promise<{ ok: true; value: KitchenRoom } | Fail> {
  if (!(await withinRate(deps.store, `rate:kcoop-join:${user.id}`, 10, 60))) return fail(429, 'Slow down a little and try again.');
  const id = typeof hostName === 'string' ? await deps.store.hGet(NAMES, hostName.replace(/^u\//, '').toLowerCase()) : undefined, room = id ? await load(deps, id) : null;
  if (!room) return fail(409, 'That cook has no kitchen open for co-op. Ask them to tap Host online.');
  if (room.hostId === user.id) return fail(409, 'This is your own kitchen.');
  if (room.helperId && room.helperId !== user.id) return fail(409, 'Someone is already cooking there.');
  const joined = { ...room, helperId: user.id, helper: user.name }; await save(deps, joined);
  await send(kitchenChannel(room.hostId), { kind: 'joined', helper: user.name });
  return { ok: true, value: view(joined) };
}
/** The helper's input change, relayed to the host to be stamped. */
export async function relayKitchenRequest(deps: Deps, user: Player, hostId: unknown, bits: unknown, send: Send): Promise<{ ok: true; value: { relayed: true } } | Fail> {
  if (!(await withinRate(deps.store, `rate:kcoop:${user.id}`, 400, 10))) return fail(429, 'Slow down a little.');
  const room = typeof hostId === 'string' ? await load(deps, hostId) : null;
  if (!room || room.helperId !== user.id) return fail(409, 'You are not cooking in that kitchen.');
  if (!Number.isInteger(bits) || (bits as number) < 0 || (bits as number) >= 1 << 13) return fail(400, 'Invalid input.');
  await send(kitchenChannel(room.hostId), { kind: 'req', bits }); return { ok: true, value: { relayed: true } };
}
/** The host's stamped input or heartbeat, relayed to everyone in the room. */
export async function relayKitchenHost(deps: Deps, user: Player, message: unknown, send: Send): Promise<{ ok: true; value: { relayed: true } } | Fail> {
  if (!(await withinRate(deps.store, `rate:kcoop:${user.id}`, 400, 10))) return fail(429, 'Slow down a little.');
  const room = await load(deps, user.id); if (!room) return fail(409, 'Your kitchen is not open for co-op.');
  const m = message as { kind?: unknown; step?: unknown; tick?: unknown; hash?: unknown } | null;
  const step = m?.kind === 'commit' && Array.isArray(m.step) && m.step.length === 3 && m.step.every(Number.isInteger) ? m.step as number[] : null;
  if (step) { await send(kitchenChannel(user.id), { kind: 'commit', step }); return { ok: true, value: { relayed: true } }; }
  if (m?.kind === 'horizon' && Number.isInteger(m.tick) && typeof m.hash === 'string' && /^[0-9a-f]{8}$/.test(m.hash)) { await send(kitchenChannel(user.id), { kind: 'horizon', tick: m.tick, hash: m.hash }); return { ok: true, value: { relayed: true } }; }
  return fail(400, 'Invalid message.');
}
export async function endKitchenRoom(deps: Deps, user: Player, hostId: unknown, send: Send): Promise<{ ok: true; value: { ended: true } } | Fail> {
  const id = typeof hostId === 'string' ? hostId : user.id, room = await load(deps, id);
  if (!room || (room.hostId !== user.id && room.helperId !== user.id)) return fail(409, 'There is no room to leave.');
  if (room.hostId === user.id) await deps.store.del(roomKey(id)); else await save(deps, { ...room, helperId: null, helper: null });
  await send(kitchenChannel(id), { kind: 'end', by: user.name }); return { ok: true, value: { ended: true } };
}
