import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenEngine } from '@/game/engine';
import { COOP_DELAY, KitchenCoopGuest, KitchenCoopHost, prepareCoop, type CoopStep } from '@/game/kitchen-coop';
import { kitchenStateHash } from '@/game/kitchen-replay';
import type { PlayerInput } from '@/game/types';

/** V4: the lockstep rig: two kitchens, one pretend network with lag, random hands on both sides; they must end as one kitchen. */
const storage = new Map<string, string>();
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); });
type Message = { at: number; to: 'host' | 'guest'; deliver: () => void };

function rig(lag: (n: number) => number, seed: number) {
  const net: Message[] = []; let now = 0, sent = 0;
  const post = (to: Message['to'], deliver: () => void): void => { const at = Math.max(now + lag(sent++), ...net.filter(m => m.to === to).map(m => m.at)); net.push({ at, to, deliver }); }; // in order, late
  const hostEngine = new KitchenEngine(), guestEngine = new KitchenEngine();
  prepareCoop(hostEngine, 1, '2026-12-09', 'rush'); prepareCoop(guestEngine, 1, '2026-12-09', 'rush');
  // eslint-disable-next-line prefer-const -- assigned once, after the host that refers to it
  let guest!: KitchenCoopGuest;
  const host = new KitchenCoopHost(hostEngine, { commit: (step: CoopStep) => post('guest', () => guest.commit(step)), horizon: (tick, hash) => post('guest', () => guest.horizon(tick, hash)) });
  guest = new KitchenCoopGuest(guestEngine, { request: bits => post('host', () => host.request(bits)) });
  let r = seed; const rnd = (): number => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  const hand = (): PlayerInput => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, pick: rnd() < .25, work: rnd() < .4, dash: rnd() < .04 });
  let hostHand = hand(), guestHand = hand(), stalls = 0;
  for (; now < 8000 && (hostEngine.state.phase === 'playing' || guestEngine.state.phase === 'playing'); now++) {
    if (now % 5 === 0) { hostHand = hand(); guestHand = hand(); }
    if (hostEngine.state.phase === 'playing') host.step(hostHand); hostHand = { ...hostHand, pick: false, dash: false };
    guest.input(guestHand); guestHand = { ...guestHand, pick: false, dash: false };
    for (const m of net.filter(x => x.at <= now)) { m.deliver(); net.splice(net.indexOf(m), 1); }
    for (let k = 0; k < 2 && guestEngine.state.phase === 'playing'; k++) if (!guest.step()) { stalls++; break; }
  }
  return { hostEngine, guestEngine, guest, stalls, steps: host.log.length };
}

describe('online kitchen co-op in lockstep', () => {
  for (const [name, lag] of [['a quick network', () => 1], ['a slow, uneven network', (n: number) => 2 + (n * 7919) % 9], ['a network that pauses now and then', (n: number) => n % 50 === 0 ? 40 : 3]] as const) it(`two kitchens on ${name} end as one`, () => {
    const run = rig(lag, 7);
    expect(run.hostEngine.state.phase).toBe('results'); expect(run.guestEngine.state.phase).toBe('results');
    expect(run.guest.desynced).toBe(false); expect(kitchenStateHash(run.guestEngine)).toBe(kitchenStateHash(run.hostEngine));
    expect(run.guestEngine.state.results?.score).toBe(run.hostEngine.state.results?.score); expect(run.steps).toBeGreaterThan(100);
  });
  it('the helper waits for the host rather than running ahead', () => {
    const run = rig(() => COOP_DELAY + 20, 3); expect(run.stalls).toBeGreaterThan(0); expect(run.guest.desynced).toBe(false);
    expect(kitchenStateHash(run.guestEngine)).toBe(kitchenStateHash(run.hostEngine));
  });
  it('a kitchen that drifted is caught by the heartbeat', () => {
    const hostEngine = new KitchenEngine(), guestEngine = new KitchenEngine(); prepareCoop(hostEngine, 0, '2026-12-09', null); prepareCoop(guestEngine, 0, '2026-12-09', null);
    // eslint-disable-next-line prefer-const -- assigned once, after the host that refers to it
    let guest!: KitchenCoopGuest; const host = new KitchenCoopHost(hostEngine, { commit: s => guest.commit(s), horizon: (t, h) => guest.horizon(t, h) });
    guest = new KitchenCoopGuest(guestEngine, { request: b => host.request(b) });
    guestEngine.state.chefs[1].x += 1; // a kitchen out of step
    for (let i = 0; i < 40; i++) { host.step({ x: 0, y: 0, pick: false, work: false, dash: false }); guest.step(); }
    expect(guest.desynced).toBe(true);
  });
});
