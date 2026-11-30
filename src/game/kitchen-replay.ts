import { SHIFTS, starsFor } from './config';
import { KitchenEngine } from './engine';
import type { HeadlineId } from '../management/daily-headline';
import type { Mode, PlayerInput } from './types';

/**
 * The deterministic kitchen core (plan v5, V1): a shift as an input log, replayed at a fixed 20 steps a second from a fresh kitchen to
 * the same score and the same hash in every JavaScript engine (the simulation's trig is `dmath.ts`). A log is what the player pressed,
 * not what happened, so it cannot claim a score it did not earn; the server (V2) replays it to verify.
 *
 * A step is [tick, chef, bits]: from that tick on, the chef's stick and held buttons are `bits` until the next step for that chef.
 * Pick and Dash are taps: they fire only on the tick of the step that sets them.
 */
export const STEP = .05, MAX_TICKS = 4000;
/** The Daily Kitchen (V2): one of the first tier's shifts by date, the same for everyone, unlocked or not. */
export const dailyLevel = (date: string): number => { let h = 0; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 3; };
/** The kitchen camera's ground-plane right and forward (it looks down -z from +z). The live camera only ever slides along x. */
export const FIXED_BASIS = { rx: 1, rz: 0, fx: 0, fz: -1 } as const;
export type KitchenLog = { v: 1; level: number; mode: Mode; date: string; headline: HeadlineId | null; steps: [number, number, number][] };
export type KitchenReplay = { score: number; served: number; missed: number; stars: number; ticks: number; hash: string } | { error: string };

/** The stick is stored in eighths (-8..8 on each axis); the buttons as bits. */
export function packInput(i: PlayerInput): number {
  const q = (v: number): number => Math.max(-8, Math.min(8, Math.round(v * 8))) + 8;
  return q(i.x) | (q(i.y) << 5) | (i.pick ? 1 << 10 : 0) | (i.work ? 1 << 11 : 0) | (i.dash ? 1 << 12 : 0);
}
export function unpackInput(bits: number): PlayerInput {
  return { x: ((bits & 31) - 8) / 8, y: (((bits >> 5) & 31) - 8) / 8, pick: (bits & (1 << 10)) !== 0, work: (bits & (1 << 11)) !== 0, dash: (bits & (1 << 12)) !== 0 };
}
const fnv = (text: string): string => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); };

/** What a shift came to, as a stable string: every number that decides the score, and every chef and station. */
export function kitchenStateHash(e: KitchenEngine): string {
  const s = e.state;
  return fnv(JSON.stringify([s.score, s.orderPoints, s.tips, s.penalties, s.served, s.missed, s.plates, s.dirty, s.elapsed.toFixed(3), s.orders.map(o => [o.id, o.recipe, o.remaining.toFixed(4), o.vip ?? false]), s.chefs.map(c => [c.x.toFixed(6), c.z.toFixed(6), c.facing.toFixed(6), c.held]), s.stations.map(st => [st.id, st.item, st.progress.toFixed(4), st.heat.toFixed(4), st.fire.toFixed(4)]), s.hazards]));
}

/** Feeds a log's inputs one fixed step at a time (V1 replay, V3 watching and racing). */
export class LogPlayer {
  private next = 0;
  private held: PlayerInput[] = [{ x: 0, y: 0, pick: false, work: false, dash: false }, { x: 0, y: 0, pick: false, work: false, dash: false }];
  constructor(readonly log: KitchenLog) {}
  inputsAt(tick: number): PlayerInput[] {
    const inputs = this.held.map(h => ({ ...h, pick: false, dash: false }));
    while (this.next < this.log.steps.length && this.log.steps[this.next][0] === tick) { const [, chef, bits] = this.log.steps[this.next++], i = unpackInput(bits); this.held[chef] = { ...i, pick: false, dash: false }; inputs[chef] = i; }
    return inputs;
  }
}
/** A fresh kitchen set for a log: every shift open, no restaurant bonuses, and a best and day record out of reach so nothing is saved. */
export function prepareReplay(g: KitchenEngine, log: KitchenLog): void {
  const s = g.state;
  s.progress = { solo: SHIFTS.map(() => 1e9), coop: SHIFTS.map(() => 1e9) };
  g.house = { grill: 1, prep: 1, tier: 1 }; g.sous = null; g.tools = { knife: 0, fire: 0, rhythm: 0, charm: 0 }; g.garden = [];
  g.select(log.level, log.mode); g.setDay(log.date, log.headline); g.start(false);
  s.day = { date: log.date, best: SHIFTS.map(() => 1e9) };
}
/** A ghost to race (V3): another player's log replayed one step at a time beside your own run, in lockstep. */
export class GhostRace {
  readonly engine = new KitchenEngine();
  private readonly player: LogPlayer;
  private tick = 0;
  constructor(readonly log: KitchenLog, readonly name: string) { prepareReplay(this.engine, log); this.player = new LogPlayer(log); }
  step(): void { if (this.engine.state.phase === 'playing') this.engine.update(STEP, this.player.inputsAt(this.tick++), FIXED_BASIS); }
  get score(): number { return this.engine.state.results?.score ?? this.engine.state.score; }
}

export function validLog(log: unknown): log is KitchenLog {
  if (!log || typeof log !== 'object') return false;
  const l = log as Partial<KitchenLog>;
  if (l.v !== 1 || !Number.isInteger(l.level) || l.level! < 0 || l.level! >= SHIFTS.length || (l.mode !== 'solo' && l.mode !== 'coop') || typeof l.date !== 'string' || !Array.isArray(l.steps) || l.steps.length > 20000) return false;
  let last = -1;
  for (const st of l.steps) { if (!Array.isArray(st) || st.length !== 3 || !st.every(Number.isInteger) || st[0] < last || st[0] >= MAX_TICKS || (st[1] !== 0 && st[1] !== 1) || (st[1] === 1 && l.mode === 'solo') || st[2] < 0 || st[2] >= 1 << 13) return false; last = st[0]; }
  return true;
}

/** Plays a log from a fresh kitchen. `engine` is for the caller that wants the final state too (V3 ghosts). */
export function replayKitchen(log: unknown, engine = new KitchenEngine()): KitchenReplay {
  if (!validLog(log)) return { error: 'That shift log is not valid.' };
  const g = engine, s = g.state; prepareReplay(g, log);
  const player = new LogPlayer(log); let tick = 0;
  for (; tick < MAX_TICKS && s.phase === 'playing'; tick++) g.update(STEP, player.inputsAt(tick), FIXED_BASIS);
  if (s.phase === 'playing') return { error: 'The shift did not finish.' };
  const score = s.results?.score ?? s.score;
  return { score, served: s.served, missed: s.missed, stars: starsFor(score, log.level, log.mode), ticks: tick, hash: kitchenStateHash(g) };
}
