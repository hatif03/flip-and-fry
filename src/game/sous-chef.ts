import type { Chef, GameState, PlayerInput, Station } from './types';

/**
 * Your hired chef as a sous-chef in the solo kitchen (plan v5, K7). It washes up: carries dirty plates to the sink, washes them and
 * stacks them clean. It walks the kitchen on a half-unit grid around the counters, like a player would, and never touches the food.
 */
type Engine = { state: GameState; canMove(x: number, z: number): boolean; nearest(chef: Chef): Station | null };
const STEP = .5, XS = Array.from({ length: 29 }, (_, i) => -7 + i * STEP), ZS = Array.from({ length: 18 }, (_, i) => -4.25 + i * STEP);
const IDLE: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
let cache: { stations: Station[]; open: boolean[] } | null = null;

const cell = (x: number, z: number): number => Math.round((z - ZS[0]) / STEP) * XS.length + Math.round((x - XS[0]) / STEP);
function grid(e: Engine): boolean[] {
  // A cell is open only with a little clearance all round, so a walker on a cell centre never grazes a counter's edge.
  const M = .12, clear = (x: number, z: number): boolean => e.canMove(x, z) && e.canMove(x - M, z) && e.canMove(x + M, z) && e.canMove(x, z - M) && e.canMove(x, z + M);
  if (cache?.stations !== e.state.stations) cache = { stations: e.state.stations, open: ZS.flatMap(z => XS.map(x => clear(x, z))) };
  return cache.open;
}
/** The next point on the shortest walkable route, or null when there is none. */
export function nextWaypoint(e: Engine, from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number } | null {
  const open = grid(e), goal = cell(to.x, to.z), here = cell(from.x, from.z);
  // Start from the nearest open cell, and walk to its centre first if the walker is off it.
  const cx0 = here % XS.length, cz0 = Math.floor(here / XS.length);
  const start = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dz]) => (cz0 + dz) * XS.length + cx0 + dx).filter(c => c >= 0 && c < open.length && open[c]).sort((a, b) => Math.hypot(XS[a % XS.length] - from.x, ZS[Math.floor(a / XS.length)] - from.z) - Math.hypot(XS[b % XS.length] - from.x, ZS[Math.floor(b / XS.length)] - from.z))[0] ?? here;
  const centre = { x: XS[start % XS.length], z: ZS[Math.floor(start / XS.length)] };
  if (start !== goal && Math.hypot(centre.x - from.x, centre.z - from.z) > .3) return centre;
  const prev = new Map<number, number>([[start, start]]), queue = [start];
  while (queue.length) {
    const c = queue.shift()!; if (c === goal) break;
    const cx = c % XS.length, cz = Math.floor(c / XS.length);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, nz = cz + dz, n = nz * XS.length + nx; if (nx < 0 || nz < 0 || nx >= XS.length || nz >= ZS.length || prev.has(n) || (!open[n] && n !== goal)) continue; prev.set(n, c); queue.push(n); }
  }
  if (!prev.has(goal)) return null;
  let c = goal; while (prev.get(c) !== start && c !== start) c = prev.get(c)!;
  return c === start ? to : { x: XS[c % XS.length], z: ZS[Math.floor(c / XS.length)] };
}
/** A free spot beside the station from which it is the nearest one (in front first, then around it). */
export function spotBeside(e: Engine, chef: Chef, st: Station, reachable: (p: { x: number; z: number }) => boolean = () => true): { x: number; z: number } {
  const spots = [[0, 1.25], [0, -1.25], [1.25, 0], [-1.25, 0], ...Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * 1.5, Math.cos(i * Math.PI / 6) * 1.5])].map(([dx, dz]) => ({ x: st.x + dx, z: st.z + dz }));
  const was = { x: chef.x, z: chef.z, facing: chef.facing };
  const spot = spots.find(p => { if (!e.canMove(p.x, p.z) || !reachable(p)) return false; Object.assign(chef, { x: p.x, z: p.z, facing: Math.atan2(st.x - p.x, st.z - p.z) }); return e.nearest(chef) === st; });
  Object.assign(chef, was); return spot ?? spots[0];
}

/** This frame's input for the sous-chef. `basis` is the camera's ground-plane right and forward, as the engine's update takes it. */
export function sousInput(e: Engine, chef: Chef, basis: { rx: number; rz: number; fx: number; fz: number }): PlayerInput {
  const s = e.state, at = (kind: Station['kind']): Station => s.stations.find(st => st.kind === kind)!;
  const sink = at('sink'), held = chef.held;
  const job: { st: Station; act: 'pick' | 'work' } | null =
    held?.kind === 'dirty' ? (sink.item ? null : { st: sink, act: 'pick' })
    : held?.kind === 'plate' && held.parts.length === 0 ? { st: at('plates'), act: 'pick' }
    : sink.item?.kind === 'dirty' ? { st: sink, act: 'work' }
    : sink.item?.kind === 'plate' && !held ? { st: sink, act: 'pick' }
    : s.dirty > 0 && !held ? { st: at('dirty'), act: 'pick' } : null;
  const target = job ? spotBeside(e, chef, job.st, p => Math.hypot(p.x - chef.x, p.z - chef.z) < .2 || nextWaypoint(e, chef, p) !== null) : { x: 4.8, z: -1.6 };
  const far = Math.hypot(target.x - chef.x, target.z - chef.z);
  if (far > .2) {
    const p = nextWaypoint(e, chef, target) ?? target, dx = p.x - chef.x, dz = p.z - chef.z, d = Math.hypot(dx, dz) || 1;
    // World direction to the camera-relative stick: solve [rx fx; rz fz] [x y] = [dx dz].
    const det = basis.rx * basis.fz - basis.fx * basis.rz || 1;
    return { ...IDLE, x: (dx * basis.fz - basis.fx * dz) / det / d, y: (basis.rx * dz - basis.rz * dx) / det / d };
  }
  if (!job) return IDLE;
  chef.facing = Math.atan2(job.st.x - chef.x, job.st.z - chef.z);
  return job.act === 'work' ? { ...IDLE, work: true } : { ...IDLE, pick: e.nearest(chef) === job.st };
}
