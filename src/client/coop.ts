import { COMMIT_BATCH, CoopGuest, CoopHost, catchUp } from '../management/coop';
import type { RestaurantEngine } from '../management/engine';
import type { Action } from '../management/replay';
import type { Http, Session } from './session';

/**
 * The device side of a hosted service: the pieces that talk to the server and to realtime, around the lockstep core in
 * management/coop.ts. Nothing here decides anything about the night. A host publishes stamped actions and checksums; a helper
 * applies them. If the helper falls out of step, it starts over from a fresh snapshot. `connect` and `disconnect` are Devvit's
 * realtime calls, passed in so the whole thing is tested with two pretend devices.
 */
export type Connect = (options: { channel: string; onMessage: (message: unknown) => void; onConnect?: () => void }) => unknown;
export type Disconnect = (channel: string) => void;
type Message = { kind?: string; action?: Action; actions?: Action[]; tick?: number; hash?: string };
type Joined = { snapshot: Parameters<typeof catchUp>[1]; headline: Parameters<typeof catchUp>[2]; log: Action[]; tick: number; channel: string };
/** The helper's copy of the night: the host's opening snapshot and every stamped action so far, in the order the host stamped them. */
type Night = { snapshot: Joined['snapshot']; headline: Joined['headline']; log: Action[]; seen: Set<string> };
const keyOf = (a: Action): string => JSON.stringify(a);
/** A request worth trying again: the network failed, or a busy server said so. A plain refusal (4xx) will not change. */
const retryable = (status: number): boolean => status === 0 || status === 429 || status >= 500;
const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));
/** A host that has been silent this long is treated as away, and the helper waits. */
export const HOST_AWAY_MS = 20_000;

export class CoopClient {
  private host: CoopHost | null = null;
  private guest: CoopGuest | null = null;
  private channel: string | null = null;
  private hostId: string | null = null;
  private night: Night | null = null;
  private lastSync = 0;
  private watchdog: ReturnType<typeof setInterval> | null = null;
  /** The host's stamped actions not yet accepted by the server, oldest first. */
  private outbox: Action[] = [];
  private flushing: Promise<void> | null = null;
  /** What the player should be told: "the host is away", "you are in step again", and so on. */
  onNotice: (text: string) => void = () => undefined;
  /** The hosted service ended (the host finished, or the helper left). */
  onEnd: () => void = () => undefined;
  constructor(private readonly engine: RestaurantEngine, private readonly http: Http, private readonly connect: Connect, private readonly disconnect: Disconnect, private readonly session?: Pick<Session, 'beginGuest' | 'endGuest'>, private readonly now: () => number = Date.now) {}

  get hosting(): boolean { return this.host !== null; }
  get helping(): boolean { return this.guest !== null; }

  // ---- the host ---------------------------------------------------------------------------------------------------------
  /** Offer the night that was just opened. Call after the doors are open. */
  async startHosting(): Promise<string | null> {
    const r = await this.http('POST', '/api/coop/start');
    if (r.status !== 200) return errorOf(r.body, 'Could not invite a neighbor.');
    const channel = (r.body as { channel: string }).channel; this.channel = channel;
    this.host = new CoopHost(this.engine, {
      commit: action => { this.outbox.push(action); this.flushing ??= this.flush().finally(() => { this.flushing = null; }); },
      sync: (tick, hash) => { void this.http('POST', '/api/coop/sync', { tick, hash }).catch(() => undefined); },
    });
    this.connect({ channel, onMessage: m => { const msg = m as Message; if (msg?.kind === 'act' && msg.action) this.host?.onRequest(msg.action); } });
    return null;
  }
  /**
   * Send the stamped actions in order, together when several queued up behind a slow request. A failure the server may recover from is
   * retried, never dropped: a lost commit would leave the helper out of step, and the relayed log they resync from without it (5 Dec).
   */
  private async flush(): Promise<void> {
    for (let tries = 0; this.outbox.length && tries < 8;) {
      const batch = this.outbox.slice(0, COMMIT_BATCH);
      const r = await this.http('POST', '/api/coop/commit', { actions: batch }).catch(() => ({ status: 0, body: null }));
      if (r.status === 200) { this.outbox.splice(0, batch.length); tries = 0; continue; }
      if (!retryable(r.status)) { this.outbox.splice(0, batch.length); continue; } // refused for good: retrying cannot help
      tries++; await wait(150 * tries);
    }
    this.outbox = [];
  }
  async stopHosting(): Promise<void> {
    await this.flushing; // the helper gets the night's last actions before the end
    this.host?.stop(); this.host = null;
    await this.http('POST', '/api/coop/end', {}).catch(() => undefined); // tell the helper first, then close our own end of the channel
    if (this.channel) this.disconnect(this.channel); this.channel = null;
  }

  // ---- the helper -------------------------------------------------------------------------------------------------------
  /** Join a neighbor's night: take their snapshot, catch up to their present, and follow along. */
  async join(hostId: string): Promise<string | null> {
    const r = await this.http('GET', `/api/coop/join?id=${encodeURIComponent(hostId)}`);
    if (r.status !== 200) return errorOf(r.body, 'Could not join that kitchen.');
    const j = r.body as Joined;
    this.session?.beginGuest();
    this.night = { snapshot: j.snapshot, headline: j.headline, log: [], seen: new Set() }; this.remember(j.log);
    const error = this.replay(j.tick);
    if (error) { this.night = null; await this.session?.endGuest(); return error; }
    this.hostId = hostId; this.channel = j.channel; this.lastSync = this.now();
    this.guest = new CoopGuest(this.engine, { act: action => { void this.act(hostId, action); } });
    this.guest.onMismatch = () => { this.onNotice('You drifted out of step. Catching up.'); void this.resync(); };
    // What the host committed after the snapshot left the server and before this channel was listening is fetched once it is.
    this.connect({ channel: j.channel, onMessage: m => this.onMessage(m as Message), onConnect: () => { void this.resync(true); } });
    this.watchdog = setInterval(() => this.checkHost(), 5000);
    this.engine.notify(); return null;
  }
  /** The helper's tap, to the host. A busy server is tried again a few times; the host stamps it whenever it arrives. */
  private async act(hostId: string, action: Action): Promise<void> {
    for (let tries = 0; tries < 4 && this.guest; tries++) {
      const r = await this.http('POST', '/api/coop/act', { id: hostId, action }).catch(() => ({ status: 0, body: null }));
      if (!retryable(r.status)) return; await wait(150 * (tries + 1));
    }
  }
  private onMessage(msg: Message): void {
    if (!this.guest) return;
    const actions = msg.kind === 'commit' && msg.action ? [msg.action] : msg.kind === 'commits' && Array.isArray(msg.actions) ? msg.actions : null;
    if (actions) this.follow(this.remember(actions));
    else if (msg.kind === 'sync' && typeof msg.tick === 'number' && typeof msg.hash === 'string') {
      this.lastSync = this.now(); if (this.engine.paused) { this.engine.holdForHost(false); this.onNotice('The host is back.'); }
      // A helper that joined a little behind runs ahead to the host's present, never more than a few seconds at a time.
      for (let i = 0; i < 60 && this.engine.tickCount() < msg.tick - 3 && this.engine.state.phase === 'service'; i++) this.engine.tick();
      this.guest.onSync(msg.tick, msg.hash);
    } else if (msg.kind === 'end') { void this.leave().then(() => this.onEnd()); }
  }
  private checkHost(): void { if (this.guest && this.now() - this.lastSync > HOST_AWAY_MS && !this.engine.paused && this.engine.state.phase === 'service') { this.engine.holdForHost(true); this.onNotice('The host is away. Waiting for them.'); } }
  /** Add stamped actions to the helper's copy of the night, each once (a message can arrive twice). Returns the new ones. */
  private remember(actions: readonly Action[]): Action[] {
    const n = this.night; if (!n) return [];
    const fresh = actions.filter(a => { const key = keyOf(a); if (n.seen.has(key)) return false; n.seen.add(key); return true; });
    n.log.push(...fresh); return fresh;
  }
  /**
   * The host's new actions. On time, each waits for its tick, as on every device. One that comes after its tick means this device ran
   * that tick without it, so the night runs again from the host's opening with every action so far, back to where it was: some tens of
   * milliseconds. On Reddit (5 Dec) a fifth of a busy night's actions took longer than the 1.5 s they are stamped ahead, and each one
   * left the helper out of step until the next checksum.
   */
  private follow(actions: readonly Action[]): void {
    if (actions.some(a => a.tick < this.engine.tickCount())) this.replay(this.engine.tickCount());
    else for (const a of actions) this.guest?.onCommit(a);
  }
  /** The night from the host's opening snapshot with every action known, run to a tick. Returns the engine's refusal to open, if any. */
  private replay(toTick: number): string | null {
    const n = this.night; if (!n) return 'Not helping.';
    return catchUp(this.engine, structuredClone(n.snapshot), n.headline, n.log, toTick);
  }
  /**
   * Start over from the server's log: the night so far, in the host's order. What reached this device while it travelled is kept and
   * goes after it (a resync used to drop those, and drifted again at the next checksum, 5 Dec). Quiet when it only tops up a join.
   */
  private async resync(quiet = false): Promise<void> {
    if (!this.hostId) return; const id = this.hostId, r = await this.http('GET', `/api/coop/join?id=${encodeURIComponent(id)}`);
    const n = this.night; if (r.status !== 200 || !this.guest || !n) return;
    const j = r.body as Joined, logged = new Set(j.log.map(keyOf)), log = [...j.log, ...n.log.filter(a => !logged.has(keyOf(a)))];
    this.night = { snapshot: j.snapshot, headline: j.headline, log, seen: new Set(log.map(keyOf)) };
    if (!this.replay(Math.max(j.tick, this.engine.tickCount()))) { this.engine.notify(); if (!quiet) { this.lastSync = this.now(); this.onNotice('Back in step.'); } }
  }
  /** Stop helping and go back to our own restaurant. */
  async leave(): Promise<void> {
    if (this.watchdog) clearInterval(this.watchdog); this.watchdog = null; const id = this.hostId;
    this.guest?.stop(); this.guest = null; if (this.channel) this.disconnect(this.channel); this.channel = null; this.hostId = null; this.night = null;
    if (id) await this.http('POST', '/api/coop/end', { helperOf: id }).catch(() => undefined);
    await this.session?.endGuest();
  }
}
const errorOf = (body: unknown, fallback: string): string => (body as { error?: string } | null)?.error ?? fallback;
