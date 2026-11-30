import { CHEF_DASH_SPEED, CHEF_WALK_SPEED, cookerOf, DASH_COOLDOWN_SECONDS, DASH_DURATION_SECONDS, GRILL_COOK_SECONDS, LABELS, makeStations, MAX_ACTIVE_ORDERS, recipeFor, RECIPES, SHIFTS, starsFor } from './config';
import { dcos, dhypot, dsin, datan2 } from './dmath';
import { loadDay, loadEndless, loadOutfits, loadProgress, saveDay, saveEndless, saveOutfits, saveProgress } from './storage';
import { ENDLESS_MAX } from './arcade-save';

/** Endless mode (plan v5, X3): orders keep coming, a little faster with every one served, until this many have timed out. */
export const ENDLESS_MISSES = 3;
/** On a set date the orders follow the date, so everyone gets the same ones that day (a shared daily challenge). */
export function orderSeed(date: string, n: number): number { let h = 0x811c9dc5; for (const c of `${date}#${n}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h; }
import { CRATE_PLATES, CRATE_SECONDS, FLICKER_SECONDS, HAZARDS, HAZARD_LINES, MOP_SECONDS, NO_HAZARDS, RUSH_TICKETS, SPILL_AT, SPILL_RADIUS, SPILL_SECONDS, SPILL_SLOW, VIP_PATIENCE, VIP_POINTS, type HazardKind } from './hazards';
import { NO_HOUSE, NO_TOOLS, NO_TWIST, TWISTS, burnAt, chopSeconds, gardenBonus, housePlates, houseSpeed, type House, type Tools, type Twist } from './kitchen-twist';
import { sousInput } from './sous-chef';
import { recordDay } from '../arcade/gig';
import { LogPlayer, packInput, unpackInput, type GhostRace, type KitchenLog } from './kitchen-replay';
import { coachStep } from './coach';
import type { HeadlineId } from '../management/daily-headline';
import { DEFAULT_OUTFIT, isOutfitColor, pinUnlocked, type ChefOutfit, type ChefOutfits, type OutfitPart, type PinId } from './chef-outfit';
import { totalStars } from './arcade-save';
import { ACTION_EFFECT_LIFETIME, MAX_ACTION_EFFECTS } from './action-feedback';
import { CHOP_SECONDS, completedCuts, cutPosition, isVegetable } from './chopping';
import { EMOTION_SECONDS, sampleChefEmotion, type ChefEmotion, type ChefEmotionCue } from './chef-emotion';
import { CHEF_HOP_SECONDS, type ChefHopCue } from './chef-hop';
import { DiningRoom } from './diners';
import { MAX_SERVICE_REWARDS, SERVICE_REWARD_SECONDS, type ServiceReward } from './service-reward';
import type { Chef, ChefActionEffect, GameState, Ingredient, Item, Mode, PlayerInput, Progress, Recipe, SoundEvent, Station } from './types';

const EMPTY_INPUT: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
const INGREDIENTS: string[] = ['lettuce', 'tomato', 'patty', 'bun', 'dough', 'potato', 'noodles'];
const partOf = (item: Item | null): string | null => item && 'state' in item ? `${item.kind}:${item.state}` : null;
/** Frame-rate independent simulation. React only receives a throttled HUD snapshot. */
export class KitchenEngine {
  state: GameState;
  readonly dining = new DiningRoom();
  actionEffects: ChefActionEffect[] = [];
  serviceRewards: ServiceReward[] = [];
  private nextRewardId = 1;
  readonly chefEmotions = new Map<number, ChefEmotionCue>();
  readonly chefHops = new Map<number, ChefHopCue>();
  private grillCooks = new WeakMap<Item, number>();
  private nextEffectId = 1;
  onSound: (event: SoundEvent) => void = () => {};
  private listeners = new Set<() => void>();
  private lastNotify = 0;
  private audioClock = 0;
  private snapshot: GameState;
  /** Today's headline twist for the shift being played (none in practice). */
  twist: Twist = NO_TWIST;
  /** Garden produce the restaurant has in its pantry (K6), by kitchen ingredient name. Set by the kitchen screen on Reddit. */
  garden: string[] = [];
  /** The owner's chef skill ranks as kitchen tools (X5). Set by the kitchen screen on Reddit. */
  tools: Tools = NO_TOOLS;
  /** Your restaurant in the kitchen (K7): station levels and tier, and the name of a hired chef who washes up in solo (null: none). */
  house: House = NO_HOUSE;
  sous: string | null = null;
  /** "Show me" in practice (X6): the station the coach points at, until this many seconds into the shift. */
  ghost: { station: string; until: number } | null = null;
  /** The Daily Kitchen run being recorded (V2), its last finished log, and the bonuses set aside while it plays (it is plain for everyone). */
  recording: KitchenLog | null = null;
  lastLog: KitchenLog | null = null;
  private tick = 0;
  private lastBits = -1;
  private setAside: { house: House; tools: Tools; garden: string[]; sous: string | null } | null = null;
  /** V3: a log being watched in this kitchen (it drives the chefs; nothing is saved), and a ghost racing beside a daily run. */
  watching: { player: LogPlayer; name: string } | null = null;
  /** V4: an online co-op shift: the fixed-step loop hands this device's input to the lockstep instead of stepping the engine itself. */
  net: { step(local: PlayerInput): void } | null = null;
  /** Which chef this device plays (1 is the friend's chef in online co-op): the camera follows it and the prompt is for it. */
  localChef = 0;
  race: GhostRace | null = null;
  constructor() {
    this.state = { phase: 'menu', mode: 'solo', level: 0, practice: false, paused: false, time: 180, elapsed: 0, score: 0, combo: 0, orderPoints: 0, tips: 0, penalties: 0, served: 0, missed: 0, orders: [], stations: makeStations(0), chefs: this.makeChefs(), plates: 4, dirty: 0, returns: [], nextOrder: 0, nextId: 1, message: '', messageKind: 'info', messageTime: 0, tutorial: 0, results: null, progress: loadProgress(), progressSaveFailed: false, outfits: loadOutfits(), outfitSaveFailed: false, revision: 0, sound: true, music: true, date: '', headline: null, day: loadDay(), endless: false, endlessBest: loadEndless(), spill: null, flicker: 0, crateLeft: 0, hazardNext: 0, hazards: { ...NO_HAZARDS } };
    this.snapshot = { ...this.state };
  }
  private makeChefs(): Chef[] { return [0, 1].map(id => ({ id, x: id === 0 ? -3.5 : 3.5, z: 1.1, facing: 0, held: null, near: null, moving: false, working: false, dash: 0, cooldown: 0 })); }
  subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener); };
  getSnapshot = (): GameState => this.snapshot;
  notify(): void { this.state.revision++; this.snapshot = { ...this.state }; this.listeners.forEach(fn => fn()); }
  unlocked(level: number, mode = this.state.mode): boolean { return level === 0 || starsFor(this.state.progress[mode][level - 1], level - 1, mode) >= 1; }
  /** Take the scores and outfits the server holds for this player. A best in this session is never lowered by an older copy. */
  hydrate(progress: Progress, outfits: ChefOutfits): void {
    const best = (a: number[], b: number[]): number[] => a.map((v, i) => Math.max(v, b[i] ?? 0));
    this.state.progress = { solo: best(this.state.progress.solo, progress.solo), coop: best(this.state.progress.coop, progress.coop) };
    this.state.outfits = outfits; this.notify();
  }
  select(level: number, mode: Mode): void { this.dining.reset(); this.chefHops.clear(); this.resetEmotions(); this.actionEffects = []; this.serviceRewards = []; this.state.mode = mode; this.state.level = this.unlocked(level, mode) ? level : 0; this.state.stations = makeStations(this.state.level); this.notify(); }
  setPhase(phase: GameState['phase']): void {
    if (phase !== 'playing' && (this.recording || this.watching)) this.endDaily();
    if (phase !== 'playing') this.race = null; this.dining.reset(); this.chefHops.clear(); this.resetEmotions(); this.actionEffects = []; this.serviceRewards = []; this.state.phase = phase; this.state.paused = false; this.state.chefs.forEach(c => { c.moving = false; c.working = false; }); this.notify(); }
  /** The UTC date and its headline: today's shift then plays under the headline's twist, and solo results count for the catering gig. */
  setDay(date: string, headline: HeadlineId | null): void { this.state.date = date; this.state.headline = headline; if (this.state.day?.date !== date) this.state.day = undefined; this.notify(); }
  setAudio(key: 'sound' | 'music', value: boolean): void { this.state[key] = value; this.notify(); }
  /** Cosmetic changes only; preserve the other chef, scores and all simulation state. */
  setOutfitColor(id: number, part: OutfitPart, color: string): void {
    if ((id !== 0 && id !== 1) || (part !== 'hat' && part !== 'apron') || !isOutfitColor(color)) return;
    this.updateOutfit(id, { ...this.state.outfits[id], [part]: color });
  }
  /** A hat pin (X7), only once the kitchen stars have earned it; null takes it off. */
  setOutfitPin(id: number, pin: PinId | null): void {
    if ((id !== 0 && id !== 1) || (pin !== null && !pinUnlocked(pin, totalStars(this.state.progress)))) return;
    const { hat, apron } = this.state.outfits[id]; this.updateOutfit(id, pin ? { hat, apron, pin } : { hat, apron });
  }
  resetOutfit(id: number): void {
    if (id === 0 || id === 1) this.updateOutfit(id, { ...DEFAULT_OUTFIT });
  }
  private updateOutfit(id: 0 | 1, outfit: ChefOutfit): void {
    if (this.state.phase !== 'menu' && this.state.phase !== 'briefing') return;
    const outfits: ChefOutfits = [...this.state.outfits]; outfits[id] = outfit;
    this.state.outfits = outfits;
    this.state.outfitSaveFailed = !saveOutfits(outfits);
    this.notify();
  }
  /** Retry a blocked write without discarding the best scores held in this session. */
  retryProgressSave(): void {
    if (!this.state.progressSaveFailed) return;
    this.state.progressSaveFailed = !saveProgress(this.state.progress);
    this.notify();
  }
  /**
   * Start today's Daily Kitchen (V2): the date's shift, solo, with the day's headline, and no restaurant bonuses, recorded as an input log
   * for the server to replay. The live kitchen steps at the replay's fixed step, so the server sees the same shift the player played.
   */
  startDaily(level: number, race: GhostRace | null = null): void {
    this.race = race;
    this.setAside = { house: this.house, tools: this.tools, garden: this.garden, sous: this.sous };
    this.house = NO_HOUSE; this.tools = NO_TOOLS; this.garden = []; this.sous = null;
    this.state.mode = 'solo'; this.state.level = level; this.state.stations = makeStations(level);
    this.start(false);
    this.recording = { v: 1, level, mode: 'solo', date: this.state.date, headline: this.state.headline, steps: [] }; this.tick = 0; this.lastBits = -1;
  }
  /** Watch a recorded run (V3): the log plays the kitchen from the start, at the fixed step, under its own day and headline. */
  watch(log: KitchenLog, name: string): void {
    this.endDaily(); this.setAside = { house: this.house, tools: this.tools, garden: this.garden, sous: this.sous };
    this.house = NO_HOUSE; this.tools = NO_TOOLS; this.garden = []; this.sous = null;
    this.state.mode = log.mode; this.state.level = log.level; this.state.stations = makeStations(log.level); this.setDay(log.date, log.headline);
    this.start(false); this.watching = { player: new LogPlayer(log), name }; this.tick = 0;
  }
  private endDaily(): void {
    this.watching = null;
    if (this.recording) { this.lastLog = this.recording; this.recording = null; }
    if (this.setAside) { ({ house: this.house, tools: this.tools, garden: this.garden, sous: this.sous } = this.setAside); this.setAside = null; }
  }
  /** Practice's "Show me" (X6): say the coach's next step and mark its station for four seconds. */
  showMe(): void { const step = coachStep(this.state, this.state.chefs[0]); this.ghost = step.station ? { station: step.station, until: this.state.elapsed + 4 } : null; this.say(step.line); this.notify(); }
  pause(value: boolean): void { if (this.state.phase !== 'playing') return; this.state.paused = value; this.notify(); }
  start(practice = false, endless = false): void {
    if (this.recording || this.watching) this.endDaily(); // a new shift abandons an unfinished daily run or a watched one
    this.dining.reset();
    this.chefHops.clear();
    this.resetEmotions();
    this.actionEffects = []; this.serviceRewards = [];
    const { level, mode, progress, sound, music } = this.state;
    const base = practice || !this.state.headline ? NO_TWIST : TWISTS[this.state.headline], theme = practice ? undefined : SHIFTS[level].theme;
    // A shift's theme (X2) sits on top of the day's headline.
    this.twist = theme ? { ...base, walk: base.walk * (theme.walk ?? 1), arrival: base.arrival * (theme.arrival ?? 1), patience: base.patience * (theme.patience ?? 1), tip: base.tip * (theme.tip ?? 1), miss: Math.max(base.miss, theme.miss ?? 0) } : base;
    Object.assign(this.state, { phase: 'playing', practice, paused: false, time: 180, elapsed: 0, score: 0, combo: 0, orderPoints: 0, tips: 0, penalties: 0, served: 0, missed: 0, orders: [], stations: makeStations(level), chefs: this.makeChefs(), plates: (mode === 'solo' ? 4 : 6) + housePlates(this.house.tier), dirty: 0, returns: [], nextOrder: SHIFTS[level].service[mode].arrivalSeconds * this.twist.arrival, nextId: 1, message: '', messageKind: 'info', messageTime: 0, tutorial: 0, results: null, progress, sound, music, endless: endless && !practice, spill: null, flicker: 0, crateLeft: 0, hazardNext: 0, hazards: { ...NO_HAZARDS } });
    const menu = SHIFTS[level].recipes; this.addOrder(menu[0]); if (!practice) this.addOrder(menu[1] ?? menu[0]);
    this.notify();
  }
  private addOrder(recipe?: Recipe, vip = false): void {
    const s = this.state;
    const duration = SHIFTS[s.level].service[s.mode].patienceSeconds * this.twist.patience * (vip ? VIP_PATIENCE : 1);
    // Two recipes keep the original rule (the second every third order); longer menus take turns by the same number.
    const n = s.date ? orderSeed(s.date, s.nextId) : s.nextId + 1, menu = SHIFTS[s.level].recipes; // the old rule read the id after it was taken
    const pick = menu.length === 2 ? menu[n % 3 === 0 ? 1 : 0] : menu[n % menu.length];
    s.orders.push({ id: s.nextId++, recipe: recipe ?? pick, remaining: duration, duration, ...(vip ? { vip: true } : {}) });
    this.dining.order(s.orders[s.orders.length - 1], s.elapsed);
  }
  say(message: string, kind: GameState['messageKind'] = 'info'): void { this.state.message = message; this.state.messageKind = kind; this.state.messageTime = 3; }
  private sound(event: SoundEvent): void { if (this.state.sound) this.onSound(event); }
  private actionFeedback(kind: ChefActionEffect['kind'], chef: Chef, station: Station, ingredient?: Ingredient, cutIndex?: number): void {
    if (this.state.phase !== 'playing' || this.state.paused || (chef.id !== 0 && this.state.mode !== 'coop')) return;
    this.actionEffects.push({ id: this.nextEffectId++, kind, chefId: chef.id, stationId: station.id, x: station.x + (cutIndex ? cutPosition(cutIndex) : 0), z: station.z, startedAt: this.state.elapsed, ingredient, ...(cutIndex ? { cutIndex, item: station.item ?? undefined } : {}) });
    if (this.actionEffects.length > MAX_ACTION_EFFECTS) this.actionEffects.shift();
  }
  private resetEmotions(): void {
    this.chefEmotions.clear();
    this.grillCooks = new WeakMap<Item, number>();
  }
  private react(chefId: number, kind: ChefEmotion): void {
    const s = this.state;
    if (s.phase !== 'playing' || s.paused || !s.chefs.some(c => c.id === chefId) || (chefId !== 0 && s.mode !== 'coop')) return;
    const from = sampleChefEmotion(this.chefEmotions.get(chefId), s.elapsed);
    this.chefEmotions.set(chefId, { kind, startedAt: s.elapsed, from });
  }
  private placedFood(chef: Chef, station: Station, item: Item): void {
    if ('state' in item) this.actionFeedback('place', chef, station, item.kind);
    else if (item.kind === 'plate' && item.parts.length > 0) this.actionFeedback('place', chef, station);
  }
  nearest(chef: Chef): Station | null {
    let nearest: Station | null = null, best = 1.8;
    for (const station of this.state.stations) {
      const dx = station.x - chef.x, dz = station.z - chef.z;
      const distance = dhypot(dx, dz);
      const dot = distance > 0 ? (dsin(chef.facing) * dx + dcos(chef.facing) * dz) / distance : 0;
      const adjusted = distance + (1 - dot) * .16;
      if (adjusted < best) { best = adjusted; nearest = station; }
    }
    return nearest;
  }
  canMove(x: number, z: number): boolean {
    if (x < -7.15 || x > 7.15 || z < -4.3 || z > 4.3) return false;
    return !this.state.stations.some(st => Math.abs(x - st.x) < 1.04 && Math.abs(z - st.z) < 1.04);
  }
  private move(chef: Chef, dx: number, dz: number): void {
    // Small substeps keep dashes from tunnelling through counter footprints.
    const steps = Math.max(1, Math.ceil(dhypot(dx, dz) / .12));
    for (let i = 0; i < steps; i++) {
      if (this.canMove(chef.x + dx / steps, chef.z)) chef.x += dx / steps;
      if (this.canMove(chef.x, chef.z + dz / steps)) chef.z += dz / steps;
    }
  }
  private combine(a: Item | null, b: Item | null): Item | null {
    const plate = a?.kind === 'plate' ? a : b?.kind === 'plate' ? b : null;
    const food = a?.kind === 'plate' ? b : a;
    if (!plate || !food || !('state' in food)) return null;
    const part = `${food.kind}:${food.state}`, parts = [...plate.parts, part];
    if (plate.parts.includes(part) || !Object.values(RECIPES).some(r => parts.every(p => r.parts.includes(p)))) return null;
    return { kind: 'plate', parts: [...plate.parts, part] };
  }
  /** Only highlight ingredients an active chef's pick action can actually collect. */
  isIngredientSelectable(station: Station): boolean {
    const s = this.state;
    if (s.phase !== 'playing' || s.paused || station.fire > 0) return false;
    const supply = INGREDIENTS.includes(station.kind);
    const looseIngredient = ['board', 'counter', 'grill', 'sink'].includes(station.kind)
      && station.item !== null && 'state' in station.item;
    if (!supply && !looseIngredient) return false;
    return s.chefs.some(chef => {
      if ((chef.id !== 0 && s.mode !== 'coop') || chef.near !== station.id) return false;
      if (!chef.held) return true;
      // A compatible ingredient can also be collected directly onto a held plate.
      return !supply && chef.held.kind === 'plate' && this.combine(chef.held, station.item) !== null;
    });
  }
  interact(chef: Chef, station: Station): void {
    const s = this.state;
    if (station.fire > 0) { this.say('Fire! Take the extinguisher and hold Work nearby.'); return; }
    if (INGREDIENTS.includes(station.kind)) {
      if (chef.held) { this.say('Hands full — put your item on a prep counter.'); return; }
      chef.held = { kind: station.kind as Ingredient, state: 'raw' }; this.sound('pick');
      if (station.kind === 'lettuce' && s.tutorial === 0) s.tutorial = 1;
      return;
    }
    if (station.kind === 'plates' && chef.held?.kind === 'crate') { s.plates += CRATE_PLATES; chef.held = null; s.hazards.crate++; s.crateLeft = 0; this.say(`Delivery stocked: ${CRATE_PLATES} more clean plates.`); this.sound('pick'); return; }
    if (station.kind === 'plates') {
      if (chef.held?.kind === 'plate' && chef.held.parts.length === 0) { s.plates++; chef.held = null; }
      else if (!chef.held && s.plates > 0) { chef.held = { kind: 'plate', parts: [] }; s.plates--; s.tutorial = Math.max(s.tutorial, 4); this.sound('pick'); }
      else this.say(s.plates === 0 ? 'No clean plates — collect and wash a dirty one.' : 'Put your food down before taking a plate.');
      return;
    }
    if (station.kind === 'dirty') { if (!chef.held && s.dirty > 0) { chef.held = { kind: 'dirty' }; s.dirty--; this.sound('pick'); } else this.say('Served plates return here after 7 seconds.'); return; }
    if (station.kind === 'extinguisher') {
      if (chef.held?.kind === 'extinguisher') chef.held = null;
      else if (!chef.held) chef.held = { kind: 'extinguisher' };
      else this.say('Set down your food first.');
      return;
    }
    if (station.kind === 'trash') {
      if (chef.held?.kind === 'plate') s.plates++;
      if (chef.held?.kind === 'dirty') s.dirty++;
      chef.held = null; this.say('All clear. Back to cooking!'); return;
    }
    if (station.kind === 'serve') {
      const recipe = recipeFor(chef.held);
      const vipIndex = s.orders.findIndex(order => order.recipe === recipe && order.vip), index = vipIndex >= 0 ? vipIndex : s.orders.findIndex(order => order.recipe === recipe);
      if (index < 0 || !recipe) { this.say(recipe ? 'No matching order. Keep the dish for the next guest.' : 'Finish a recipe on a clean plate before serving.'); return; }
      const order = s.orders[index];
      s.combo = Math.min(5, s.combo + 1);
      const points = Math.round(RECIPES[recipe].points * (recipe === 'burger' ? this.twist.burger : 1) * (s.practice ? 1 : gardenBonus(this.garden)) * (order.vip ? VIP_POINTS : 1));
      if (order.vip) s.hazards.vip++;
      const tip = Math.round((Math.round(20 * order.remaining / order.duration) + (s.combo - 1) * (5 + this.tools.rhythm)) * this.twist.tip * (1 + .05 * this.tools.charm));
      s.orderPoints += points; s.tips += tip; s.score = s.orderPoints + s.tips - s.penalties; s.served++;
      if (s.phase === 'playing' && !s.paused && (chef.id === 0 || s.mode === 'coop')) {
        if (this.serviceRewards.length >= MAX_SERVICE_REWARDS) this.serviceRewards.shift();
        const slot = Array.from({ length: MAX_SERVICE_REWARDS }, (_, i) => i).find(i => !this.serviceRewards.some(reward => reward.slot === i)) ?? 0;
        this.serviceRewards.push({ id: this.nextRewardId++, orderId: order.id, chefId: chef.id, recipe, points, tip, total: points + tip, x: station.x, z: station.z, slot, startedAt: s.elapsed });
      }
      this.dining.serve(order.id, s.elapsed);
      s.orders.splice(index, 1); s.returns.push(7); chef.held = null;
      this.say(`Beautifully served! +${points}  +${tip} tip`, 'service'); this.sound('serve');
      this.react(chef.id, 'happy');
      if (s.practice) { s.tutorial = Math.max(s.tutorial, 6); this.addOrder(SHIFTS[s.level].recipes[1] ?? SHIFTS[s.level].recipes[0]); }
      else if (s.orders.length < 2) this.addOrder();
      return;
    }
    if (station.kind === 'grill' && chef.held && !(chef.held.kind === 'patty' && chef.held.state === 'raw') && !station.item) { this.say('Only a raw patty goes on the grill.'); return; }
    const cooker = cookerOf(station.kind);
    if (cooker && station.kind !== 'grill' && chef.held && partOf(chef.held) !== cooker.input && !station.item) { this.say(`Only ${cooker.inputLabel} goes in the ${LABELS[station.kind].toLowerCase()}.`); return; }
    if (station.kind === 'sink' && chef.held && chef.held.kind !== 'dirty' && !station.item) { this.say('Place a dirty plate here, then hold Work to wash.'); return; }
    const combined = this.combine(chef.held, station.item);
    if (combined) {
      if (chef.held?.kind === 'plate') { chef.held = combined; station.item = null; }
      else { station.item = combined; if (chef.held) this.placedFood(chef, station, chef.held); chef.held = null; }
      station.progress = 0;
      if (recipeFor(combined)) this.react(chef.id, 'happy');
      if (recipeFor(combined) === 'salad') s.tutorial = Math.max(s.tutorial, 5);
      this.sound('pick'); return;
    }
    if (chef.held && station.item) { this.say('Counter occupied. Use an empty one, or combine prepared food with a plate.'); return; }
    [chef.held, station.item] = [station.item, chef.held];
    if (station.item) this.placedFood(chef, station, station.item);
    if (station.kind === 'grill' && station.item?.kind === 'patty' && station.item.state === 'raw') this.grillCooks.set(station.item, chef.id);
    station.progress = 0; station.heat = 0;
    this.sound('pick');
    if (chef.held && 'state' in chef.held && chef.held.state === 'chopped') s.tutorial = Math.max(s.tutorial, 3);
  }
  private work(chef: Chef, station: Station, dt: number): void {
    const s = this.state;
    if (chef.held?.kind === 'extinguisher' && station.fire > 0) {
      chef.working = true; station.fire = Math.max(0, station.fire - dt / 2);
      if (station.fire === 0) { station.heat = 0; this.say('Fire out! Discard the burnt patty.'); }
      return;
    }
    if (station.fire > 0 || chef.held) return;
    // The pot and the wok cook only while a chef holds Work (X1).
    const cooker = cookerOf(station.kind);
    if (cooker?.work && station.item && 'state' in station.item && partOf(station.item) === cooker.input) {
      chef.working = true; station.progress = Math.min(1, station.progress + dt / cooker.ready);
      if (this.audioClock <= 0) { this.sound('wash'); this.audioClock = .3; }
      if (station.progress >= 1 - 1e-9) { station.progress = 0; station.item.state = 'cooked'; this.say(station.kind === 'pot' ? 'Soup is ready. Bring a plate.' : 'Noodles tossed. Bring a plate.'); }
      return;
    }
    const chopping = station.kind === 'board' && isVegetable(station.item) && station.item.state === 'raw';
    const washing = station.kind === 'sink' && station.item?.kind === 'dirty';
    if (!chopping && !washing) return;
    chef.working = true;
    const previousCuts = completedCuts(station.progress);
    station.progress = Math.min(1, station.progress + dt / (chopping ? chopSeconds(CHOP_SECONDS, this.tools) * houseSpeed(this.house.prep) : 2.5));
    // Contact boundaries belong to the board, not a global audio clock. Co-op
    // retains its additive work rate without duplicating a shared-board impact.
    if (chopping && isVegetable(station.item)) {
      for (let cut = previousCuts + 1; cut <= completedCuts(station.progress); cut++) {
        this.actionFeedback('chop', chef, station, station.item.kind, cut);
        this.sound('chop');
      }
    } else if (dt > 0 && this.audioClock <= 0) { this.sound('wash'); this.audioClock = .25; }
    if (station.progress >= 1 - 1e-9) {
      station.progress = 0;
      if (chopping && station.item && 'state' in station.item) { station.item.state = 'chopped'; s.tutorial = Math.max(s.tutorial, 2); }
      if (washing) { station.item = { kind: 'plate', parts: [] }; this.actionFeedback('wash', chef, station); if (s.tutorial >= 6) s.tutorial = 7; this.say('Squeaky clean! Pick up your plate.'); }
    }
  }
  /** Inputs use ground-plane camera right/forward, not assumed world directions. */
  update(dt: number, inputs: PlayerInput[], basis = { rx: 1, rz: 0, fx: 0, fz: -1 }): void {
    const s = this.state;
    if (s.phase !== 'playing' || s.paused) return;
    dt = Math.min(dt, .05);
    if (this.watching) { inputs = this.watching.player.inputsAt(this.tick++); this.race = null; }
    this.race?.step();
    if (this.recording) {
      // The stick as the log stores it (eighths), so the live shift and its replay are the same shift.
      const bits = packInput(inputs[0] ?? EMPTY_INPUT); inputs = [unpackInput(bits), ...inputs.slice(1)];
      if (bits !== this.lastBits || inputs[0].pick || inputs[0].dash) { this.recording.steps.push([this.tick, 0, bits]); this.lastBits = inputs[0].pick || inputs[0].dash ? -1 : bits; }
      this.tick++;
    }
    s.elapsed += dt; this.audioClock -= dt;
    this.actionEffects = this.actionEffects.filter(effect => s.elapsed - effect.startedAt < ACTION_EFFECT_LIFETIME[effect.kind]);
    this.serviceRewards = this.serviceRewards.filter(reward => s.elapsed - reward.startedAt < SERVICE_REWARD_SECONDS);
    for (const [id, cue] of this.chefEmotions) if (s.elapsed >= cue.startedAt + EMOTION_SECONDS[cue.kind]) this.chefEmotions.delete(id);
    for (const [id, cue] of this.chefHops) if (s.elapsed >= cue.startedAt + CHEF_HOP_SECONDS) this.chefHops.delete(id);
    if (!s.practice && !s.endless) s.time = Math.max(0, s.time - dt);
    s.messageTime = Math.max(0, s.messageTime - dt);
    for (const chef of s.chefs.slice(0, s.mode === 'solo' && !this.sous ? 1 : 2)) {
      const input = s.mode === 'solo' && chef.id === 1 ? sousInput(this, chef, basis) : inputs[chef.id] ?? EMPTY_INPUT;
      chef.working = false;
      const magnitude = dhypot(input.x, input.y);
      const hasDirection = magnitude > .1;
      const x = (basis.rx * input.x + basis.fx * input.y) / Math.max(1, magnitude);
      const z = (basis.rz * input.x + basis.fz * input.y) / Math.max(1, magnitude);
      if (chef.dash === 0 && hasDirection) chef.facing = datan2(x, z);
      if (input.dash && chef.cooldown <= 1e-9) {
        chef.dash = DASH_DURATION_SECONDS;
        chef.cooldown = DASH_COOLDOWN_SECONDS;
        this.sound('dash');
      }
      // Keep the burst's heading after keys are released. Split the final frame so
      // distance is independent of render rate and walking resumes without a jump.
      const dashTime = Math.min(dt, chef.dash);
      const walkTime = dt - dashTime;
      chef.moving = hasDirection || dashTime > 0;
      if (dashTime > 0) this.move(chef, dsin(chef.facing) * CHEF_DASH_SPEED * dashTime, dcos(chef.facing) * CHEF_DASH_SPEED * dashTime);
      if (walkTime > 0 && hasDirection) {
        chef.facing = datan2(x, z); const wet = this.inSpill(chef) ? SPILL_SLOW : 1;
        this.move(chef, x * CHEF_WALK_SPEED * this.twist.walk * wet * walkTime, z * CHEF_WALK_SPEED * this.twist.walk * wet * walkTime);
      }
      chef.dash = Math.max(0, chef.dash - dt);
      chef.cooldown = Math.max(0, chef.cooldown - dt);
      if (chef.dash < 1e-9) chef.dash = 0;
      if (chef.cooldown < 1e-9) chef.cooldown = 0;
      const station = this.nearest(chef); chef.near = station?.id ?? null;
      // Input is edge-triggered. Never restart a hop midair or delay the actual interaction.
      if (input.pick && !this.chefHops.has(chef.id)) this.chefHops.set(chef.id, { startedAt: s.elapsed });
      if (input.pick && station) this.interact(chef, station);
      else if (input.pick) this.say('Move close to a station to pick up or place.');
      if (input.work && s.spill && this.inSpill(chef)) this.mop(chef, dt);
      else if (input.work && station) this.work(chef, station, dt);
    }
    if (!s.practice && !s.endless) this.hazardTick(dt);
    for (const station of s.stations) {
      if (station.kind !== 'grill' || !station.item || station.item.kind !== 'patty' || station.fire > 0 || s.flicker > 0) continue;
      station.heat += dt;
      if (station.heat >= GRILL_COOK_SECONDS * houseSpeed(this.house.grill) && station.item.state === 'raw') { station.item.state = 'cooked'; this.say('Patty ready! Take it off the grill.'); }
      if (station.heat >= burnAt(this.tools) && station.item.state === 'cooked') {
        station.item.state = 'burnt'; this.say('Patty burnt — discard it before a fire starts!');
        const cook = this.grillCooks.get(station.item);
        if (cook !== undefined) this.react(cook, 'disappointed');
        this.grillCooks.delete(station.item);
      }
      if (station.heat >= burnAt(this.tools) + 6) { station.fire = 1; this.sound('fire'); this.say('Watch the grill! Grab the extinguisher.'); }
    }
    // The oven and the fryer cook by themselves and burn if left (X1). The fryer beeps when it is done.
    for (const station of s.stations) {
      const cooker = cookerOf(station.kind);
      if (!cooker || cooker.work || station.kind === 'grill' || !station.item || !('state' in station.item) || station.item.kind !== cooker.input.split(':')[0] || s.flicker > 0) continue;
      station.heat += dt; station.progress = station.item.state === 'raw' ? Math.min(.99, station.heat / cooker.ready) : 0;
      if (station.heat >= cooker.ready && station.item.state === 'raw') { station.item.state = 'cooked'; station.progress = 0; this.say(station.kind === 'fryer' ? 'Beep! Lift the fries.' : 'Flatbread baked. Take it out.'); this.sound('beep'); }
      if (cooker.burn && station.heat >= cooker.burn && station.item.state === 'cooked') { station.item.state = 'burnt'; this.say(`Burnt in the ${LABELS[station.kind].toLowerCase()}. Discard it.`); }
    }
    s.returns = s.returns.map(t => t - dt).filter(t => { if (t <= 0) { s.dirty++; return false; } return true; });
    if (!s.practice) {
      for (const order of s.orders) order.remaining -= dt;
      const expiredOrders = s.orders.filter(order => order.remaining <= 0);
      expiredOrders.forEach(order => this.dining.miss(order.id, s.elapsed));
      const expired = expiredOrders.length;
      if (expired) { s.missed += expired; s.penalties += expired * this.twist.miss; s.score = s.orderPoints + s.tips - s.penalties; s.combo = 0; this.sound('miss'); this.say('An order timed out. Fresh start — keep cooking!'); }
      s.orders = s.orders.filter(order => order.remaining > 0);
      s.nextOrder -= dt;
      if ((s.nextOrder <= 0 || s.orders.length === 0) && s.orders.length < MAX_ACTIVE_ORDERS) { this.addOrder(); s.nextOrder = SHIFTS[s.level].service[s.mode].arrivalSeconds * this.twist.arrival * (s.endless ? Math.max(.5, 1 - .02 * s.served) : 1); }
      if (s.time <= 0 || s.endless && s.missed >= ENDLESS_MISSES) this.finish();
    }
    if (s.phase === 'playing') this.dining.update(dt, s.elapsed, s.orders);
    this.lastNotify += dt;
    if (this.lastNotify >= .08) { this.lastNotify = 0; this.notify(); }
  }
  private inSpill(chef: Chef): boolean { const p = this.state.spill; return p !== null && dhypot(chef.x - p.x, chef.z - p.z) < SPILL_RADIUS; }
  private mop(chef: Chef, dt: number): void {
    const s = this.state; if (!s.spill) return; chef.working = true; s.spill.mop += dt;
    if (s.spill.mop >= MOP_SECONDS) { s.spill = null; s.hazards.spill++; this.say('Floor mopped. Mind your step!'); this.sound('wash'); }
  }
  /** Start the timetable's hazards as their time comes, and run down the ones in play. */
  private hazardTick(dt: number): void {
    const s = this.state, plan = HAZARDS[s.level % HAZARDS.length] ?? [];
    while (s.hazardNext < plan.length && s.elapsed >= plan[s.hazardNext].at && this.trigger(plan[s.hazardNext].kind)) s.hazardNext++;
    if (s.spill) { s.spill.left -= dt; if (s.spill.left <= 0) s.spill = null; }
    s.flicker = Math.max(0, s.flicker - dt);
    if (s.crateLeft > 0) { s.crateLeft -= dt; if (s.crateLeft <= 0) { s.crateLeft = 0; const at = s.stations.find(st => st.item?.kind === 'crate'); if (at) { at.item = null; this.say('The driver took the crate back.'); } } }
  }
  /** False when the hazard has to wait (no front counter is free for the crate). */
  private trigger(kind: HazardKind): boolean {
    const s = this.state;
    if (kind === 'crate') {
      const plates = s.stations.find(st => st.kind === 'plates')!, free = s.stations.filter(st => st.kind === 'counter' && !st.item && st.z > 3).sort((a, b) => dhypot(a.x - plates.x, a.z - plates.z) - dhypot(b.x - plates.x, b.z - plates.z))[0];
      if (!free) return false;
      free.item = { kind: 'crate' }; s.crateLeft = CRATE_SECONDS;
    }
    if (kind === 'spill') s.spill = { ...SPILL_AT, left: SPILL_SECONDS, mop: 0 };
    if (kind === 'flicker') { s.flicker = FLICKER_SECONDS; s.hazards.flicker++; }
    // A VIP or a rush may pass the usual queue cap by two: the dining room seats six and has a lobby for the rest.
    if (kind === 'vip' && s.orders.length < MAX_ACTIVE_ORDERS + 2) this.addOrder(undefined, true);
    if (kind === 'rush') { for (let i = 0; i < RUSH_TICKETS && s.orders.length < MAX_ACTIVE_ORDERS + 2; i++) this.addOrder(); s.hazards.rush++; }
    this.say(HAZARD_LINES[kind]); this.sound(kind); return true;
  }
  finish(): void {
    const s = this.state;
    if (s.practice || s.phase !== 'playing') return;
    const daily = this.recording !== null, watched = this.watching !== null; this.endDaily();
    if (watched) { s.results = { score: s.score, orderPoints: s.orderPoints, tips: s.tips, penalties: s.penalties, served: s.served, missed: s.missed, stars: starsFor(s.score, s.level, s.mode), gained: 0, level: s.level, mode: s.mode, newBest: false, unlocked: false, hazards: { ...s.hazards }, watched: true }; this.actionEffects = []; this.serviceRewards = []; this.chefHops.clear(); this.resetEmotions(); this.dining.reset(); s.phase = 'results'; s.paused = false; this.notify(); return; }
    if (this.twist.dirty && s.dirty) { s.penalties += this.twist.dirty * s.dirty; s.score = s.orderPoints + s.tips - s.penalties; }
    if (s.endless) {
      const newBest = s.score > s.endlessBest; if (newBest) { s.endlessBest = Math.min(ENDLESS_MAX, s.score); saveEndless(s.endlessBest); }
      s.results = { score: s.score, orderPoints: s.orderPoints, tips: s.tips, penalties: s.penalties, served: s.served, missed: s.missed, stars: 0, gained: 0, level: s.level, mode: s.mode, newBest, unlocked: false, endless: true, endlessBest: s.endlessBest };
      this.actionEffects = []; this.serviceRewards = []; this.chefHops.clear(); this.resetEmotions(); this.dining.reset();
      s.phase = 'results'; s.paused = false; this.notify(); return;
    }
    const stars = starsFor(s.score, s.level, s.mode), before = starsFor(s.progress[s.mode][s.level], s.level, s.mode);
    const newBest = s.score > s.progress[s.mode][s.level];
    const wasUnlocked = s.level < SHIFTS.length - 1 && this.unlocked(s.level + 1);
    if (newBest) s.progress = { ...s.progress, [s.mode]: s.progress[s.mode].map((n, i) => i === s.level ? s.score : n) };
    if (newBest || s.progressSaveFailed) s.progressSaveFailed = !saveProgress(s.progress);
    if (s.mode === 'solo' && s.date && s.score > ((s.day?.date === s.date ? s.day.best[s.level] : 0) ?? 0)) { s.day = recordDay(s.day, s.date, s.level, s.score); saveDay(s.day); }
    s.results = { score: s.score, orderPoints: s.orderPoints, tips: s.tips, penalties: s.penalties, served: s.served, missed: s.missed, stars, gained: Math.max(0, stars - before), level: s.level, mode: s.mode, newBest, unlocked: !wasUnlocked && stars > 0 && s.level < SHIFTS.length - 1, hazards: { ...s.hazards }, ...(daily ? { daily: true } : {}) };
    this.actionEffects = []; this.serviceRewards = [];
    this.chefHops.clear();
    this.resetEmotions();
    this.dining.reset();
    s.phase = 'results'; s.paused = false; this.notify();
  }
  prompt(chef: Chef): string {
    if (this.state.spill && this.inSpill(chef)) return 'Hold Work · Mop';
    const station = this.state.stations.find(st => st.id === chef.near);
    if (!station) return 'Move near a station';
    if (station.fire > 0) return chef.held?.kind === 'extinguisher' ? 'Hold Work · Extinguish' : 'Fire! Find extinguisher';
    if (station.kind === 'board' && station.item && 'state' in station.item && station.item.state === 'raw') return 'Hold Work · Chop';
    if (station.kind === 'sink' && station.item?.kind === 'dirty') return 'Hold Work · Wash';
    const cooker = cookerOf(station.kind);
    if (cooker?.work && partOf(station.item) === cooker.input) return station.kind === 'pot' ? 'Hold Work · Stir' : 'Hold Work · Toss';
    if (station.kind === 'plates' && chef.held?.kind === 'crate') return 'Place · Stock the plates';
    return `${chef.held ? 'Place' : 'Pick up'} · ${LABELS[station.kind]}`;
  }
}
export const engine = new KitchenEngine();
