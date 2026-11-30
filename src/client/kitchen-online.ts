import type { Http } from './session';
import { engine } from '../game/engine';
import { KitchenCoopGuest, KitchenCoopHost, prepareCoop, type CoopStep } from '../game/kitchen-coop';
import type { HeadlineId } from '../management/daily-headline';

/**
 * Online kitchen co-op on Reddit (plan v5, V4): the room, the realtime channel and the lockstep (src/game/kitchen-coop.ts). The host
 * cooks as chef 1 and the friend as chef 2, each on their own device; the server only relays. Two chefs on one keyboard stays as it was.
 */
type Connect = (options: { channel: string; onMessage: (message: unknown) => void }) => unknown;
type Disconnect = (channel: string) => void;
type Room = { channel: string; level: number; date: string; headline: HeadlineId; host: string; helper: string | null };
type Message = { kind?: string; step?: CoopStep; tick?: number; hash?: string; bits?: number; helper?: string; by?: string };
export type OnlineStatus = { kind: 'idle' | 'waiting' | 'playing' | 'ended' | 'error'; text: string };

export class KitchenOnline {
  status: OnlineStatus = { kind: 'idle', text: '' };
  private channel: string | null = null;
  private hostId: string | null = null;
  private room: Room | null = null;
  private readonly listeners = new Set<() => void>();
  constructor(private readonly http: Http, private readonly connect: Connect, private readonly disconnect: Disconnect) {}
  subscribe = (fn: () => void): (() => void) => { this.listeners.add(fn); return () => this.listeners.delete(fn); };
  private set(status: OnlineStatus): void { this.status = status; this.listeners.forEach(fn => fn()); }

  /** Open a room for this shift and wait for a friend; the shift starts when they join. */
  async host(level: number): Promise<void> {
    const r = await this.http('POST', '/api/kitchen/coop/start', { level });
    if (r.status !== 200) { this.set({ kind: 'error', text: (r.body as { error?: string } | null)?.error ?? 'Could not open a room.' }); return; }
    const room = r.body as Room; this.room = room; this.channel = room.channel;
    this.set({ kind: 'waiting', text: `Waiting for a friend. They tap Join and type u/${room.host}.` });
    let host: KitchenCoopHost | null = null;
    this.connect({ channel: room.channel, onMessage: m => {
      const msg = m as Message;
      if (msg?.kind === 'joined' && !host) {
        prepareCoop(engine, room.level, room.date, room.headline); engine.localChef = 0;
        host = new KitchenCoopHost(engine, {
          commit: step => { void this.http('POST', '/api/kitchen/coop/host', { kind: 'commit', step }).catch(() => undefined); },
          horizon: (tick, hash) => { void this.http('POST', '/api/kitchen/coop/host', { kind: 'horizon', tick, hash }).catch(() => undefined); },
        });
        const h = host; engine.net = { step: local => h.step(local) };
        this.set({ kind: 'playing', text: `Cooking with u/${msg.helper}. You are chef 1.` });
      } else if (msg?.kind === 'req' && typeof msg.bits === 'number') host?.request(msg.bits);
      else if (msg?.kind === 'end' && msg.by !== room.host) this.finish(`u/${msg.by ?? 'your friend'} left the kitchen.`);
    } });
  }
  /** Join a friend's room by their username; the shift starts at once. */
  async join(name: string): Promise<void> {
    const r = await this.http('POST', '/api/kitchen/coop/join', { host: name.trim() });
    if (r.status !== 200) { this.set({ kind: 'error', text: (r.body as { error?: string } | null)?.error ?? 'Could not join.' }); return; }
    const room = r.body as Room; this.room = room; this.channel = room.channel; this.hostId = room.channel.replace(/^kcoop_/, '');
    prepareCoop(engine, room.level, room.date, room.headline); engine.localChef = 1;
    const hostId = this.hostId, guest = new KitchenCoopGuest(engine, { request: bits => { void this.http('POST', '/api/kitchen/coop/request', { host: hostId, bits }).catch(() => undefined); } });
    engine.net = { step: local => { guest.input(local); guest.step(); if (guest.desynced) this.finish('The two kitchens fell out of step. Start again together.'); } };
    this.connect({ channel: room.channel, onMessage: m => {
      const msg = m as Message;
      if (msg?.kind === 'commit' && msg.step) guest.commit(msg.step); else if (msg?.kind === 'horizon' && typeof msg.tick === 'number' && msg.hash) guest.horizon(msg.tick, msg.hash);
      else if (msg?.kind === 'end' && msg.by === room.host) this.finish(`u/${room.host} closed the kitchen.`);
    } });
    this.set({ kind: 'playing', text: `Cooking in u/${room.host}'s kitchen. You are chef 2.` });
  }
  private finish(text: string): void {
    engine.net = null; engine.localChef = 0; if (this.channel) this.disconnect(this.channel); this.channel = null;
    if (engine.state.phase === 'playing') engine.setPhase('menu');
    this.set({ kind: 'ended', text });
  }
  /** Leave or close the room. */
  async stop(): Promise<void> {
    const host = this.room && this.hostId ? this.hostId : undefined;
    await this.http('POST', '/api/kitchen/coop/end', host ? { host } : {}).catch(() => undefined);
    this.finish('You left the online kitchen.'); this.room = null; this.hostId = null;
  }
}
export let kitchenOnline: KitchenOnline | null = null;
export function connectKitchenOnline(http: Http, connect: Connect, disconnect: Disconnect): void { kitchenOnline = new KitchenOnline(http, connect, disconnect); }
