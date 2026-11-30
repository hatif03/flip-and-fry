import { LABELS, RECIPES, cookerOf, recipeFor } from './config';
import type { Chef, GameState, Item, Station } from './types';

/**
 * The practice coach (plan v5, X6): the next step for the oldest order, read from the kitchen as it is (what the chef holds, what sits
 * on the boards, cookers and counters), so it is right for every recipe and after any detour. `station` is where to go, for "Show me";
 * `act` is what to do there: tap (pick up or place), hold Work, or wait. The food comes first and the plate last.
 */
export type CoachStep = { line: string; station: string | null; act: 'tap' | 'work' | 'wait' };
const partOf = (item: Item | null): string | null => item && 'state' in item ? `${item.kind}:${item.state}` : null;

export function coachStep(s: Pick<GameState, 'orders' | 'stations' | 'plates' | 'dirty'>, chef: Chef): CoachStep {
  const order = s.orders[0]; if (!order) return { line: 'Wait for the next order.', station: null, act: 'wait' };
  const recipe = order.recipe, dish = RECIPES[recipe], parts = dish.parts;
  const find = (test: (st: Station) => boolean): Station | undefined => s.stations.find(test);
  const go = (st: Station | undefined, line: string, act: CoachStep['act'] = 'tap'): CoachStep => ({ line, station: st?.id ?? null, act });
  const named = (st: Station): string => LABELS[st.kind].toLowerCase(), food = (p: string): string => p.split(':')[0];
  const emptyCounter = (): Station | undefined => find(st => st.kind === 'counter' && !st.item);
  const kitchenware = (st: Station): boolean => st.kind === 'counter' || st.kind === 'board' || cookerOf(st.kind) !== null;
  const readyOn = (p: string): Station | undefined => find(st => kitchenware(st) && partOf(st.item) === p);
  const inWork = (p: string): Station | undefined => find(st => (st.kind === 'board' || cookerOf(st.kind) !== null) && st.item !== null && 'state' in st.item && st.item.kind === food(p) && partOf(st.item) !== p);

  // 1. A finished dish goes to the hatch; a finished dish on a counter is picked up.
  if (recipeFor(chef.held) === recipe) return go(find(st => st.kind === 'serve'), `Carry the ${dish.name.toLowerCase()} to the hatch on the right.`);
  const heldPlate = chef.held?.kind === 'plate' ? chef.held : null;
  const plateAt = heldPlate ? undefined : find(st => st.kind === 'counter' && st.item?.kind === 'plate' && st.item.parts.every(p => parts.includes(p)));
  const onPlate = heldPlate?.parts ?? (plateAt?.item?.kind === 'plate' ? plateAt.item.parts : []);
  if (plateAt && recipeFor(plateAt.item) === recipe) return go(plateAt, 'The dish is ready on the counter. Pick it up.');
  const missing = parts.filter(p => !onPlate.includes(p)), held = partOf(chef.held);
  // 2. Holding a part the dish needs: onto the waiting plate, or onto a counter until the plate comes.
  if (held && missing.includes(held)) return plateAt ? go(plateAt, 'Add it to the plate on the counter.') : go(emptyCounter(), 'Set it on an empty counter. The plate comes last.');
  // 3. Holding the plate: scoop up what is ready.
  if (heldPlate) { const at = missing.map(readyOn).find(Boolean); return at ? go(at, `Tap the ${named(at)} to put the ${food(partOf(at.item)!)} on your plate.`) : go(emptyCounter(), 'Set the plate on a counter until the food is ready.'); }
  if (chef.held?.kind === 'dirty') return go(find(st => st.kind === 'sink' && !st.item), 'Put the dirty plate in the sink.');
  if (chef.held?.kind === 'crate') return go(find(st => st.kind === 'plates'), 'Carry the crate to the clean plates.');
  if (chef.held?.kind === 'extinguisher') return go(find(st => st.kind === 'extinguisher'), 'Put the extinguisher back.');
  // 4. Something done in a cooker: take it out before it burns.
  const done = missing.map(p => find(st => cookerOf(st.kind) !== null && partOf(st.item) === p)).find(Boolean);
  if (done && !chef.held) return go(done, `Take the ${food(partOf(done.item)!)} out of the ${named(done)} now.`);
  // 5. Holding something on its way: where it goes next, or the bin.
  if (chef.held) {
    const want = missing.find(p => food(p) === chef.held!.kind);
    if (want && held) {
      if (want.endsWith(':chopped') || (want === 'tomato:cooked' && held === 'tomato:raw')) return go(find(st => st.kind === 'board' && !st.item), want === 'tomato:cooked' ? 'Chop it on a board first; then it goes in the stock pot.' : 'Put it on a chopping board.');
      const cooker = find(st => cookerOf(st.kind)?.input === held && !st.item);
      if (cooker) return go(cooker, `Put it in the ${named(cooker)}.`);
    }
    return go(find(st => st.kind === 'trash'), 'This order does not need that. Drop it in the bin.');
  }
  // 6. Work in progress that needs your hands.
  for (const p of missing) {
    const st = inWork(p); if (!st) continue;
    const now = partOf(st.item)!, c = cookerOf(st.kind);
    if (now.endsWith(':burnt')) return go(st, `The ${food(p)} burnt. Take it out and bin it.`);
    if (st.kind === 'board' && now.endsWith(':raw')) return go(st, `Hold Work at the board to chop the ${food(p)}.`, 'work');
    if (c?.work && now === c.input) return go(st, `Hold Work at the ${named(st)} to ${st.kind === 'pot' ? 'stir' : 'toss'}.`, 'work');
    if (st.kind === 'board') return go(st, `Take the chopped ${food(p)} from the board.`);
  }
  // 7. The next part nobody has started; then whatever is cooking; then the plate.
  const todo = missing.find(p => !readyOn(p) && !inWork(p));
  if (todo) return go(find(st => st.kind === food(todo)), `Take a ${food(todo)} from its crate.`);
  const cooking = missing.map(inWork).find(Boolean);
  if (cooking) return go(cooking, `The ${food(partOf(cooking.item)!)} is cooking in the ${named(cooking)}. Take it out when it is done.`, 'wait');
  if (s.plates > 0) return go(find(st => st.kind === 'plates'), 'Everything is ready. Take a clean plate from the stack.');
  const sink = find(st => st.kind === 'sink');
  if (sink?.item?.kind === 'plate') return go(sink, 'Take the clean plate from the sink.');
  if (sink?.item?.kind === 'dirty') return go(sink, 'Hold Work at the sink to wash it.', 'work');
  return s.dirty > 0 ? go(find(st => st.kind === 'dirty'), 'No clean plates: take a dirty one to the sink.') : go(undefined, 'Waiting for a plate to come back.', 'wait');
}
