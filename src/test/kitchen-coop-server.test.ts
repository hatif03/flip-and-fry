import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenEngine } from '@/game/engine';
import { KitchenCoopGuest, KitchenCoopHost, prepareCoop } from '@/game/kitchen-coop';
import { kitchenStateHash } from '@/game/kitchen-replay';
import { endKitchenRoom, joinKitchenRoom, kitchenChannel, relayKitchenHost, relayKitchenRequest, startKitchenRoom, type KitchenRoom } from '@/server/core/kitchen-coop';
import type { Deps, Player } from '@/server/core/game';
import { FakeStore } from './fake-store';

/** V4: two accounts cook one kitchen through the server's relay and one realtime channel. */
const alice: Player = { id: 't2_alice', name: 'alice' }, bob: Player = { id: 't2_bob', name: 'bob' }, carol: Player = { id: 't2_carol', name: 'carol' };
let store: FakeStore, deps: Deps, channel: { name: string; message: unknown }[];
const send = async (name: string, message: unknown): Promise<void> => { channel.push({ name, message }); };
const storage = new Map<string, string>();
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 12); deps = { store, now: () => store.now }; channel = []; storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); });

describe('online kitchen co-op through the server', () => {
  it('alice hosts, bob joins by her name, and their two kitchens stay one through the relay', async () => {
    const room = good(await startKitchenRoom(deps, alice, 2)), joined: KitchenRoom = good(await joinKitchenRoom(deps, bob, 'u/Alice', send));
    expect(joined).toMatchObject({ channel: kitchenChannel(alice.id), level: 2, host: 'alice', helper: 'bob' }); expect(channel[0]).toMatchObject({ message: { kind: 'joined', helper: 'bob' } });
    const hostEngine = new KitchenEngine(), guestEngine = new KitchenEngine(); prepareCoop(hostEngine, room.level, room.date, room.headline); prepareCoop(guestEngine, joined.level, joined.date, joined.headline);
    const pending: Promise<unknown>[] = []; let guest!: KitchenCoopGuest;
    const host = new KitchenCoopHost(hostEngine, { commit: step => { pending.push(relayKitchenHost(deps, alice, { kind: 'commit', step }, send).then(good)); }, horizon: (tick, hash) => { pending.push(relayKitchenHost(deps, alice, { kind: 'horizon', tick, hash }, send).then(good)); } });
    // eslint-disable-next-line prefer-const -- assigned once, after the host that refers to it
    guest = new KitchenCoopGuest(guestEngine, { request: bits => { pending.push(relayKitchenRequest(deps, bob, alice.id, bits, send).then(good)); } });
    const deliver = async (): Promise<void> => {
      await Promise.all(pending.splice(0)); const batch = channel.splice(0);
      for (const { name, message } of batch) { expect(name).toBe(kitchenChannel(alice.id)); const m = message as { kind: string; step?: [number, number, number]; tick?: number; hash?: string; bits?: number };
        if (m.kind === 'commit') guest.commit(m.step!); else if (m.kind === 'horizon') guest.horizon(m.tick!, m.hash!); else if (m.kind === 'req') host.request(m.bits!); }
    };
    for (let t = 0; t < 600; t++) {
      host.step({ x: t % 40 < 20 ? 1 : -1, y: 0, pick: t % 37 === 0, work: t % 9 < 4, dash: false });
      guest.input({ x: 0, y: t % 50 < 25 ? 1 : -1, pick: t % 29 === 0, work: false, dash: false });
      await deliver(); guest.step();
    }
    for (let i = 0; i < 700 && guest.ticks < host.ticks; i++) { await deliver(); if (!guest.step()) break; }
    expect(guest.ticks).toBe(host.ticks); expect(guest.desynced).toBe(false); expect(kitchenStateHash(guestEngine)).toBe(kitchenStateHash(hostEngine));
    expect(host.log.some(([, chef]) => chef === 1)).toBe(true); // bob's hands really cooked
    good(await endKitchenRoom(deps, alice, undefined, send)); expect(await joinKitchenRoom(deps, bob, 'alice', send)).toMatchObject({ ok: false, status: 409 });
  });
  it('refuses a stranger, a second helper, your own room and a helper pretending to host', async () => {
    good(await startKitchenRoom(deps, alice, 0)); good(await joinKitchenRoom(deps, bob, 'alice', send));
    expect(await joinKitchenRoom(deps, carol, 'alice', send)).toMatchObject({ ok: false, status: 409 });
    expect(await joinKitchenRoom(deps, alice, 'alice', send)).toMatchObject({ ok: false, status: 409 });
    expect(await relayKitchenRequest(deps, carol, alice.id, 5, send)).toMatchObject({ ok: false, status: 409 });
    expect(await relayKitchenHost(deps, bob, { kind: 'commit', step: [1, 0, 5] }, send)).toMatchObject({ ok: false, status: 409 });
    expect(await relayKitchenRequest(deps, bob, alice.id, 1 << 13, send)).toMatchObject({ ok: false, status: 400 });
    expect(await relayKitchenHost(deps, alice, { kind: 'commit', step: [1, 0, 'x'] }, send)).toMatchObject({ ok: false, status: 400 });
    expect(await startKitchenRoom(deps, alice, 9)).toMatchObject({ ok: false, status: 400 });
  });
});
