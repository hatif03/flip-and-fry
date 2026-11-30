import { SHIFTS } from './config';
import type { KitchenEngine } from './engine';
import { FIXED_BASIS, STEP, kitchenStateHash, packInput, unpackInput } from './kitchen-replay';
import type { HeadlineId } from '../management/daily-headline';
import type { PlayerInput } from './types';

/**
 * Online kitchen co-op in lockstep (plan v5, V4), the hosted-service pattern of the restaurant (src/management/coop.ts) at the kitchen's
 * 20 steps a second. Only inputs cross the wire. The host stamps every change of either chef's stick and buttons a few ticks ahead of
 * its own clock (its own at once, the helper's when the request arrives) and tells everyone; every device applies a stamp on its tick.
 * The host also sends a heartbeat: a promise that every stamp up to a tick has been sent, with a hash of its state. The helper never steps
 * past that promise, so a late message can stall it but never split the two kitchens, and a differing hash is reported as a desync.
 * Transport-free and clock-free: the rig test drives two engines through a pretend network with lag.
 */
export const COOP_DELAY = 6, HEARTBEAT = 10;
export type CoopStep = [tick: number, chef: number, bits: number];
export interface KitchenHostLink { commit(step: CoopStep): void; horizon(tick: number, hash: string): void }
export interface KitchenGuestLink { request(bits: number): void }
const IDLE: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };

/** Stamped inputs waiting for their tick; held sticks and buttons carry on, taps fire once (as a log replays). */
class Schedule {
  private readonly at = new Map<number, [number, number][]>();
  private readonly held: PlayerInput[] = [{ ...IDLE }, { ...IDLE }];
  add([tick, chef, bits]: CoopStep): void { const list = this.at.get(tick) ?? []; list.push([chef, bits]); this.at.set(tick, list); }
  inputsAt(tick: number): PlayerInput[] {
    const inputs = this.held.map(h => ({ ...h, pick: false, dash: false }));
    for (const [chef, bits] of this.at.get(tick) ?? []) { const i = unpackInput(bits); this.held[chef] = { ...i, pick: false, dash: false }; inputs[chef] = i; }
    this.at.delete(tick); return inputs;
  }
}
/** Both kitchens start from the same plain co-op shift: no restaurant bonuses, the given shift, day and headline. */
export function prepareCoop(engine: KitchenEngine, level: number, date: string, headline: HeadlineId | null): void {
  engine.house = { grill: 1, prep: 1, tier: 1 }; engine.tools = { knife: 0, fire: 0, rhythm: 0, charm: 0 }; engine.garden = []; engine.sous = null;
  engine.state.mode = 'coop'; engine.state.level = Math.max(0, Math.min(SHIFTS.length - 1, level)); engine.setDay(date, headline);
  engine.start(false);
}
/** A change worth sending: the stick or a held button moved, or a tap. */
const changed = (bits: number, last: number, input: PlayerInput): boolean => bits !== last || input.pick || input.dash;

export class KitchenCoopHost {
  private readonly schedule = new Schedule();
  private tick = 0;
  private last = -1;
  readonly log: CoopStep[] = [];
  constructor(readonly engine: KitchenEngine, private readonly link: KitchenHostLink) {}
  private stamp(chef: number, bits: number): void { const step: CoopStep = [this.tick + COOP_DELAY, chef, bits]; this.schedule.add(step); this.log.push(step); this.link.commit(step); }
  /** The helper's request arrived: their chef is chef 2. */
  request(bits: number): void { if (Number.isInteger(bits) && bits >= 0 && bits < 1 << 13) this.stamp(1, bits); }
  /** One fixed step with the host's own input for chef 1. */
  step(local: PlayerInput): void {
    const bits = packInput(local); if (changed(bits, this.last, local)) { this.stamp(0, bits); this.last = local.pick || local.dash ? -1 : bits; }
    this.engine.update(STEP, this.schedule.inputsAt(this.tick), FIXED_BASIS); this.tick++;
    if (this.tick % HEARTBEAT === 0) this.link.horizon(this.tick, kitchenStateHash(this.engine));
  }
  get ticks(): number { return this.tick; }
}

export class KitchenCoopGuest {
  private readonly schedule = new Schedule();
  private tick = 0;
  private last = -1;
  /** The host's promise: every stamp up to this tick has been sent. Before the first heartbeat, stamps cannot be earlier than COOP_DELAY. */
  private promised = COOP_DELAY - 1;
  private readonly theirs = new Map<number, string>();
  private readonly mine = new Map<number, string>();
  desynced = false;
  constructor(readonly engine: KitchenEngine, private readonly link: KitchenGuestLink) {}
  commit(step: CoopStep): void { this.schedule.add(step); }
  horizon(tick: number, hash: string): void {
    this.promised = Math.max(this.promised, tick + COOP_DELAY - 1);
    const mine = this.mine.get(tick); if (mine !== undefined) { if (mine !== hash) this.desynced = true; this.mine.delete(tick); } else this.theirs.set(tick, hash);
  }
  /** The helper's own input: sent to the host when it changes. It plays on chef 2 once the host stamps it. */
  input(local: PlayerInput): void { const bits = packInput(local); if (changed(bits, this.last, local)) { this.link.request(bits); this.last = local.pick || local.dash ? -1 : bits; } }
  /** Step once if the host's promise allows it; false while waiting for the host. */
  step(): boolean {
    if (this.tick > this.promised) return false;
    this.engine.update(STEP, this.schedule.inputsAt(this.tick), FIXED_BASIS); this.tick++;
    if (this.tick % HEARTBEAT === 0) { const hash = kitchenStateHash(this.engine), theirs = this.theirs.get(this.tick); if (theirs !== undefined) { if (theirs !== hash) this.desynced = true; this.theirs.delete(this.tick); } else this.mine.set(this.tick, hash); }
    return true;
  }
  get ticks(): number { return this.tick; }
}
