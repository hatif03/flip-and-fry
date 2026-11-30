import { coachStep } from './coach';
import { SHIFTS } from './config';
import { KitchenEngine } from './engine';
import { FIXED_BASIS, STEP, MAX_TICKS, packInput, unpackInput, type KitchenLog } from './kitchen-replay';
import { nextWaypoint, spotBeside } from './sous-chef';
import type { HeadlineId } from '../management/daily-headline';
import type { PlayerInput } from './types';

/**
 * A chef who plays a real shift through the stick and buttons alone (V1): it follows the practice coach, walks a grid path to each
 * station and records exactly what it pressed, quantized as a log stores it. Replaying that log must give the same score, which is the
 * strongest check of the deterministic core; V3 uses the same log format for ghosts.
 */
export function pilotLog(level: number, date = '2026-12-09', headline: HeadlineId | null = null): { log: KitchenLog; score: number } {
  const g = new KitchenEngine(), s = g.state;
  s.progress = { solo: SHIFTS.map(() => 1e9), coop: SHIFTS.map(() => 1e9) };
  g.select(level, 'solo'); g.setDay(date, headline); g.start(false); s.day = { date, best: SHIFTS.map(() => 1e9) };
  const chef = s.chefs[0], steps: KitchenLog['steps'] = []; let last = -1, tapped = '';
  const idle: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
  for (let tick = 0; tick < MAX_TICKS && s.phase === 'playing'; tick++) {
    const step = coachStep(s, chef), st = s.stations.find(x => x.id === step.station);
    let want = idle;
    if (st && step.act !== 'wait') {
      const spot = spotBeside(g, chef, st, p => nextWaypoint(g, chef, p) !== null), far = Math.hypot(spot.x - chef.x, spot.z - chef.z);
      if (far > .2) { const p = nextWaypoint(g, chef, spot) ?? spot, dx = p.x - chef.x, dz = p.z - chef.z, d = Math.hypot(dx, dz) || 1; want = { ...idle, x: dx / d, y: -dz / d }; }
      else if (step.act === 'work') want = { ...idle, work: true };
      else { const key = `${step.line}|${st.id}|${s.served}|${JSON.stringify(chef.held)}`; if (key !== tapped && g.nearest(chef) === st) { want = { ...idle, pick: true }; tapped = key; } }
    }
    const bits = packInput(want); if (bits !== last || want.pick) { steps.push([tick, 0, bits]); last = want.pick ? -1 : bits; }
    const input = unpackInput(bits); g.update(STEP, [input, idle], FIXED_BASIS);
  }
  return { log: { v: 1, level, mode: 'solo', date, headline, steps }, score: s.results?.score ?? s.score };
}
