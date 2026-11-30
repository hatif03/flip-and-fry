import type { Ingredient, Item, Mode, Recipe, Shift, Station, StationKind } from './types';

/** Patty cooking duration, shared by the simulation and station countdown. */
export const GRILL_COOK_SECONDS = 5;

/** Movement tuning in rooftop units and simulation seconds; recharge starts on activation. */
export const CHEF_WALK_SPEED = 3.8;
export const CHEF_DASH_SPEED = 10;
export const DASH_DURATION_SECONDS = .24;
export const DASH_COOLDOWN_SECONDS = 3;

/** Keep queues readable; extra diners wait for an available order slot. */
export const MAX_ACTIVE_ORDERS = 4;

/** Shifts come in tiers of three; the daily shift and the catering gig rotate through the first tier only. */
export const TIER_SIZE = 3;
/**
 * Nine shifts in three tiers (plan v5, X2). The first tier is the original three, unchanged. Each later shift serves its own recipes
 * on its own layout (built from those recipes by makeStations) and may carry a theme. Star lines for tiers 2 and 3 come from the
 * scripted kitchen bot (kitchen-bot.ts); a test fails if one is out of its reach.
 */
export const SHIFTS: Shift[] = [
  {
    name: 'Golden Hour', subtitle: 'A little sunshine. A little chaos.', description: 'Room to breathe. Time to find your rhythm.', thresholds: [300, 500, 700],
    service: { solo: { arrivalSeconds: 28, patienceSeconds: 110 }, coop: { arrivalSeconds: 20, patienceSeconds: 85 } }, recipes: ['salad', 'burger'], layout: 0,
  },
  {
    name: 'Dinner Rush', subtitle: 'A tighter kitchen. A bigger rush.', description: 'Split prep islands and a faster dinner crowd.', thresholds: [400, 650, 900],
    service: { solo: { arrivalSeconds: 22, patienceSeconds: 90 }, coop: { arrivalSeconds: 16, patienceSeconds: 70 } }, recipes: ['salad', 'burger'], layout: 1,
  },
  {
    name: 'Last Call', subtitle: 'One rooftop. All the pressure.', description: 'Narrow lanes, impatient guests, your finest service.', thresholds: [500, 800, 1100],
    service: { solo: { arrivalSeconds: 17, patienceSeconds: 70 }, coop: { arrivalSeconds: 12, patienceSeconds: 55 } }, recipes: ['salad', 'burger'], layout: 2,
  },
  {
    name: 'Garden Party', subtitle: 'Soup from the pot, salad from the garden.', description: 'A stock pot joins the line. Stir the soup while the salad waits.', thresholds: [450, 700, 1000],
    service: { solo: { arrivalSeconds: 26, patienceSeconds: 105 }, coop: { arrivalSeconds: 19, patienceSeconds: 80 } }, recipes: ['salad', 'soup'], layout: 0, theme: { patience: 1.1 },
  },
  {
    name: 'Rain Rush', subtitle: 'Wet floors. Hot fries.', description: 'The fryer beeps when the fries are done. Lift them before they burn.', thresholds: [500, 750, 1050],
    service: { solo: { arrivalSeconds: 22, patienceSeconds: 90 }, coop: { arrivalSeconds: 16, patienceSeconds: 70 } }, recipes: ['fries', 'burger'], layout: 1, theme: { walk: .9, arrival: .9 },
  },
  {
    name: "Critic's Night", subtitle: 'Bread from the oven. No second chances.', description: 'Flatbread, soup and salad, and every missed order costs double.', thresholds: [700, 1150, 1600],
    service: { solo: { arrivalSeconds: 22, patienceSeconds: 85 }, coop: { arrivalSeconds: 16, patienceSeconds: 66 } }, recipes: ['flatbread', 'soup', 'salad'], layout: 2, theme: { miss: 40 },
  },
  {
    name: 'Wok Night', subtitle: 'Toss it, plate it, ring the bell.', description: 'Noodles cook only while you toss them. Keep the wok moving.', thresholds: [400, 700, 950],
    service: { solo: { arrivalSeconds: 20, patienceSeconds: 85 }, coop: { arrivalSeconds: 15, patienceSeconds: 66 } }, recipes: ['stirfry', 'salad', 'soup'], layout: 0,
  },
  {
    name: 'Fry-Up', subtitle: 'Grill, fryer and oven, all at once.', description: 'Burgers, fries and flatbread on a split kitchen.', thresholds: [400, 600, 850],
    service: { solo: { arrivalSeconds: 19, patienceSeconds: 80 }, coop: { arrivalSeconds: 14, patienceSeconds: 62 } }, recipes: ['burger', 'fries', 'flatbread'], layout: 1,
  },
  {
    name: 'Banquet', subtitle: 'Every station, every dish.', description: 'The whole menu for a long table. Guests wait a little longer.', thresholds: [750, 1250, 1700],
    service: { solo: { arrivalSeconds: 17, patienceSeconds: 90 }, coop: { arrivalSeconds: 12, patienceSeconds: 70 } }, recipes: ['burger', 'soup', 'flatbread', 'fries', 'stirfry'], layout: 2, theme: { patience: 1.1 },
  },
];
/** `prep` is the short line on the menu board; `steps` says how to make it, on the briefing. */
export const RECIPES: Record<Recipe, { name: string; parts: string[]; points: number; prep: string; steps: string }> = {
  salad: { name: 'Garden salad', parts: ['lettuce:chopped', 'tomato:chopped'], points: 50, prep: 'Chop', steps: 'Chop lettuce and a tomato, plate them, serve.' },
  burger: { name: 'Rooftop burger', parts: ['lettuce:chopped', 'tomato:chopped', 'patty:cooked', 'bun:raw'], points: 80, prep: 'Chop + grill', steps: 'Grill a patty while you chop, then plate it with lettuce, tomato and a bun.' },
  soup: { name: 'Tomato soup', parts: ['tomato:cooked'], points: 60, prep: 'Chop + stir', steps: 'Chop a tomato, put it in the stock pot and hold Work to stir, then plate it.' },
  flatbread: { name: 'Rooftop flatbread', parts: ['dough:cooked', 'tomato:chopped'], points: 70, prep: 'Bake + chop', steps: 'Bake dough in the oven (it burns if you leave it), then plate it with chopped tomato.' },
  fries: { name: 'Hot fries', parts: ['potato:cooked'], points: 50, prep: 'Fry', steps: 'Drop a potato in the fryer and lift it on the beep, before it burns.' },
  stirfry: { name: 'Wok noodles', parts: ['noodles:cooked', 'lettuce:chopped'], points: 90, prep: 'Toss + chop', steps: 'Noodles cook only while you hold Work at the wok. Plate them with chopped lettuce.' },
};
/**
 * Cooking stations (X1). `input` is the one item each takes. The grill, oven and fryer cook on their own (`ready` seconds) and burn
 * (`burn`); the pot and the wok cook only while a chef holds Work (`work`). The grill keeps its own rules (tongs, fire).
 */
export type Cooker = 'grill' | 'pot' | 'oven' | 'fryer' | 'wok';
export const COOKERS: Record<Cooker, { input: string; inputLabel: string; ready: number; burn?: number; work?: boolean }> = {
  grill: { input: 'patty:raw', inputLabel: 'a raw patty', ready: GRILL_COOK_SECONDS },
  pot: { input: 'tomato:chopped', inputLabel: 'a chopped tomato', ready: 3, work: true },
  oven: { input: 'dough:raw', inputLabel: 'raw dough', ready: 6, burn: 16 },
  fryer: { input: 'potato:raw', inputLabel: 'a raw potato', ready: 4, burn: 9 },
  wok: { input: 'noodles:raw', inputLabel: 'raw noodles', ready: 3, work: true },
};
export const cookerOf = (kind: StationKind): (typeof COOKERS)[Cooker] | null => (kind in COOKERS ? COOKERS[kind as Cooker] : null);
/** Which cooker makes a cooked part. */
const COOKED_BY: Record<string, Cooker> = { 'patty:cooked': 'grill', 'tomato:cooked': 'pot', 'dough:cooked': 'oven', 'potato:cooked': 'fryer', 'noodles:cooked': 'wok' };
const SUPPLY_ORDER: readonly Ingredient[] = ['lettuce', 'tomato', 'patty', 'bun', 'dough', 'potato', 'noodles'];
export const LABELS: Record<StationKind, string> = { lettuce: 'Lettuce', tomato: 'Tomato', patty: 'Patties', bun: 'Buns', board: 'Chop', grill: 'Grill', sink: 'Wash', plates: 'Clean plates', counter: 'Prep', serve: 'Serve here', dirty: 'Dirty plates', trash: 'Discard', extinguisher: 'Extinguisher', dough: 'Dough', potato: 'Potatoes', noodles: 'Noodles', pot: 'Stock pot', oven: 'Oven', fryer: 'Fryer', wok: 'Wok' };
export const PRACTICE_STEPS = [
  'Take lettuce from the front crate. Move with WASD, then press E nearby.',
  'Place lettuce on a chopping board with E. Hold F to chop it.',
  'Pick up chopped lettuce. Put it on an empty prep counter for now.',
  'Take a clean plate at the back right. E combines a plate with chopped food.',
  'Chop a tomato too, then add it to your lettuce plate with E.',
  'Carry the finished salad to the right serving hatch. Press E to serve!',
  'Great service! Dirty plates return on the right. Place one in the sink and hold F.',
  'You’re ready! Try a burger, or exit practice and start a timed shift.',
];
/** Score targets are lower in solo without changing recipe or scoring rules. */
export function targets(level: number, mode: Mode): number[] { return SHIFTS[level].thresholds.map(n => mode === 'solo' ? Math.round(n * .6) : n); }
export function starsFor(score: number, level: number, mode: Mode): number { return targets(level, mode).filter(n => score >= n).length; }
export function recipeFor(item: Item | null): Recipe | null {
  if (item?.kind !== 'plate') return null;
  return (Object.keys(RECIPES) as Recipe[]).find(recipe => RECIPES[recipe].parts.length === item.parts.length && RECIPES[recipe].parts.every(p => item.parts.includes(p))) ?? null;
}
export function itemLabel(item: Item | null): string {
  if (!item) return 'Empty hands';
  if (item.kind === 'plate') return recipeFor(item) ? RECIPES[recipeFor(item)!].name : item.parts.length ? `Plate: ${item.parts.map(p => p.split(':')[0]).join(' + ')}` : 'Clean plate';
  if (item.kind === 'dirty') return 'Dirty plate';
  if (item.kind === 'extinguisher') return 'Extinguisher';
  if (item.kind === 'crate') return 'Delivery crate';
  return `${item.state === 'raw' ? '' : `${item.state} `}${item.kind}`;
}
/**
 * Every layout shares a legible perimeter and varies its central prep islands. The back row holds the shift's cookers (two grills when a
 * burger is on and there is room) and the front row its supply crates; the rest are counters. Built from the shift's recipes, so the
 * first three shifts come out exactly as they always were (a test holds them to a fixture).
 */
export function makeStations(level: number): Station[] {
  const shift = SHIFTS[level] ?? SHIFTS[0], parts = [...new Set(shift.recipes.flatMap(r => RECIPES[r].parts))];
  const others = parts.map(p => COOKED_BY[p]).filter((c): c is Cooker => Boolean(c) && c !== 'grill');
  const cookers: Cooker[] = [...(parts.includes('patty:cooked') ? (others.length > 3 ? ['grill'] : ['grill', 'grill']) as Cooker[] : []), ...new Set(others)];
  const supplies = SUPPLY_ORDER.filter(k => parts.some(p => p.startsWith(`${k}:`)));
  const stations: Station[] = [];
  const add = (kind: StationKind, x: number, z: number) => stations.push({ id: `${kind}-${stations.length}`, kind, x, z, item: null, progress: 0, heat: 0, fire: 0 });
  // Back row, left to right; cookers fill the slots in this order of preference.
  const back = [-4.8, -3.2, -1.6, 0, 1.6], prefer = [1, 2, 3, 4, 0];
  back.forEach((x, i) => { const k = prefer.indexOf(i); add(k < cookers.length ? cookers[k] : 'counter', x, -3.2); });
  add('sink', 3.2, -3.2); add('plates', 4.8, -3.2);
  add('extinguisher', -6.4, -1.6); add('counter', -6.4, 0); add('trash', -6.4, 1.6);
  add('counter', 6.4, -1.6); add('serve', 6.4, 0); add('dirty', 6.4, 1.6);
  [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8].forEach((x, i) => add(supplies[i] ?? 'counter', x, 3.2));
  const layout = shift.layout;
  if (layout === 0) { add('board', -1.6, .2); add('counter', 0, .2); add('board', 1.6, .2); }
  if (layout === 1) { add('board', -2.4, 0); add('counter', -2.4, 1.6); add('board', 2.4, 0); add('counter', 2.4, 1.6); }
  if (layout === 2) { add('board', -3.2, 0); add('counter', -1.6, 0); add('counter', 1.6, 0); add('board', 3.2, 0); add('counter', 0, -1.6); }
  return stations;
}
