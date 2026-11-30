import { CHEF_WALK_SPEED, cookerOf, RECIPES, SHIFTS } from './config';
import { CHOP_SECONDS } from './chopping';
import { KitchenEngine } from './engine';
import type { Chef, Mode, PlayerInput, Recipe, Station, StationKind } from './types';

/**
 * A scripted kitchen chef (plan v5, X2): one chef, one order at a time, oldest (VIP first) to newest, never two things at once. It pays
 * walking time between stations at walking speed but walks in straight lines. A player who chops while the patty grills does better,
 * so the bot's score is a fair floor for a shift's star lines: a test fails if a line is out of its reach.
 */
const IDLE: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
const WORK: PlayerInput = { ...IDLE, work: true };

/** Where a player would stand to work a station: a free spot (straight in front first, then around it) from which it is the nearest one. */
export function spotBeside(g: KitchenEngine, chef: Chef, st: Station): { x: number; z: number } {
  const spots = [[0, 1.25], [0, -1.25], [1.25, 0], [-1.25, 0], ...Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * 1.5, Math.cos(i * Math.PI / 6) * 1.5])].map(([dx, dz]) => ({ x: st.x + dx, z: st.z + dz }));
  const was = { x: chef.x, z: chef.z, facing: chef.facing };
  const spot = spots.find(p => { if (!g.canMove(p.x, p.z)) return false; Object.assign(chef, { x: p.x, z: p.z, facing: Math.atan2(st.x - p.x, st.z - p.z) }); return g.nearest(chef) === st; });
  Object.assign(chef, was); return spot ?? spots[0];
}

export function botShift(level: number, mode: Mode = 'solo', date = '', trace?: (line: string) => void): number {
  const g = new KitchenEngine(), s = g.state;
  if (trace) { const say = g.say.bind(g); g.say = (m, k) => { trace(`${s.elapsed.toFixed(1)} ${m} | held ${JSON.stringify(chef.held)}`); say(m, k); }; }
  s.progress = { solo: SHIFTS.map(() => 99999), coop: SHIFTS.map(() => 99999) };
  g.select(level, mode); if (date) g.setDay(date, null); g.start();
  const chef = s.chefs[0]; // start() makes new chefs
  const playing = (): boolean => s.phase === 'playing';
  const wait = (seconds: number, input = IDLE): void => { for (let t = 0; t < seconds - 1e-9 && playing(); t += .05) g.update(.05, [input, IDLE]); };
  const go = (st: Station): void => {
    const spot = spotBeside(g, chef, st);
    wait(Math.hypot(spot.x - chef.x, spot.z - chef.z) / CHEF_WALK_SPEED); chef.x = spot.x; chef.z = spot.z; chef.facing = Math.atan2(st.x - spot.x, st.z - spot.z);
  };
  const act = (st: Station): void => { go(st); trace?.(`  use ${st.id} item ${JSON.stringify(st.item)} held ${JSON.stringify(chef.held)}`); if (playing()) g.interact(chef, st); };
  const find = (kind: StationKind, free = true): Station | undefined => s.stations.find(st => st.kind === kind && (!free || !st.item));
  const until = (test: () => boolean, max = 30): void => { for (let t = 0; t < max && playing() && !test(); t += .05) g.update(.05, [IDLE, IDLE]); };
  const drop = (): void => { if (chef.held) act(find('trash', false)!); };
  /** Leaves the chef holding the part, or returns false. */
  const prepare = (part: string): boolean => {
    const [kind, state] = part.split(':');
    if (kind === 'tomato' && state === 'cooked') { if (!prepare('tomato:chopped')) return false; const pot = find('pot'); if (!pot) return false; act(pot); go(pot); wait(COOK + .1, WORK); act(pot); return chef.held !== null; }
    const supply = find(kind as StationKind, false); if (!supply) return false;
    act(supply);
    if (state === 'chopped') { const board = find('board'); if (!board) return false; act(board); go(board); wait(CHOP_SECONDS + .1, WORK); act(board); }
    if (state === 'cooked') {
      const cooker = s.stations.find(st => cookerOf(st.kind)?.input === `${kind}:raw` && !st.item); if (!cooker) return false;
      act(cooker);
      if (cookerOf(cooker.kind)!.work) { go(cooker); wait(COOK + .1, WORK); }
      else until(() => cooker.item !== null && 'state' in cooker.item && cooker.item.state === 'cooked');
      act(cooker);
    }
    return chef.held !== null;
  };
  const plate = (): boolean => {
    if (s.plates === 0) {
      if (s.dirty === 0) { until(() => s.dirty > 0 || s.plates > 0, 3); if (s.plates === 0 && s.dirty === 0) return false; }
      if (s.plates === 0) { act(find('dirty', false)!); const sink = find('sink')!; act(sink); go(sink); wait(2.6, WORK); act(sink); return chef.held?.kind === 'plate'; }
    }
    act(find('plates', false)!); return chef.held?.kind === 'plate';
  };
  const serve = (recipe: Recipe): void => {
    const counter = s.stations.filter(st => st.kind === 'counter' && !st.item).sort((a, b) => Math.abs(a.x - 6.4) + Math.abs(a.z) - (Math.abs(b.x - 6.4) + Math.abs(b.z)))[0];
    if (!counter || !plate()) { drop(); wait(1); return; }
    act(counter);
    for (const part of RECIPES[recipe].parts) { if (!prepare(part)) { drop(); return; } act(counter); if (chef.held) { drop(); return; } }
    act(counter); act(find('serve', false)!); drop();
  };
  const COOK = 3;
  for (let guard = 0; guard < 400 && playing(); guard++) {
    const order = s.orders.find(o => o.vip) ?? s.orders[0];
    if (!order) { wait(1); continue; }
    serve(order.recipe);
  }
  until(() => !playing(), 200);
  return s.results?.score ?? s.score;
}
