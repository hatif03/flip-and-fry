import { accessPoints, findPath, layoutError, localPoint, placementError, seatPoint } from './layout';
import { pieceTier } from './decor-sets';
import { BANQUET_COURSES, BANQUET_PRICE, BANQUET_TIER } from './banquet';
import { HONEST_BAND, RESEARCH, RESEARCH_GATE, researched, MAX_REGULARS, REGULAR_NAMES, SPECIES, DISH_IDS, PRICE_MAX, PRICE_MIN, stationName, COMPS_PER_NIGHT, COOK_BURN, hostDelay, orderDelay, UPSTAIRS_X, BARTENDER_POUR, DRINK_CHANCE, DRINK_PRICE, TAKEAWAY_GAP, TAKEAWAY_TABLE, TAKEAWAY_TEAM, QUICK_SEAT, QUICK_ORDER, HUSTLE_TIP, HUSTLE_TIP_MAX, isCozy, MOVE_AT, moveQuality, INCIDENT_KINDS, INCIDENT_TTL, DEAL_COST, SWAP_COST, FORECLOSURE_GRACE, FORECLOSURE_PIECES, FORECLOSURE_SALE, BUYBACK, FORECLOSURE_REPUTATION, REPUTATION_FLOOR, type Incident, billsShare, shiftLength, SHIFT_NAMES, type Shift, plateQuality, prepQuality, type Hands, companyValue, cookQuality, freshNight, CATALOG, buyPrice, COMFORT_GAP, COMFORT_GAP_MAX, SPECIALIST_SPEED, stationLevel, DISHES, PRICE_SLOPE, SAVE_KEY, capacity, comfort, createRestaurant, discountLift, dishCost, entrance, freshTotals, guestPatienceSeconds, restaurantSchema, staffWage, width, type Dish, type OutfitId, type Furniture, type Guest, type Point, type RestaurantState, type Role, type Staff } from './types';
import { cue } from '../audio/cues';
import { DISH_INGREDIENTS, GROWN_TIP, PREPPED_SPEED, PREPPED_TIP, goodFor, STATION_SPEED, STATION_TIP, inStock } from './crops';
import { headlineEffects, mixSeed, type DailyHeadline, type HeadlineEffects } from './daily-headline';

import { advanceDailyChallenges, createDailyChallenges, isSpecialGuest, challengeTitles } from './daily-challenges';
import type { CashReceipt } from './cash-feedback';
import type { Action } from './actions';
import type { CoopListing } from './coop';
import type { NeighborhoodView, VisitResult } from './social';
import type { BoardView, LockResponse, ShowcaseView, TodayResponse, TourId, WorldView } from '../shared/api';
import { nightRating } from './rating';
import { skill, type Skills } from './skills';
import { PRIVATE_PATIENCE, PRIVATE_TABLES, PRIVATE_TIP, TIERS, hasRoom, queueMax, tierInfo, tierOf } from './tiers';
import { SIGNATURE_TIP } from './mastery';
import { STORY_VISITS } from './album';
import { TRAITS, cleanRate, cookFactor, staffLevelCap, traitCount, traitsOwed, walkSpeed, type TraitId } from './staff';

export const GOALS = [
  { id: 'first-service', title: 'A warm welcome', text: 'Serve your first 5 guests', target: 5, reward: 180, value: (s: RestaurantState) => s.lifetimeServed },
  { id: 'atmosphere', title: 'Make it yours', text: 'Reach 50 atmosphere', target: 50, reward: 150, value: comfort },
  { id: 'more-tables', title: 'Room for everyone', text: 'Build 5 bistro tables', target: 5, reward: 250, value: (s: RestaurantState) => capacity(s) / 2 },
  { id: 'three-days', title: 'The neighborhood favorite', text: 'Complete 3 service days', target: 3, reward: 300, value: (s: RestaurantState) => s.history.length },
  // The contracts. Each reads only saved state, so the server's replay agrees with the client on whether one can be collected.
  { id: 'pay-the-roof', title: 'Pay the roof', text: 'Clear the recovery loan, or bank $400 in profit', target: 400, reward: 300, value: (s: RestaurantState) => s.streaks.loanCleared ? 400 : Math.max(0, s.history.reduce((sum, r) => sum + r.profit, 0)) },
  { id: 'three-good-nights', title: 'Three good nights', text: 'Earn a rating of 4 or more on 3 services', target: 3, reward: 250, value: (s: RestaurantState) => s.history.filter(r => r.rating >= 4).length },
  { id: 'nailed-down', title: 'Nailed down', text: 'Run 3 services in a row without selling any furniture', target: 3, reward: 200, value: (s: RestaurantState) => s.streaks.nailed },
  { id: 'honest-prices', title: 'Honest prices', text: `Run 3 profitable services with every dish within $${HONEST_BAND} of fair`, target: 3, reward: 200, value: (s: RestaurantState) => s.streaks.honest },
  { id: 'regulars-table', title: 'Regulars’ table', text: 'Keep a regular happy three visits in a row', target: 3, reward: 300, value: (s: RestaurantState) => Math.max(0, ...s.regulars.map(r => r.streak)) },
  { id: 'full-room', title: 'A full room', text: 'Have 8 seats and serve 8 guests in one service', target: 8, reward: 350, value: (s: RestaurantState) => capacity(s) >= 8 ? Math.max(0, ...s.history.map(r => r.served)) : 0 },
];
/** Exact business results computed while the owner was away, not an idle-income estimate. */
export interface AwaySummary { seconds: number; days: number; served: number; cashChange: number; challengeBonus: number; }
/** Set by the Reddit client. Services open and close through the server, which owns the park and replays every service. */
/** ½× is for learning (the guide, the first nights); 2× and 3× are for watching. */
export type Speed = .5 | 1 | 2 | 3;
export interface RemoteSession {
  open(): Promise<string | null>;
  /** What the guide has shown this player, kept on the server. */
  tour?: { seen: ReadonlySet<TourId>; mark(id: TourId): void };
  readonly today: TodayResponse | null;
  /** The server's receipt for the service that just closed, until the player dismisses it. */
  result: LockResponse | null;
  dismissResult(): void;
  /** What the player has done with today's result. Each action is its own explicit button; none is required to play. */
  social?: { posted: boolean; flair: string | null; followed: boolean };
  /** The exact comment that would be posted, so the player confirms the real text. */
  previewComment?(note: string): Promise<{ text: string; reply: boolean } | { error: string }>;
  postResult?(note: string): Promise<string | null>;
  wearFlair?(): Promise<string | null>;
  /** Hosted service: invite a neighbor to help during the night, or help in someone else's. */
  coop?: {
    invite: boolean;
    setInvite(on: boolean): void;
    /** The host's name while this device is helping in their kitchen, else null. */
    helpingAt(): string | null;
    list(): Promise<CoopListing[]>;
    join(hostId: string): Promise<string | null>;
    leave(): Promise<void>;
  };
  /** The neighborhood: look around, leave the door open, visit a kitchen. Each is its own explicit button. */
  /** The street showcase (P23): the block ranked by tier, then season points. */
  showcase?(): Promise<ShowcaseView | { error: string }>;
  neighborhood?: {
    load(): Promise<NeighborhoodView | { error: string }>;
    setDoor(open: boolean): Promise<string | null>;
    visit(doorId: string, dish: string): Promise<VisitResult | { error: string }>;
    /** Create a post of the player's open kitchen, as the player. Its own explicit button. */
    postKitchen(image?: string): Promise<{ url: string } | { error: string }>;
    /** Reminders: opt in or out of a push notification when a streak is at risk. */
    reminder?: { status(): Promise<boolean>; set(on: boolean): Promise<string | null> };
  };
  /** A neighbor's Reddit avatar URL, if Reddit has one. The page falls back to the pixel face when it is null or will not load. */
  avatar?(name: string): Promise<string | null>;
  follow?(): Promise<string | null>;
  /** Today's board: official results on this subreddit, from the server's replays. Optional and read-only. */
  board?(shift?: Shift): Promise<BoardView | { error: string }>;
  /** The rooftop garden, the pantry and the order board, run on the server's clock. Only between services. */
  world?: { /** The last garden view the session loaded, with the offset from this device's clock to the server's, or null before the first. */ peek?(): { view: WorldView; offset: number } | null; load(): Promise<WorldView | { error: string }>; act(path: 'plant' | 'water' | 'harvest' | 'deliver' | 'upgrade' | 'rush' | 'claim' | 'leave' | 'take' | 'craft' | 'collect' | 'layoutsave' | 'layoutuse' | 'crate' | 'gig' | 'skills' | 'tier' | 'ask' | 'give' | 'helped' | 'hands', body: { plot?: number; crop?: string; index?: number; skills?: Skills; id?: string }): Promise<WorldView | { error: string }> };
}
export interface StorageAdapter { getItem(key: string): string | null; setItem(key: string, value: string): void; }
const resetStaff = (staff: Staff): void => { staff.task = 'idle'; staff.guestId = null; staff.stationId = null; staff.timer = 0; staff.route = []; };
const INCIDENT_TEXT: Record<string, string> = { complaint: 'A guest has a complaint. Decide before they lose patience.', allergy: 'A guest mentions an allergy. Swap an ingredient or hope.', supplier: 'A supplier is at the door with a crate of good produce.' };
const seatKey = (g: Pick<Guest, 'tableId' | 'seat'>): string => `${g.tableId}:${g.seat}`;
function walk(agent: Point & { route: Point[]; yaw: number }, dt: number, speed: number): boolean {
  let remaining = dt * speed;
  while (agent.route.length && remaining > 0) {
    // sqrt is exactly rounded in every JS engine; the built-in hypotenuse helper is not, and replay must match across V8 and JavaScriptCore.
    const next = agent.route[0];
    // Up or down the staircase (P13): the step between the floors is taken at once; only routes through a staircase ever cross.
    if (next.x >= UPSTAIRS_X !== agent.x >= UPSTAIRS_X - .5) { agent.x = next.x; agent.z = next.z; agent.route.shift(); continue; }
    const dx = next.x - agent.x, dz = next.z - agent.z, length = Math.sqrt(dx * dx + dz * dz);
    if (length > .001) agent.yaw = Math.atan2(dx, dz);
    if (length <= remaining) { agent.x = next.x; agent.z = next.z; agent.route.shift(); remaining -= length; }
    else { agent.x += dx / length * remaining; agent.z += dz / length * remaining; remaining = 0; }
  }
  return agent.route.length === 0;
}

/** Independent, deterministic owner simulation. Rendering never owns money or service outcomes. */
export class RestaurantEngine {
  state: RestaurantState = createRestaurant();
  get paused(): boolean { return this.state.isPaused; }
  set paused(value: boolean) { this.state.isPaused = value; }
  /** When false, finish() stops at the receipt with the doors closed instead of opening the next day. */
  autoRoll = true;
  /** Called with every planning change the engine accepts, so the Reddit client can queue it for the server. */
  onAction: ((action: Action) => void) | null = null;
  remote: RemoteSession | null = null;
  private detached = false;
  private record(action: Action): void { if (!this.catchingUp) this.onAction?.(action); }
  /** Stop reading and writing localStorage. On Reddit the park lives in Redis; the iframe URL changes on every upload. */
  detach(): void { this.detached = true; }
  /** Replace the whole state with one the server sent (the server checked it; it is checked again here). */
  adopt(state: RestaurantState): void {
    this.state = restaurantSchema.parse(state) as RestaurantState;
    this.accumulator = 0; this.incomeReceipts = []; this.awaySummary = null; this.catchingUp = false; this.loadWarning = ''; this.saveFailed = false; this.notify();
  }
  catchingUp = false;
  catchUpProgress = 0;
  awaySummary: AwaySummary | null = null;
  private backgrounded = false;
  private pauseAfterCatchUp: boolean | null = null;
  private routeCache = new Map<string, Point[]>();
  private routeLayout = '';
  /** How fast the night plays on this screen. Presentation only: it scales the frame clock that feeds the fixed 0.1 s steps, so a night at ½× replays to the same receipt. */
  speed: Speed = 1;
  saveFailed = false;
  loadWarning = '';
  event = 'Your little rooftop is ready for its first chapter.';
  /** Bounded, session-only receipts. Money is credited before an event is recorded. */
  incomeReceipts: CashReceipt[] = [];
  private incomeSequence = 0;
  private revision = 0;
  private accumulator = 0;
  private savedAt = 0;
  private rewardSavePending = false;
  private readonly listeners = new Set<() => void>();
  constructor(private readonly storage?: StorageAdapter, private readonly now: () => number = Date.now) {
    try {
      const raw = storage?.getItem(SAVE_KEY);
      if (raw) {
        const result = restaurantSchema.safeParse(JSON.parse(raw));
        if (!result.success) throw new Error('Invalid save');
        const restored = result.data as RestaurantState;
        if (layoutError(restored.furniture, width(restored))) throw new Error('Invalid layout');
        if (restored.dailyChallenges.some(c => c.day !== restored.day)) throw new Error('Invalid challenge day');
        this.state = restored;
        // Legacy receipts were already charged: migrate without charging or completing that day twice.
        if (this.state.phase === 'report') { this.beginNextDay(); this.state.lastActiveAt = 0; }
        // Legacy service starts challenges next day, never assigns full-day goals near closing.
        if (this.state.phase === 'service' && this.state.elapsed === 0 && !this.state.dailyChallenges.length) this.startChallenges();
        this.event = 'Welcome back. Your restaurant story continues.';
      }
    } catch { this.loadWarning = 'The previous save could not be read. A fresh restaurant is shown; save again only when you are ready to replace it.'; this.saveFailed = true; }
  }
  subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = (): number => this.revision;
  notify = (): void => { this.revision++; this.listeners.forEach(listener => listener()); };
  save = (replaceUnreadable = false): boolean => {
    if (this.detached) return true;
    if (this.loadWarning && !replaceUnreadable) return false;
    if (!this.backgrounded && !this.catchingUp) this.state.lastActiveAt = Math.max(this.state.lastActiveAt, this.now());
    try { this.storage?.setItem(SAVE_KEY, JSON.stringify(this.state)); this.saveFailed = false; this.loadWarning = ''; return true; }
    catch { this.saveFailed = true; return false; }
  };
  private recordIncome(amount: number, source: CashReceipt['source'], guestId: number | null = null, tip = 0): void {
    if (this.catchingUp) return;
    this.incomeReceipts = [...this.incomeReceipts.slice(-11), { id: ++this.incomeSequence, amount, source, guestId, tip, clock: this.state.clock }];
  }
  private changed(message?: string): void { if (message) this.event = message; if (this.catchingUp) return; if (!this.loadWarning) this.save(); this.notify(); }
  /** A hosted service cannot be paused by one side: the other would run on without it. A helper waits for a missing host with holdForHost. */
  holdForHost(value: boolean): void { this.paused = value; this.accumulator = 0; this.notify(); }
  pause(value: boolean): void { if (this.coop && value) return; if (this.catchingUp) { this.pauseAfterCatchUp = value; return; } this.paused = value; this.accumulator = 0; this.changed(); }
  setSpeed(value: Speed): void { if (this.catchingUp || this.coop) return; this.speed = value; this.paused = false; this.changed(); }
  /** Save once when leaving; subsequent pagehide/unmount events must not move the offline checkpoint. */
  suspend(): void { if (!this.backgrounded) this.save(); this.backgrounded = true; this.accumulator = 0; }
  dismissAway(): void { this.awaySummary = null; this.notify(); }
  /** Replay all elapsed wall time at 1× using the same fixed simulation step, yielding between chunks. */
  async resume(): Promise<void> {
    this.backgrounded = false;
    if (this.catchingUp) return;
    const s = this.state, start = s.lastActiveAt;
    let target = this.now();
    if (!start || target <= start || this.paused || s.phase !== 'service') { this.save(); this.notify(); return; }
    let steps = Math.floor((target - start) / 100);
    if (!steps) return;
    const before = { day: s.day, cash: s.cash, served: s.lifetimeServed, clock: s.clock, challengeBonus: s.lifetimeChallengeBonus };
    this.catchingUp = true; this.catchUpProgress = 0; this.incomeReceipts = []; this.notify();
    let done = 0;
    // Save partial checkpoints so closing the page during recovery never duplicates completed business.
    while (this.state === s && !this.paused && s.phase === 'service') {
      // Include time spent replaying/throttled in the background instead of silently discarding it.
      target = Math.max(target, this.now()); steps = Math.floor((target - start) / 100);
      if (done >= steps) break;
      const end = Math.min(steps, done + 1000);
      for (; done < end && s.phase === 'service' && !this.paused; done++) this.step(.1);
      s.lastActiveAt = start + done * 100;
      this.catchUpProgress = done / steps;
      this.save(); this.notify();
      if (done < steps && s.phase === 'service' && !this.paused) await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    if (this.state !== s) return;
    s.lastActiveAt = Math.max(s.lastActiveAt, target);
    this.awaySummary = s.clock - before.clock >= 1 ? { seconds: Math.round(s.clock - before.clock), days: s.day - before.day, served: s.lifetimeServed - before.served, cashChange: s.cash - before.cash, challengeBonus: s.lifetimeChallengeBonus - before.challengeBonus } : null;
    if (this.pauseAfterCatchUp !== null) { this.paused = this.pauseAfterCatchUp; this.pauseAfterCatchUp = null; }
    this.catchUpProgress = 1; this.save(); this.catchingUp = false; this.savedAt = s.clock; this.notify();
  }
  update(dt: number): void {
    if (this.backgrounded || this.catchingUp || this.state.phase !== 'service' || this.paused || !Number.isFinite(dt) || dt <= 0) return;
    this.accumulator += Math.min(dt, .25) * this.speed;
    let changed = false;
    while (this.accumulator >= .1 && this.state.phase === 'service') { this.step(.1); this.accumulator -= .1; changed = true; }
    if (changed) {
      if (this.rewardSavePending || this.state.clock - this.savedAt > 5) { this.savedAt = this.state.clock; this.rewardSavePending = false; if (!this.loadWarning) this.save(); }
      this.notify();
    }
  }
  private fxKey = '';
  private fxValue: HeadlineEffects = headlineEffects(null);
  /** The weights of tonight's headline; memoised because step() reads them many times a second. */
  private get fx(): HeadlineEffects {
    const h = this.state.headline, key = h ? `${h.id}:${h.seed}` : '';
    if (key !== this.fxKey) { this.fxKey = key; this.fxValue = headlineEffects(h); }
    return this.fxValue;
  }
  /** One fixed 0.1 s simulation step. Replay, bots and co-op call this directly instead of update(). */
  tick(): void { if (this.state.phase === 'service') this.step(.1); }
  private random(): number { this.state.seed = (Math.imul(this.state.seed, 1664525) + 1013904223) >>> 0; return this.state.seed / 4294967296; }
  private route(from: Point, to: Point): Point[] | null {
    const layout = `${width(this.state)}:${JSON.stringify(this.state.furniture)}`;
    if (layout !== this.routeLayout) { this.routeLayout = layout; this.routeCache.clear(); }
    const key = `${from.x},${from.z}:${to.x},${to.z}`;
    let path = this.routeCache.get(key);
    if (!path) { const found = findPath(this.state.furniture, width(this.state), from, to); if (!found) return null; path = found; if (this.routeCache.size < 256) this.routeCache.set(key, path); }
    return path.map(point => ({ ...point }));
  }
  private relocateStaff(): void {
    this.state.staff.forEach((staff, i) => {
      resetStaff(staff);
      const candidate = { x: entrance.x + (i % 3) - 1, z: entrance.z - Math.floor(i / 3) };
      const safe = this.route(entrance, candidate) !== null ? candidate : entrance;
      staff.x = safe.x; staff.z = safe.z;
    });
  }
  place(item: Furniture): string | null {
    if (this.state.phase !== 'planning') return 'Rearrange the restaurant between service days.';
    const existing = this.state.furniture.find(f => f.id === item.id);
    if (existing && existing.kind !== item.kind) return 'Move the selected furniture without changing its type.';
    const gate = RESEARCH_GATE[item.kind];
    if (!existing && gate && !researched(this.state, gate)) { const study = RESEARCH.find(r => r.id === gate)!; return `Research the ${study.title.toLowerCase()} first: ${study.at} points, you have ${this.state.research.points}.`; }
    if (!existing && item.kind === 'stairs' && this.state.furniture.some(f => f.kind === 'stairs')) return 'One staircase is enough.';
    if (!existing && pieceTier(item.kind) > tierOf(this.state)) return `The ${CATALOG[item.kind].name.toLowerCase()} opens at tier ${pieceTier(item.kind)}, ${TIERS[pieceTier(item.kind) - 1].name}.`;
    const stored = !existing && this.state.storage.includes(item.kind), price = buyPrice(this.state, item.kind);
    if (!existing && this.state.cash < price) return 'Not enough cash. Serve a day or sell something you no longer need.';
    const error = placementError(this.state, item); if (error) return error;
    if (existing) Object.assign(existing, item);
    else { this.state.cash -= price; if (stored) this.state.storage.splice(this.state.storage.indexOf(item.kind), 1); this.state.furniture.push({ ...item, id: this.state.nextId++ }); }
    this.relocateStaff(); this.record({ tick: 0, kind: 'place', item: { id: item.id, kind: item.kind, x: item.x, z: item.z, rotation: item.rotation } }); this.changed(`${CATALOG[item.kind].name} ${existing ? 'moved' : 'built'}. A little more you.`); return null;
  }
  sell(id: number): string | null {
    const stair = this.state.furniture.find(f => f.id === id && f.kind === 'stairs'); if (stair && this.state.furniture.some(f => f.x >= UPSTAIRS_X)) return 'Clear the second floor before you take the stairs away.';
    if (this.state.phase !== 'planning') return 'Wait until closing to sell furniture.';
    const item = this.state.furniture.find(f => f.id === id); if (!item) return 'Select a piece of furniture first.';
    if (this.state.furniture.length === 1) return 'Keep at least one piece of furniture.';
    this.state.furniture = this.state.furniture.filter(f => f.id !== id); this.state.streaks.nailed = 0;
    if (this.state.privateTables?.includes(id)) { const left = this.state.privateTables.filter(t => t !== id); if (left.length) this.state.privateTables = left; else delete this.state.privateTables; } this.state.cash += Math.floor(CATALOG[item.kind].price * .7);
    this.recordIncome(Math.floor(CATALOG[item.kind].price * .7), 'sale');
    this.relocateStaff(); this.record({ tick: 0, kind: 'sell', id }); this.changed('Sold for 70% of the original price.'); return null;
  }
  hire(role: Role): string | null {
    if (this.state.phase !== 'planning') return 'Hire before opening for the day.';
    if (this.state.staff.length >= tierInfo(this.state).staff) return `A ${tierInfo(this.state).name.toLowerCase()} has room for ${tierInfo(this.state).staff} people. A bigger restaurant takes more.`;
    if (this.state.cash < 150) return 'Recruitment costs $150.';
    if (role === 'bartender' && !this.state.furniture.some(f => f.kind === 'bar')) return 'Build a drinks bar first: a bartender works there.';
    const names = role === 'bartender' ? ['Rye', 'Lime', 'Tonic', 'Mint', 'Juniper', 'Bitters'] : role === 'chef' ? ['Basil', 'Miso', 'Clover', 'Pepper', 'Sage', 'Olive', 'Thyme', 'Ginger', 'Saffron', 'Nori'] : ['Pip', 'Hazel', 'Maple', 'Coco', 'Fern', 'Juniper', 'Wren', 'Poppy', 'Bramble', 'Kit'];
    const name = names.find(n => !this.state.staff.some(s => s.name === n)) ?? names[0];
    this.state.cash -= 150; this.state.staff.push({ id: this.state.nextId++, name, role, level: 1, ...entrance, yaw: 0, route: [], task: 'idle', guestId: null, stationId: null, timer: 0 });
    this.record({ tick: 0, kind: 'hire', role }); this.changed(`${name} joined your team. Welcome aboard!`); return null;
  }
  train(id: number): string | null {
    const staff = this.state.staff.find(s => s.id === id);
    if (this.state.phase !== 'planning' || !staff) return 'Train staff between service days.';
    if (staff.level >= staffLevelCap(this.state)) return staff.level >= 10 ? 'Already fully trained.' : 'A bigger restaurant can train them further.';
    const cost = 180 * staff.level; if (this.state.cash < cost) return `Training costs $${cost}.`;
    this.state.cash -= cost; staff.level++; this.record({ tick: 0, kind: 'train', id }); this.changed(`${staff.name} is now level ${staff.level}. Faster service, happier guests.`); return null;
  }
  /** Pick a trait for a teammate who has reached level 4, 7 or 10 (staff.ts). */
  chooseTrait(id: number, trait: TraitId): string | null {
    const staff = this.state.staff.find(m => m.id === id);
    if (this.state.phase !== 'planning' || !staff) return 'Choose traits between service days.';
    if (TRAITS[trait].role !== staff.role) return `${TRAITS[trait].name} is for a ${TRAITS[trait].role}.`;
    if (traitsOwed(this.state, staff) <= 0) return `${staff.name} picks a trait at levels 4, 7 and 10.`;
    this.state.traits = { ...this.state.traits, [String(id)]: [...(this.state.traits?.[String(id)] ?? []), trait] };
    this.record({ tick: 0, kind: 'trait', id, trait }); this.changed(`${staff.name}: ${TRAITS[trait].name}.`); return null;
  }
  /** Mark a table as one of the private room's VIP tables (Fine dining and up), or unmark it. */
  setPrivate(id: number, on: boolean): string | null {
    const s = this.state, table = s.furniture.find(f => f.id === id && f.kind === 'table');
    if (s.phase !== 'planning' || !table) return 'Choose VIP tables between service days.';
    if (!hasRoom(s, 'private')) return 'The private room comes with Fine dining.';
    const now = s.privateTables ?? [];
    if (on && !now.includes(id) && now.length >= PRIVATE_TABLES) return `The private room holds ${PRIVATE_TABLES} tables.`;
    const next = on ? [...new Set([...now, id])] : now.filter(t => t !== id);
    if (next.length) s.privateTables = next; else delete s.privateTables;
    this.record({ tick: 0, kind: 'private', id, on }); this.changed(on ? 'A VIP table: important guests seated here tip and wait more.' : 'An ordinary table again.'); return null;
  }
  /** A VIP seated at one of the private room's tables. */
  private inPrivate(guest: Guest): boolean { const s = this.state; return guest.special && Boolean(s.privateTables?.includes(guest.tableId)) && hasRoom(s, 'private'); }
  dismiss(id: number): string | null {
    const member = this.state.staff.find(s => s.id === id);
    if (!member || this.state.phase !== 'planning') return 'Manage your team before opening.';
    if (member.role !== 'bartender' && this.state.staff.filter(s => s.role === member.role).length <= 1) return 'Keep at least one chef and one server.';
    this.state.staff = this.state.staff.filter(s => s.id !== id); delete this.state.assignments[String(id)];
    if (this.state.traits?.[String(id)]) { delete this.state.traits[String(id)]; if (!Object.keys(this.state.traits).length) delete this.state.traits; }
    if (this.state.staffNights?.[String(id)] !== undefined) { delete this.state.staffNights[String(id)]; if (!Object.keys(this.state.staffNights).length) delete this.state.staffNights; } this.record({ tick: 0, kind: 'dismiss', id }); this.changed(`${member.name} has left the team.`); return null;
  }
  setDish(dish: Dish, enabled: boolean, price: number): string | null {
    if (this.state.phase !== 'planning') return 'Set tomorrow’s menu after closing.';
    if (!enabled && !Object.entries(this.state.menu).some(([key, value]) => key !== dish && value.enabled)) return 'Keep at least one dish on the menu.';
    this.state.menu[dish] = { enabled, price: Math.max(PRICE_MIN, Math.min(PRICE_MAX, Math.round(price))) }; this.record({ tick: 0, kind: 'dish', dish, enabled, price: this.state.menu[dish].price }); this.changed(); return null;
  }
  expand(): string | null {
    if (this.state.phase !== 'planning') return 'Build the extension before opening.';
    if (this.state.expanded) return 'Your terrace is already expanded.';
    if (this.state.history.length < 3) return 'Complete 3 service days to unlock the east terrace.';
    if (this.state.cash < 900) return 'The east terrace costs $900.';
    this.state.cash -= 900; this.state.expanded = true; this.record({ tick: 0, kind: 'expand' }); this.changed('The east terrace is yours. Forty new tiles, endless possibilities.'); return null;
  }
  claim(id: string): string | null {
    const goal = GOALS.find(g => g.id === id);
    if (!goal || this.state.claimed.includes(id) || goal.value(this.state) < goal.target) return 'Complete this milestone first.';
    this.state.claimed.push(id); this.state.cash += goal.reward; this.recordIncome(goal.reward, 'milestone'); this.record({ tick: 0, kind: 'claim', id }); this.changed(`Milestone complete: ${goal.title}. +$${goal.reward}`); return null;
  }
  loan(): string | null {
    if (this.state.phase !== 'planning' || this.state.cash >= 200 || this.state.debt > 0) return 'A $600 recovery loan is available below $200, with no existing loan.';
    if (this.state.foreclosure && this.state.day - this.state.foreclosure.day < FORECLOSURE_GRACE) return 'The bank will not lend again this week.';
    this.state.cash += 600; this.state.debt = 600; this.recordIncome(600, 'loan'); this.record({ tick: 0, kind: 'loan' }); this.changed('Recovery loan received. $30 is repaid after each day, with no interest.'); return null;
  }
  rename(name: string): void { this.state.name = name.trim().slice(0, 28) || 'Little Rooftop'; this.record({ tick: 0, kind: 'rename', name: this.state.name }); this.changed(); }
  /** What to spend on research each night, taken at closing like wages. */
  setResearch(budget: 0 | 20 | 40): string | null {
    if (this.state.phase !== 'planning') return 'Set the research budget between services.';
    this.state.research.budget = budget; this.record({ tick: 0, kind: 'research', budget }); this.changed(); return null;
  }
  setOutfit(part: 'hat' | 'apron', color: OutfitId): string | null {
    if (this.state.phase !== 'planning') return 'Change the staff cloth between services.';
    if (!researched(this.state, 'cloth')) return 'Research the staff cloth first.';
    this.state.outfit[part] = color; this.record({ tick: 0, kind: 'outfit', part, color }); this.changed(); return null;
  }
  /** Give a chef a station to specialise in (or none): it takes that station's tickets first and cooks them 20% faster. */
  assign(id: number, station: 'prep' | 'grill' | 'pot' | 'wok' | 'oven' | null): string | null {
    if (this.state.phase !== 'planning') return 'Set stations before opening.';
    const chef = this.state.staff.find(m => m.id === id && m.role === 'chef'); if (!chef) return 'Only a chef can specialise.';
    if (station && !this.state.furniture.some(f => f.kind === station)) return 'Build that station first.';
    if (station) this.state.assignments[String(id)] = station; else delete this.state.assignments[String(id)];
    this.record({ tick: 0, kind: 'assign', id, station }); this.changed(station ? `${chef.name} will work the ${stationName(station)}.` : `${chef.name} will work wherever needed.`); return null;
  }
  /** Choose tonight's shift. A lunch is short and has no daily challenges; a dinner is the full service. */
  setShift(shift: Shift): string | null {
    if (this.state.phase !== 'planning') return 'Choose the shift before opening.';
    if (this.state.shift === shift) return null;
    if (shift === 'banquet' && tierOf(this.state) < BANQUET_TIER) return 'The chef\u2019s table opens at tier 7, Legend.';
    this.state.shift = shift; this.record({ tick: 0, kind: 'shift', shift }); this.changed(`${SHIFT_NAMES[shift]} it is.`); return null;
  }
  /** The length of tonight's service in simulated seconds. */
  get len(): number { return shiftLength(this.state); }
  setMusic(value: boolean): void { this.state.music = value; this.record({ tick: 0, kind: 'music', on: value }); this.changed(); }
  welcome(): void { this.state.welcomed = true; this.changed(); }
  reset(): void { if (this.remote) { this.event = 'Your restaurant is saved on Reddit and cannot be reset here.'; this.notify(); return; } this.rewardSavePending = false; this.pauseAfterCatchUp = null; this.catchingUp = false; this.backgrounded = false; this.awaySummary = null; this.speed = 1; this.incomeReceipts = []; this.state = createRestaurant(); this.paused = false; this.accumulator = 0; this.savedAt = 0; this.loadWarning = ''; this.changed('A fresh beginning. Make this rooftop your own.'); }
  readiness(): string[] {
    const errors: string[] = [];
    if (!capacity(this.state)) errors.push('Build at least one bistro table.');
    for (const dish of DISH_IDS) if (this.state.menu[dish].enabled && !this.state.furniture.some(f => f.kind === DISHES[dish].station)) errors.push(`Add a ${stationName(DISHES[dish].station)} for ${DISHES[dish].name.toLowerCase()}, or remove it from the menu.`);
    if (this.state.cash < this.operatingCost() + 30) errors.push(`Keep $${this.operatingCost() + 30} for wages, rent and starting ingredients.`);
    const layout = layoutError(this.state.furniture, width(this.state)); if (layout) errors.push(layout);
    return errors;
  }
  operatingCost(): number { return Math.round((this.state.staff.reduce((sum, staff) => sum + staffWage(staff), 0) + (this.state.expanded ? 50 : 30)) * billsShare(this.state)); }
  /** Open the doors. With a headline, its seed is mixed into the engine seed so every kitchen sees a different queue. */
  open(headline?: DailyHeadline): string | null {
    if (this.state.phase !== 'planning') return 'The restaurant is already open.';
    const errors = this.readiness(); if (errors.length) return errors[0];
    if (headline) {
      this.state.seed = mixSeed(this.state.seed ^ headline.seed);
      this.state.headline = { id: headline.id, date: headline.date, seed: headline.seed, walkouts: 0, dirtyAtClose: 0, closed: false };
    } else this.state.headline = null;
    this.state.hands = []; this.cooked = { plated: 0, perfect: 0, tookOver: 0, helped: 0, helpedPerfect: 0, dishes: {}, served: {} }; this.state.hustle = { chain: 0, best: 0, at: -100 }; this.state.incident = null; this.state.incidents = 0; this.state.deal = false;
    Object.assign(this.state, { phase: 'service', renovation: false, elapsed: 0, nextArrival: 1, totals: freshTotals(), guests: [], dirty: [], comps: 0, night: freshNight() });
    this.startChallenges(); this.relocateStaff(); this.paused = false; this.accumulator = 0; this.changed('Doors open. Run the pass: cook the orders yourself.'); return null;
  }
  private startChallenges(): void {
    if (this.state.dailyChallenges.length || this.state.shift === 'lunch' || this.state.shift === 'banquet') return;
    this.state.dailyChallenges = createDailyChallenges(this.state);
  }
  private beginNextDay(): void {
    const renovate = this.state.renovation || !this.autoRoll;
    // A headline belongs to the service it opened. Days that roll on by themselves (autoRoll) run without one.
    if (this.autoRoll) this.state.headline = null;
    this.state.day++; this.state.phase = 'planning'; this.state.guests = []; delete this.state.drinks; this.state.dirty = []; this.state.elapsed = 0; this.state.nextArrival = 1; this.state.totals = freshTotals(); this.relocateStaff();
    this.state.renovation = false; this.incomeReceipts = []; this.state.dailyChallenges = [];
    const errors = this.readiness();
    if (!renovate && !errors.length) { this.state.phase = 'service'; this.startChallenges(); this.event = `Day ${this.state.day}. Doors open again — yesterday’s receipt is in Ledger.`; }
    else this.event = renovate ? 'Closed for renovation. Reopen whenever you are ready.' : `Waiting for the owner: ${errors[0]}`;
  }
  /** Compatibility for older receipts; normal service rolls forward automatically. */
  nextDay(): void { if (this.state.phase === 'report') { this.beginNextDay(); this.changed(); } }
  closeEarly(): void { if (this.remote) { this.event = 'The daily service runs its full length.'; this.notify(); return; } if (this.state.phase === 'service') { this.state.renovation = true; this.state.elapsed = Math.max(this.len, this.state.elapsed); this.changed('Last orders, then renovation. Your team will finish serving before closing.'); } }
  // ---- the pass: what the owner can do while the doors are open ----------------------------------------------------------
  // ---- hosted service: inputs that arrive stamped with the tick they take effect on ----------------------------------------------
  /**
   * Set while this device is part of a hosted service. The pass methods hand their action to it instead of applying it, and it gets
   * the action back, stamped with a tick a little in the future, through `schedule`, the same on every device.
   */
  coop: { submit(action: Action): void } | null = null;
  /** Whose hands this device's pass controls are: 0 for the owner, 1 for a neighbor helping in a hosted service. */
  /** A panel the next screen should open on (set when a result card is closed). The game screen takes it and clears it. */
  /** A panel another screen asks the main screen to open (the result card, a tip): taken once, while planning. */
  nextPanel: 'build' | 'menu' | 'team' | 'goals' | null = null;
  handsBy = 0;
  /** What this device's own hands did tonight. Memory only, not part of the saved state or the replay: it feeds the result card. */
  /** The owner's own plates tonight, and their perfect ones by dish (for the recipe book). Not part of the saved state, so not in the hash. */
  /** helped: the dishes a neighbor plated at this pass in a hosted service (the card thanks them; the recipe book stays the owner's). */
  cooked: { plated: number; perfect: number; tookOver: number; helped: number; helpedPerfect: number; dishes: Partial<Record<Dish, number>>; served: Partial<Record<Dish, number>> } = { plated: 0, perfect: 0, tookOver: 0, helped: 0, helpedPerfect: 0, dishes: {}, served: {} };
  /** Called after every step of the simulation. A hosted service uses it to publish and compare checksums. */
  afterStep: (() => void) | null = null;
  private scheduled: Action[] = [];
  private applying = false;
  /** Queue an action to take effect on its own tick, before that tick's step. Equal ticks keep the order they arrived in. */
  schedule(action: Action): void { let i = this.scheduled.length; while (i > 0 && this.scheduled[i - 1].tick > action.tick) i--; this.scheduled.splice(i, 0, action); }
  /** Forget everything queued (a resync starts from a fresh snapshot). */
  clearScheduled(): void { this.scheduled = []; }
  private applyScheduled(): void {
    while (this.scheduled.length && this.scheduled[0].tick <= this.tickCount()) { const a = this.scheduled.shift()!; this.applying = true; try { this.applyService(a); } finally { this.applying = false; } }
  }
  /** Apply one service action with the same methods a player's tap uses. Returns the refusal, if any. */
  applyService(a: Action): string | null {
    switch (a.kind) {
      case 'claimTicket': return this.claimTicket(a.guestId, a.by ?? 0);
      case 'cook': return this.plate(a.guestId, a.by);
      case 'abandon': return this.abandonCook(a.guestId, a.by);
      case 'priority': return this.rush(a.guestId);
      case 'comp': return this.comp(a.guestId);
      case 'move': return this.move(a.guestId, a.by);
      case 'decide': return this.decide(a.choice);
      case 'seat': return this.seat(a.guestId, a.tableId, a.seat);
      case 'order': return this.order(a.guestId);
      case 'serve': return this.serve(a.guestId);
      case 'clear': return this.clear(a.tableId, a.seat);
      case 'hold': return this.holdPrep(a.guestId, a.by);
      case 'release': return this.releasePrep(a.guestId, a.by);
      default: return 'Not a service action.';
    }
  }
  /** In a hosted service a tap becomes a stamped action instead of an immediate change. */
  private intercept(kind: 'claimTicket' | 'cook' | 'abandon' | 'priority' | 'comp' | 'hold' | 'release' | 'move', guestId: number, by?: number): boolean {
    if (!this.coop || this.applying) return false;
    this.coop.submit({ tick: this.tickCount(), kind, guestId, ...(by ? { by } : {}) } as Action); return true;
  }
  /** The ticket this device's own hands are cooking, if any. */
  myDish(): Guest | undefined { const h = this.state.hands.find(x => x.by === this.handsBy); return h ? this.state.guests.find(g => g.id === h.guestId) : undefined; }
  /** The tick the engine is on: how many 0.1 s steps this service has run. Service actions are stamped with it. */
  tickCount(): number { return Math.round(this.state.elapsed * 10); }
  private stationBusy(id: number): boolean { return this.state.staff.some(w => w.stationId === id && w.role === 'chef' && w.task !== 'idle') || this.state.guests.some(g => g.owner && g.stationId === id); }
  private failCook(guest: Guest, message: string): void {
    guest.owner = false; guest.cook = 0; guest.stage = 'waiting'; guest.stationId = null; this.state.hands = this.state.hands.filter(h => h.guestId !== guest.id); this.event = message; this.changed();
  }
  /** The service action to record: the `by` field only appears for a neighbor's hands, so a solo log is exactly as it always was. */
  private stamp<K extends 'claimTicket' | 'cook' | 'abandon' | 'hold' | 'release' | 'move'>(kind: K, guestId: number, by: number): Action { return { tick: this.tickCount(), kind, guestId, ...(by > 0 ? { by } : {}) } as Action; }
  private handsOf(guestId: number): Hands | undefined { return this.state.hands.find(h => h.guestId === guestId); }
  /**
   * Whether you can still take this dish out of a chef's hands: the chef has not got far yet (walking to the stove, or less than half through
   * the cooking). Nothing changes unless someone taps, so a night played with no hands is exactly what it was.
   */
  canTakeOver(guest: Guest): boolean {
    if (guest.stage !== 'cooking' || guest.owner) return false;
    const chef = this.state.staff.find(w => w.role === 'chef' && w.guestId === guest.id); if (!chef) return false;
    return chef.task === 'toKitchen' || chef.task === 'cooking' && chef.timer > DISHES[guest.dish].seconds * cookFactor(this.state, chef) * (1 - (stationLevel(this.state, chef.stationId) - 1) * STATION_SPEED) * (guest.prepped ? 1 - PREPPED_SPEED : 1) * .5;
  }
  /** Take a ticket and cook it yourself: a waiting one, or one a chef has only just started (the chef is freed for the next ticket). Each pair of hands cooks one dish at a time. */
  claimTicket(guestId: number, by = 0): string | null {
    if (this.intercept('claimTicket', guestId, by)) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const guest = s.guests.find(g => g.id === guestId); if (!guest) return 'That ticket is already being cooked.';
    const takeOver = guest.stage === 'cooking' && this.canTakeOver(guest);
    if (guest.stage !== 'waiting' && !takeOver) return guest.stage === 'cooking' && !guest.owner ? 'Your chef is almost done with that one.' : 'That ticket is already being cooked.';
    if (s.hands.some(h => h.by === by)) return 'Finish the dish you are cooking first.';
    if (takeOver) {
      // The ingredients are already paid and the stove is the chef's: the chef steps away and the dish starts over in your hands.
      s.staff.filter(w => w.guestId === guest.id && w.role === 'chef').forEach(resetStaff);
      guest.owner = true; guest.cook = 0; s.hands.push({ guestId, by, holding: false, prep: 0, quality: 0, moved: 0 }); if (by === this.handsBy) this.cooked.tookOver++;
      this.record(this.stamp('claimTicket', guestId, by)); this.changed(`${by ? 'A neighbor took' : 'You took'} over the ${DISHES[guest.dish].name.toLowerCase()}. Plate it when the bar is green.`); return null;
    }
    const station = s.furniture.find(f => f.kind === DISHES[guest.dish].station && !this.stationBusy(f.id)); if (!station) return 'Every ' + stationName(DISHES[guest.dish].station) + ' is busy.';
    const stock = this.hasStock(guest.dish), cost = stock ? 0 : dishCost(s, guest.dish); if (s.cash < cost) return 'Not enough cash for ingredients.';
    guest.stage = 'cooking'; guest.owner = true; guest.cook = 0; guest.stationId = station.id; s.cash -= cost; s.totals.ingredients += cost; if (stock) this.spendStock(guest); this.spendPrepared(guest); s.hands.push({ guestId, by, holding: false, prep: 0, quality: 0, moved: 0 });
    this.record(this.stamp('claimTicket', guestId, by)); this.changed(`${by ? 'A neighbor is' : 'You are'} cooking ${DISHES[guest.dish].name.toLowerCase()}. Plate it when the bar is green.`); return null;
  }
  private settlePrep(guest: Guest): void {
    const h = this.handsOf(guest.id); if (!h) return;
    h.holding = false; if (h.prep > 0) h.quality = prepQuality(h.prep, guest.dish, skill(this.state, 'knife'));
  }
  /** Whose dish this is, if `by` is given and does not match. */
  private notYours(h: Hands | undefined, by?: number): boolean { return by !== undefined && !!h && h.by !== by; }
  /** Start prepping the dish in your hands: chopping, trimming, seasoning. It counts for as long as you hold. */
  holdPrep(guestId: number, by?: number): string | null {
    if (this.intercept('hold', guestId, by)) return null;
    const guest = this.state.guests.find(g => g.id === guestId && g.owner), h = this.handsOf(guestId);
    if (!guest || !h) return 'There is nothing in your hands to prepare.';
    if (this.notYours(h, by)) return 'That is not your dish.';
    if (h.holding) return 'You are already preparing it.';
    h.holding = true; this.record(this.stamp('hold', guestId, h.by)); this.changed(); return null;
  }
  /** Stop prepping. How good it was depends only on how long you held, against the dish's ideal. */
  releasePrep(guestId: number, by?: number): string | null {
    if (this.intercept('release', guestId, by)) return null;
    const guest = this.state.guests.find(g => g.id === guestId && g.owner), h = this.handsOf(guestId);
    if (!guest || !h || !h.holding) return 'You are not preparing anything.';
    if (this.notYours(h, by)) return 'That is not your dish.';
    this.settlePrep(guest); this.record(this.stamp('release', guestId, h.by));
    this.changed(h.quality === 3 ? 'A clean, even prep.' : h.quality === 2 ? 'A decent prep.' : 'A rough prep. It will cost you at the plate.'); return null;
  }
  /** Plate the dish you are cooking. How well it went depends on how long it cooked and how it was prepped. */
  plate(guestId: number, by?: number): string | null {
    if (this.intercept('cook', guestId, by)) return null;
    const guest = this.state.guests.find(g => g.id === guestId && g.owner); if (!guest) return 'There is nothing to plate.';
    const hands = this.handsOf(guestId); if (this.notYours(hands, by)) return 'That is not your dish.';
    if (hands?.holding) this.settlePrep(guest); // plating lets go of whatever is in your hands
    const quality = plateQuality(cookQuality(guest.cook / DISHES[guest.dish].seconds), Math.max(hands?.quality ?? 0, (hands?.moved ?? 0) >= 2 ? hands!.moved : 0) as 0 | 1 | 2 | 3);
    this.record(this.stamp('cook', guestId, hands?.by ?? 0));
    if (quality === 0) { this.failCook(guest, guest.cook < DISHES[guest.dish].seconds * .6 ? 'Too early: the dish is still raw. The ingredients are lost.' : 'Too late: the dish burnt. The ingredients are lost.'); return null; }
    if (quality === 3) this.hustleGood();
    if ((hands?.by ?? 0) === this.handsBy) { this.cooked.plated++; if (quality === 3) { this.cooked.perfect++; this.cooked.dishes[guest.dish] = (this.cooked.dishes[guest.dish] ?? 0) + 1; } }
    else { this.cooked.helped++; if (quality === 3) this.cooked.helpedPerfect++; }
    guest.owner = false; guest.cook = 0; guest.quality = quality; guest.stage = 'ready'; this.state.hands = this.state.hands.filter(h => h.guestId !== guestId);
    this.changed(quality === 3 ? 'Perfect plate! The guest will tip more.' : quality === 2 ? 'Slightly over, but it goes out.' : 'Plated. A little early, but it goes out.'); return null;
  }
  /** Walk away from the dish. The ingredients are spent and the ticket goes back to the line. */
  abandonCook(guestId: number, by?: number): string | null {
    if (this.intercept('abandon', guestId, by)) return null;
    const guest = this.state.guests.find(g => g.id === guestId && g.owner); if (!guest) return 'There is nothing to put down.';
    const h = this.handsOf(guestId); if (this.notYours(h, by)) return 'That is not your dish.';
    this.record(this.stamp('abandon', guestId, h?.by ?? 0)); this.failCook(guest, 'The dish was put down. The ingredients are lost.'); return null;
  }
  // ---- the floor: the door, the tables and the pass -----------------------------------------------------------------------------
  /** A hosted service lets a neighbor act at the pass; the floor actions go through the same stamped channel. */
  private interceptFloor(action: Action): boolean {
    if (!this.coop || this.applying) return false;
    this.coop.submit(action); return true;
  }
  /** How long the current chain has been kept alive: zero once the chain has lapsed. */
  hustleLive(): number { const h = this.state.hustle; return this.state.elapsed - h.at <= skill(this.state, 'rhythm') ? h.chain : 0; }
  /** One good move at the pass: the chain grows, and a lapsed one starts again at one. */
  private hustleGood(): void { const h = this.state.hustle; h.chain = this.hustleLive() + 1; h.at = this.state.elapsed; if (h.chain > h.best) h.best = h.chain; if (!this.catchingUp) cue('chain', h.chain); }
  seatFree(table: Furniture, seat: number): boolean { const s = this.state; return !s.dirty.includes(`${table.id}:${seat}`) && !s.guests.some(g => g.tableId === table.id && g.seat === seat && g.stage !== 'leaving'); }
  /** The first free seat, in the order the tables were built: where the team seats a party. */
  private firstFreeSeat(guest?: Guest): { table: Furniture; seat: number } | undefined {
    // With a private room the team seats a VIP at a VIP table first, and everyone else elsewhere first. Without one, the order is as it was.
    const all = this.state.furniture.filter(f => f.kind === 'table'), vip = this.state.privateTables;
    const tables = vip?.length && hasRoom(this.state, 'private') ? [...all].sort((a, b) => (Number(vip.includes(b.id)) - Number(vip.includes(a.id))) * (guest?.special ? 1 : -1)) : all;
    for (const table of tables) for (let seat = 0; seat < 2; seat++) if (this.seatFree(table, seat)) return { table, seat };
    return undefined;
  }
  private seatGuest(guest: Guest, table: Furniture, seat: number): string | null {
    const route = this.route(entrance, accessPoints(table)[seat]); if (!route) return 'There is no clear path to that table.';
    route.push(seatPoint(table, seat));
    Object.assign(guest, { tableId: table.id, seat, x: entrance.x, z: entrance.z, route, stage: 'arriving' });
    return null;
  }
  /** After hostDelay seconds (longer on the first nights) at the door the team seats the party at the first free seat. */
  private autoSeat(guest: Guest): void { const free = this.firstFreeSeat(guest); if (free) this.seatGuest(guest, free.table, free.seat); }
  /** Seat the party at the door at a table of your choice. A table with something cosy near it tips ten percent more. */
  seat(guestId: number, tableId: number, seat: number): string | null {
    if (this.interceptFloor({ tick: this.tickCount(), kind: 'seat', guestId, tableId, seat })) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const guest = s.guests.find(g => g.id === guestId); if (!guest || guest.stage !== 'queued') return 'That party has already been seated.';
    const table = s.furniture.find(f => f.id === tableId && f.kind === 'table'); if (!table) return 'Pick a table.';
    if (!this.seatFree(table, seat)) return 'That seat is taken.';
    const quick = guest.waiting <= QUICK_SEAT, error = this.seatGuest(guest, table, seat); if (error) return error;
    guest.cozy = isCozy(s.furniture, table); if (quick) this.hustleGood();
    this.record({ tick: this.tickCount(), kind: 'seat', guestId, tableId, seat }); this.changed(); return null;
  }
  /** Take the order of a guest who has sat down. After orderDelay seconds (longer on the first nights) a server does it. */
  order(guestId: number): string | null {
    if (this.interceptFloor({ tick: this.tickCount(), kind: 'order', guestId })) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const guest = s.guests.find(g => g.id === guestId); if (!guest || guest.stage !== 'seated') return 'There is no order to take.';
    const quick = guest.timer <= QUICK_ORDER; guest.stage = 'waiting'; guest.timer = 0; if (quick) this.hustleGood();
    this.record({ tick: this.tickCount(), kind: 'order', guestId }); this.changed(); return null;
  }
  /** Carry a finished dish to the table yourself, so it does not wait for a server. */
  serve(guestId: number): string | null {
    if (this.interceptFloor({ tick: this.tickCount(), kind: 'serve', guestId })) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const guest = s.guests.find(g => g.id === guestId); if (!guest || (guest.stage !== 'ready' && guest.stage !== 'delivering')) return 'There is no dish to carry.';
    if (guest.tableId === TAKEAWAY_TABLE) return this.box(guestId);
    s.staff.filter(w => w.guestId === guest.id && w.role === 'server').forEach(resetStaff);
    this.deliverGuest(guest); this.hustleGood();
    this.record({ tick: this.tickCount(), kind: 'serve', guestId }); this.changed(); return null;
  }
  /** Box a ready takeaway order at the window (P11): the menu price, no tip, a link in the chain. The team does it after five seconds. */
  box(guestId: number): string | null {
    if (this.interceptFloor({ tick: this.tickCount(), kind: 'box', guestId })) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const guest = s.guests.find(g => g.id === guestId); if (!guest || guest.tableId !== TAKEAWAY_TABLE || guest.stage !== 'ready') return 'There is no takeaway to box.';
    this.boxTakeaway(guest); this.hustleGood();
    this.record({ tick: this.tickCount(), kind: 'box', guestId }); this.changed(); return null;
  }
  private boxTakeaway(guest: Guest): void {
    const s = this.state;
    s.cash += guest.price; s.totals.revenue += guest.price; s.totals.served++; s.lifetimeServed++; guest.paid = true; s.night.waitSeconds += guest.waiting;
    this.cooked.served[guest.dish] = (this.cooked.served[guest.dish] ?? 0) + 1;
    this.recordIncome(guest.price, 'service', guest.id); if (!this.catchingUp) cue('coin');
    this.leave(guest, true);
  }
  /** The next banquet course (P14): when the table is free and courses remain, it sits at the chef's table already ordered. */
  private banquetCourse(): void {
    const s = this.state, done = s.totals.served + s.totals.missed;
    if (done >= BANQUET_COURSES || s.elapsed >= this.len || s.guests.some(g => g.stage !== 'leaving')) return;
    const dishes = DISH_IDS.filter(d => s.menu[d].enabled && s.furniture.some(f => f.kind === DISHES[d].station)); if (!dishes.length) return;
    const table = s.furniture.find(f => f.kind === 'table' && Boolean(s.privateTables?.includes(f.id))) ?? s.furniture.find(f => f.kind === 'table'); if (!table) return;
    const dish = dishes[done % dishes.length], seat = seatPoint(table, 0);
    s.guests.push({ id: s.nextId++, special: true, species: (['bear', 'rabbit', 'mouse', 'crocodile'] as const)[done % 4], dish, price: Math.round(DISHES[dish].fair * BANQUET_PRICE), regular: null, visitor: null, x: seat.x, z: seat.z, yaw: Math.PI - table.rotation * Math.PI / 2, route: [], tableId: table.id, seat: 0, stage: 'waiting', waiting: 0, timer: 0, happy: false, stationId: null, paid: false, owner: false, cook: 0, quality: 0, priority: true, cozy: false, grown: false, prepped: false });
    if (!this.catchingUp) cue('bell');
  }
  /** A passer-by at the window (P11): they order an enabled dish and wait there; no seat, no order step. */
  private takeawayArrives(window: Furniture): void {
    const s = this.state, dishes = DISH_IDS.filter(d => s.menu[d].enabled && s.furniture.some(f => f.kind === DISHES[d].station)); if (!dishes.length) return;
    const dish = dishes[Math.floor(this.random() * dishes.length)], front = localPoint(window, .5, 1.2);
    s.guests.push({ id: s.nextId++, special: false, species: (['mouse', 'rabbit', 'bear', 'crocodile'] as const)[Math.floor(this.random() * 4)], dish, price: s.menu[dish].price, regular: null, visitor: null, x: front.x, z: front.z, yaw: Math.PI - window.rotation * Math.PI / 2, route: [], tableId: TAKEAWAY_TABLE, seat: 0, stage: 'waiting', waiting: 0, timer: 0, happy: false, stationId: null, paid: false, owner: false, cook: 0, quality: 0, priority: false, cozy: false, grown: false, prepped: false });
    if (!this.catchingUp) cue('bell');
  }
  /** Pour a guest's drink at the pass (P10): $6 and a link in the chain. A bartender would pour it in three seconds. */
  pour(guestId: number): string | null {
    if (this.interceptFloor({ tick: this.tickCount(), kind: 'pour', guestId })) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const guest = s.guests.find(g => g.id === guestId); if (!guest || s.drinks?.[String(guestId)] === undefined) return 'Nobody there is waiting for a drink.';
    this.pourDrink(guest); this.hustleGood();
    this.record({ tick: this.tickCount(), kind: 'pour', guestId }); this.changed(); return null;
  }
  private pourDrink(guest: Guest): void {
    const s = this.state; if (!s.drinks) return;
    delete s.drinks[String(guest.id)]; if (!Object.keys(s.drinks).length) delete s.drinks;
    s.cash += DRINK_PRICE; s.totals.revenue += DRINK_PRICE; this.recordIncome(DRINK_PRICE, 'service', guest.id); if (!this.catchingUp) cue('pop');
  }
  /** Wipe a dirty seat straight away. A server would get to it in time. */
  clear(tableId: number, seat: number): string | null {
    if (this.interceptFloor({ tick: this.tickCount(), kind: 'clear', tableId, seat })) return null;
    const s = this.state; if (s.phase !== 'service') return 'The doors are closed.';
    const key = `${tableId}:${seat}`; if (!s.dirty.includes(key)) return 'That seat is already clean.';
    s.dirty = s.dirty.filter(k => k !== key); s.staff.filter(w => w.task === 'clean' && `${w.stationId}:${w.guestId}` === key).forEach(resetStaff);
    this.hustleGood(); this.record({ tick: this.tickCount(), kind: 'clear', tableId, seat }); this.changed(); return null;
  }
  /**
   * The station move while your dish cooks: flip the burger, stir the pot, toss the wok. One tap, best when the dish is about half cooked.
   * A well-timed move forgives a slightly late plate, like a good prep, and keeps the hustle chain going. A poor one costs nothing.
   */
  move(guestId: number, by?: number): string | null {
    if (this.intercept('move', guestId, by)) return null;
    const guest = this.state.guests.find(g => g.id === guestId && g.owner), h = this.handsOf(guestId);
    if (!guest || !h) return 'There is nothing on the stove to turn.';
    if (this.notYours(h, by)) return 'That is not your dish.';
    if (h.moved) return 'You have already made your move on this dish.';
    h.moved = moveQuality(guest.cook / DISHES[guest.dish].seconds, skill(this.state, 'fire')); if (!this.catchingUp) cue('flip'); if (h.moved === 3) this.hustleGood();
    this.record(this.stamp('move', guestId, h.by)); this.changed(h.moved === 3 ? 'A perfectly timed move.' : h.moved === 2 ? 'A decent move.' : 'A little off. It still cooks.'); return null;
  }
  /** Start the next decision of the night when its time comes: a guest in trouble, an allergy, a supplier at the door. */
  private stepIncident(): void {
    const s = this.state; if (s.phase !== 'service') return;
    if (s.incident) { if (s.elapsed - s.incident.at >= INCIDENT_TTL) this.settleIncident(s.incident, 0); return; }
    const times = s.shift === 'lunch' ? [.5] : s.shift === 'banquet' ? [] : [.3, .65], n = s.incidents;
    if (n >= times.length || s.elapsed < times[n] * this.len || s.elapsed >= this.len) return;
    s.incidents++;
    const kind = INCIDENT_KINDS[mixSeed((s.headline?.seed ?? 0) ^ Math.imul(s.day, 7919) ^ Math.imul(n + 1, 0x9e3779b1)) % INCIDENT_KINDS.length];
    const patience = guestPatienceSeconds(s);
    // A complaint needs a guest who has waited a while; an allergy a guest whose dish is not yet on the stove; a supplier needs nobody.
    const target = kind === 'complaint' ? s.guests.find(g => ['waiting', 'cooking', 'ready', 'delivering'].includes(g.stage) && g.price > 0 && g.waiting > patience * .3)
      : kind === 'allergy' ? s.guests.find(g => (g.stage === 'seated' || g.stage === 'waiting') && !g.owner) : undefined;
    if (kind !== 'supplier' && !target) return;
    s.incident = { kind, guestId: target?.id ?? 0, at: s.elapsed }; this.changed(INCIDENT_TEXT[kind]);
  }
  /** Take the choice, or the default after the time is up. Choice 0 is always the one that costs nothing or helps most; 2 is the worst for a complaint. */
  private settleIncident(incident: Incident, choice: number): string | null {
    const s = this.state, guest = s.guests.find(g => g.id === incident.guestId), patience = guestPatienceSeconds(s);
    s.incident = null;
    if (incident.kind === 'supplier') {
      if (choice === 0) return null; // the default: no thanks
      if (s.cash < DEAL_COST) { this.event = 'Not enough cash for the crate.'; return null; }
      s.cash -= DEAL_COST; s.totals.ingredients += DEAL_COST; s.deal = true; this.hustleGood(); this.changed('A crate of good produce: ingredients cost a quarter less tonight.'); return null;
    }
    if (!guest || guest.stage === 'leaving') return null;
    if (incident.kind === 'complaint') {
      if (choice === 1) { guest.price = 0; guest.waiting = 0; this.hustleGood(); this.changed('On the house. The guest stays.'); }
      else if (choice === 2) { guest.waiting = Math.max(0, guest.waiting - patience * .25); this.hustleGood(); this.changed('A warm apology. The guest settles.'); }
      else { guest.waiting += patience * .2; this.changed('The complaint went unanswered. The guest is more impatient.'); }
      return null;
    }
    // allergy: swap the ingredient (a little cost) or leave it to luck, which the guest may not survive well
    if (choice === 1) { s.cash -= SWAP_COST; s.totals.ingredients += SWAP_COST; this.hustleGood(); this.changed('A safe swap. The guest is relieved.'); }
    else if (this.random() < .5) { this.state.night.refused++; this.leave(guest, false); this.event = 'An allergy went unchecked. The guest left unwell.'; this.changed(); }
    else this.changed('The allergy went unchecked, and was lucky not to matter.');
    return null;
  }
  /** Answer the decision on the table. What each number means depends on the decision; see the card. */
  decide(choice: number): string | null {
    if (this.coop && !this.applying) { this.coop.submit({ tick: this.tickCount(), kind: 'decide', choice } as Action); return null; }
    const s = this.state; if (s.phase !== 'service' || !s.incident) return 'There is nothing to decide.';
    const incident = s.incident; this.record({ tick: this.tickCount(), kind: 'decide', choice: choice as 0 | 1 | 2 });
    return this.settleIncident(incident, choice);
  }
  /** Move a waiting ticket to the front of the line: the next free chef takes it first. */
  rush(guestId: number): string | null {
    if (this.intercept('priority', guestId)) return null;
    const guest = this.state.guests.find(g => g.id === guestId); if (this.state.phase !== 'service' || !guest || guest.stage !== 'waiting') return 'Only a ticket that is still waiting can be rushed.';
    if (guest.priority) return 'That ticket is already first in line.';
    guest.priority = true; this.record({ tick: this.tickCount(), kind: 'priority', guestId }); this.changed('Rushed to the front of the line.'); return null;
  }
  /** Comp a table: the meal is free, the guest stays happy and their patience starts over. Two a night. */
  comp(guestId: number): string | null {
    if (this.intercept('comp', guestId)) return null;
    const s = this.state, guest = s.guests.find(g => g.id === guestId);
    if (s.phase !== 'service' || !guest || !['waiting', 'cooking', 'ready', 'delivering'].includes(guest.stage)) return 'Only a guest still waiting for food can be comped.';
    if (guest.price === 0) return 'That table is already on the house.';
    if (s.comps >= COMPS_PER_NIGHT) return 'You can comp two tables a night.';
    guest.price = 0; guest.waiting = 0; s.comps++; this.record({ tick: this.tickCount(), kind: 'comp', guestId }); this.changed('On the house. The guest stays.'); return null;
  }
  private arrive(): void {
    const s = this.state;
    if (s.guests.length >= 20) return;
    // A party waits at the door until someone seats it; the door holds only so many.
    if (s.guests.filter(g => g.stage === 'queued').length >= queueMax(s)) { s.totals.missed++; this.event = 'The door is full: a party turned away. Seat people faster.'; return; }
    const dishes = DISH_IDS.filter(dish => s.menu[dish].enabled);
    const fx = this.fx;
    // A regular's slot is a fixed arrival (the 3rd, 7th, 11th, 15th), so it takes no random draw and a night without regulars is unchanged.
    s.night.arrivals++;
    const regular = s.regulars.find((_, k) => s.night.arrivals === 3 + 4 * k) ?? null;
    if (regular && dishes.length && !s.guests.some(g => g.regular === regular.name)) return this.arriveRegular(regular, dishes);
    // Neighbors from the thread take the 2nd, 6th and 10th arrival. Also no random draw.
    const visitor = s.visitors.find((_, k) => s.night.arrivals === 2 + 4 * k) ?? null;
    if (visitor && dishes.length) return this.arriveVisitor(visitor);
    let dish = dishes[Math.floor(this.random() * dishes.length)]; if (!dish) return;
    // Bright sun nudges toward the grill. The extra roll exists only when that weight is on, so other nights keep their random stream.
    if (fx.burgerBias > 0 && dish !== 'burger' && dishes.includes('burger') && this.random() < fx.burgerBias) dish = 'burger';
    const price = s.menu[dish].price;
    if (this.random() < Math.max(0, (price / DISHES[dish].fair - 1) * PRICE_SLOPE * fx.priceRoll)) { s.totals.missed++; s.night.refused++; this.event = 'A guest thought the menu was too expensive.'; return; }
    const special = fx.specialAlways || isSpecialGuest(s.day, s.nextId);
    this.queueGuest({ special, species: (['mouse', 'rabbit', 'bear', 'crocodile'] as const)[Math.floor(this.random() * 4)], dish, price, regular: null, visitor: null });
  }
  /** A party at the door. It waits there until you seat it, or until the team does. */
  private queueGuest(f: Pick<Guest, 'special' | 'species' | 'dish' | 'price' | 'regular' | 'visitor'>): void {
    const s = this.state, index = s.guests.filter(g => g.stage === 'queued').length;
    if (!this.catchingUp) cue('bell');
    s.guests.push({ id: s.nextId++, ...f, x: entrance.x + (index - 1) * .6, z: entrance.z + .9, yaw: Math.PI, route: [], tableId: -1, seat: 0, stage: 'queued', waiting: 0, timer: 0, happy: false, stationId: null, paid: false, owner: false, cook: 0, quality: 0, priority: false, cozy: false, grown: false, prepped: false });
  }
  /** The regular sits and orders their usual if it is on the menu, and the first dish otherwise (which will not please them). They never turn at the door over price. */
  private arriveRegular(regular: RestaurantState['regulars'][number], dishes: Dish[]): void {
    const s = this.state, dish = dishes.includes(regular.dish) ? regular.dish : dishes[0];
    this.queueGuest({ special: false, species: regular.species, dish, price: s.menu[dish].price, regular: regular.name, visitor: null });
    this.event = `${regular.name} the ${regular.species} is here.`;
  }
  /** A neighbor orders their house dish if it is on the menu. If not, they look and move on: nobody is missed, nothing is lost. */
  private arriveVisitor(visitor: RestaurantState['visitors'][number]): void {
    const s = this.state;
    if (!s.menu[visitor.dish].enabled) { this.event = `${visitor.name} came over from the thread, but nothing here was for them.`; this.settleVisitor(visitor.name, 'passed', 0, 0, 0); return; }
    let hash = 0; for (const ch of visitor.name) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
    this.queueGuest({ special: false, species: SPECIES[hash % SPECIES.length], dish: visitor.dish, price: s.menu[visitor.dish].price, regular: null, visitor: visitor.name });
    this.event = `${visitor.name} came over from the thread.`;
  }
  /** One entry per neighbor, written when their visit is settled. */
  private settleVisitor(name: string, outcome: 'served' | 'left' | 'passed', tip: number, wait: number, quality: number): void {
    const log = this.state.night.visitors; if (log.some(v => v.name === name)) return;
    log.push({ name, outcome, tip, wait: Math.round(wait), quality });
  }
  /** A regular's visit ends happy when they got their usual, did not wait long, and were not overcharged. */
  private regularVisit(guest: Guest, served: boolean): void {
    const r = this.state.regulars.find(item => item.name === guest.regular); if (!r) return;
    r.visits++; r.streak = served && guest.dish === r.dish && guest.waiting <= guestPatienceSeconds(this.state) * .75 && guest.price <= DISHES[guest.dish].fair * 1.15 ? r.streak + 1 : 0;
  }
  /** After the third service, one guest at a time asks to be a regular, up to four, from the fixed list of names. */
  private recruit(): void {
    const s = this.state; if (s.regulars.length >= MAX_REGULARS || s.regulars.length >= Math.floor((s.history.length - 1) / 2)) return;
    const dishes = DISH_IDS.filter(dish => s.menu[dish].enabled), pick = mixSeed(Math.imul(s.day, 7919) ^ Math.imul(s.regulars.length + 1, 104729));
    const free = REGULAR_NAMES.filter(name => !s.regulars.some(r => r.name === name) && !s.album?.some(a => a.name === name)); if (!dishes.length || !free.length) return;
    const name = free[pick % free.length];
    s.regulars.push({ name, species: SPECIES[(pick >>> 8) % SPECIES.length], dish: dishes[(pick >>> 16) % dishes.length], visits: 0, streak: 0 });
    this.event = `${name} liked it here and will be back as a regular.`;
  }
  private leave(guest: Guest, happy: boolean): void {
    const table = this.state.furniture.find(f => f.id === guest.tableId), access = table ? accessPoints(table)[guest.seat] : null;
    guest.owner = false; guest.cook = 0; guest.stage = 'leaving'; guest.happy = happy; guest.timer = Math.max(0, guest.timer); this.state.hands = this.state.hands.filter(h => h.guestId !== guest.id);
    guest.route = access ? [access, ...(this.route(access, entrance) ?? []), { x: entrance.x, z: entrance.z + 1 }] : [{ x: entrance.x, z: entrance.z + 1.5 }];
    if (!happy) {
      this.state.totals.missed++; this.event = 'A guest waited too long. Another chef or server could help.';
      this.state.night.walkouts++; if (guest.regular) this.regularVisit(guest, false); if (guest.visitor) this.settleVisitor(guest.visitor, 'left', 0, guest.waiting, 0);
      if (guest.special && this.state.headline) this.state.headline.walkouts++;
      this.state.staff.filter(s => s.guestId === guest.id).forEach(resetStaff);
    }
  }
  private assignJobs(): void {
    const s = this.state;
    for (const member of s.staff) {
      if (member.task !== 'idle') continue;
      if (member.role === 'chef') {
        if (s.shift === 'banquet') continue; // every course of a banquet is cooked at the pass (P14)
        const mine = s.assignments[String(member.id)];
        for (const guest of s.guests.filter(g => g.stage === 'waiting').sort((a, b) => Number(b.priority) - Number(a.priority) || Number(DISHES[b.dish].station === mine) - Number(DISHES[a.dish].station === mine))) {
          const station = s.furniture.find(f => f.kind === DISHES[guest.dish].station && !s.staff.some(worker => worker.stationId === f.id && worker.role === 'chef' && worker.task !== 'idle') && !s.guests.some(g => g.owner && g.stationId === f.id));
          const stock = this.hasStock(guest.dish), cost = stock ? 0 : dishCost(s, guest.dish);
          if (!station || s.cash < cost) continue;
          const route = this.route(member, accessPoints(station)[0]); if (!route) continue;
          guest.stage = 'cooking'; guest.stationId = station.id; member.guestId = guest.id; member.stationId = station.id; member.task = 'toKitchen'; member.route = route;
          s.cash -= cost; s.totals.ingredients += cost; if (stock) this.spendStock(guest); this.spendPrepared(guest); break;
        }
      } else if (member.role === 'server') {
        const guest = s.guests.find(g => g.stage === 'ready' && g.tableId !== TAKEAWAY_TABLE); // a server never carries a takeaway (P11)
        if (guest) {
          const station = s.furniture.find(f => f.id === guest.stationId);
          const route = station ? this.route(member, accessPoints(station)[0]) : null;
          if (route) { guest.stage = 'delivering'; member.guestId = guest.id; member.stationId = station?.id ?? null; member.task = 'collect'; member.route = route; continue; }
        }
        const dirty = s.dirty.find(key => !s.staff.some(worker => worker.task === 'clean' && `${worker.stationId}:${worker.guestId}` === key));
        if (dirty) {
          const [id, seat] = dirty.split(':').map(Number), table = s.furniture.find(f => f.id === id);
          const route = table ? this.route(member, accessPoints(table)[seat]) : null;
          if (route) { member.task = 'clean'; member.stationId = id; member.guestId = seat; member.route = route; member.timer = 2.5; }
        }
      }
    }
  }
  private step(dt: number): void {
    this.applyScheduled();
    const s = this.state; s.clock += dt; s.elapsed += dt;
    const fx = this.fx;
    if (s.shift === 'banquet') this.banquetCourse();
    else if (s.elapsed < this.len && s.elapsed >= s.nextArrival) { this.arrive(); s.nextArrival = s.elapsed + (Math.max(5.5 + Math.min(0, fx.gapDelta), 9.5 - s.reputation * .6 - Math.min(s.day, 10) * .12 - Math.min(COMFORT_GAP_MAX, Math.max(0, comfort(s) - 20) * COMFORT_GAP) + fx.gapDelta) + this.random() * 2) * (1 - discountLift(s)) * tierInfo(s).gap; }
    this.stepIncident();
    // The inspector counts the dirty seats once, at the moment the doors close.
    if (!s.night.closed && s.elapsed >= this.len) { s.night.closed = true; s.night.dirtyAtClose = s.dirty.length; }
    if (s.headline && !s.headline.closed && s.elapsed >= this.len) { s.headline.closed = true; s.headline.dirtyAtClose = s.dirty.length; }
    if (s.drinks) {
      const bartender = s.staff.some(m => m.role === 'bartender');
      for (const [id, waited] of Object.entries(s.drinks)) {
        const guest = s.guests.find(g => g.id === Number(id));
        if (!guest || guest.stage === 'leaving') { delete s.drinks[id]; continue; }
        s.drinks[id] = waited + dt; if (bartender && waited + dt >= BARTENDER_POUR) this.pourDrink(guest);
      }
      if (s.drinks && !Object.keys(s.drinks).length) delete s.drinks;
    }
    const bar = s.furniture.find(f => f.kind === 'bar'), behind = bar ? localPoint(bar, 0, 1) : null; // the bartender stands at the bar's front
    // P11: a passer-by at the takeaway window every TAKEAWAY_GAP seconds of service, and the team boxes a ready order after TAKEAWAY_TEAM.
    const window = s.furniture.find(f => f.kind === 'window');
    if (window && s.shift !== 'banquet' && s.elapsed < this.len && Math.floor((s.elapsed - dt) / TAKEAWAY_GAP) < Math.floor(s.elapsed / TAKEAWAY_GAP)) this.takeawayArrives(window);
    if (window) for (const g of [...s.guests]) if (g.tableId === TAKEAWAY_TABLE && g.stage === 'ready') { g.timer += dt; if (g.timer >= TAKEAWAY_TEAM) this.boxTakeaway(g); }
    if (behind && bar) for (const m of s.staff) if (m.role === 'bartender') { m.x = behind.x; m.z = behind.z; m.yaw = Math.PI - bar.rotation * Math.PI / 2; }
    for (const guest of s.guests) {
      if (guest.stage === 'arriving' && walk(guest, dt, 1.7 * fx.walk)) {
        guest.stage = 'seated'; guest.timer = 0; const table = s.furniture.find(f => f.id === guest.tableId); guest.yaw = Math.PI - (table?.rotation ?? 0) * Math.PI / 2;
        // P10: with a drinks bar, some guests ask for a drink as they sit. The roll happens only when there is a bar, so old nights are unchanged.
        if (s.furniture.some(f => f.kind === 'bar') && this.random() < DRINK_CHANCE) (s.drinks ??= {})[String(guest.id)] = 0;
      } else if (guest.stage === 'queued') {
        guest.waiting += dt; if (guest.waiting >= hostDelay(s)) this.autoSeat(guest);
        if (guest.stage === 'queued' && guest.waiting > guestPatienceSeconds(s) * (hasRoom(s, 'lounge') ? 2 : 1)) this.leave(guest, false);
      } else if (guest.stage === 'seated') {
        guest.waiting += dt; guest.timer += dt; if (guest.timer >= orderDelay(s)) { guest.stage = 'waiting'; guest.timer = 0; }
        if (guest.waiting > guestPatienceSeconds(s) * (this.inPrivate(guest) ? PRIVATE_PATIENCE : 1)) this.leave(guest, false);
      } else if (guest.stage === 'leaving') walk(guest, dt, 1.8 * fx.walk);
      else if (guest.stage === 'eating') {
        guest.timer -= dt;
        if (guest.timer <= 0) { s.dirty.push(seatKey(guest)); this.leave(guest, true); }
      } else if (['waiting', 'cooking', 'ready', 'delivering'].includes(guest.stage)) {
        guest.waiting += dt;
        if (guest.owner) { const hands = this.handsOf(guest.id); if (hands?.holding) hands.prep += dt; guest.cook += dt; if (guest.cook > DISHES[guest.dish].seconds * COOK_BURN) { this.failCook(guest, 'The dish burnt while you were away from it.'); continue; } }
        if (guest.waiting > guestPatienceSeconds(s) * (this.inPrivate(guest) ? PRIVATE_PATIENCE : 1)) this.leave(guest, false);
      }
    }
    s.guests = s.guests.filter(g => g.stage !== 'leaving' || g.route.length > 0);
    this.assignJobs();
    for (const staff of s.staff) {
      if (staff.task === 'idle') continue;
      if (!walk(staff, dt, walkSpeed(s, staff) * fx.walk)) continue;
      if (staff.task === 'clean') {
        staff.timer -= dt / cleanRate(s, staff);
        if (staff.timer <= 0) { s.dirty = s.dirty.filter(key => key !== `${staff.stationId}:${staff.guestId}`); resetStaff(staff); }
        continue;
      }
      const guest = s.guests.find(g => g.id === staff.guestId);
      if (!guest || guest.stage === 'leaving') { resetStaff(staff); continue; }
      if (staff.task === 'toKitchen') {
        staff.task = 'cooking'; staff.timer = DISHES[guest.dish].seconds * cookFactor(s, staff) * (1 - (stationLevel(s, staff.stationId) - 1) * STATION_SPEED) * (guest.prepped ? 1 - PREPPED_SPEED : 1) * (s.assignments[String(staff.id)] === DISHES[guest.dish].station ? 1 - SPECIALIST_SPEED : 1);
        const station = s.furniture.find(f => f.id === staff.stationId); staff.yaw = Math.PI - (station?.rotation ?? 0) * Math.PI / 2;
      } else if (staff.task === 'cooking') { staff.timer -= dt; if (staff.timer <= 0) { guest.stage = 'ready'; resetStaff(staff); if (!this.catchingUp) cue('ding'); } }
      else if (staff.task === 'collect') {
        const table = s.furniture.find(f => f.id === guest.tableId), route = table ? this.route(staff, accessPoints(table)[guest.seat]) : null;
        if (route) { staff.route = route; staff.task = 'deliver'; }
      } else if (staff.task === 'deliver') {
        this.deliverGuest(guest, staff);
        resetStaff(staff);
      }
    }
    const coursesDone = s.shift === 'banquet' && s.totals.served + s.totals.missed >= BANQUET_COURSES;
    if ((s.elapsed >= this.len || coursesDone) && (s.guests.length === 0 && s.dirty.length === 0 || s.elapsed >= this.len + 90)) this.finish();
    this.afterStep?.();
  }
  /** The dish reaches the table: the guest eats, pays and tips, and the day's challenges move on. A server and the owner's own hands both end here. */
  private deliverGuest(guest: Guest, by?: Staff): void {
    const s = this.state, fx = this.fx;
    guest.stage = 'eating'; guest.timer = 10; guest.happy = true;
    if (guest.paid) return;
    const hustle = 1 + Math.min(this.hustleLive(), HUSTLE_TIP_MAX) * HUSTLE_TIP;
    const tip = Math.max(0, Math.round(guest.price * (.04 + comfort(s) * .001 * fx.tipComfort) * Math.max(.15, 1 - guest.waiting / 60) * (1 + Math.max(0, guest.quality - 1) * .075) * hustle * (guest.cozy ? skill(s, 'charm') : 1) * (s.signatures?.includes(guest.dish) ? SIGNATURE_TIP : 1) * (by ? 1 + .05 * traitCount(s, by, 'charming') : 1) * (this.inPrivate(guest) ? PRIVATE_TIP : 1) * (guest.grown ? GROWN_TIP : 1) * (guest.prepped ? PREPPED_TIP : 1) * (1 + (stationLevel(s, guest.stationId) - 1) * STATION_TIP)));
    if (guest.regular) this.regularVisit(guest, true); if (guest.visitor) this.settleVisitor(guest.visitor, 'served', tip, guest.waiting, guest.quality);
    this.cooked.served[guest.dish] = (this.cooked.served[guest.dish] ?? 0) + 1; // every dish served tonight, for the food festival (not in the hash)
    s.night.waitSeconds += guest.waiting; const earned = guest.price + tip; s.cash += earned; s.totals.revenue += guest.price; s.totals.tips += tip; s.totals.served++; s.lifetimeServed++; guest.paid = true;
    this.recordIncome(earned, 'service', guest.id, tip); if (!this.catchingUp) cue('coin');
    this.event = `${DISHES[guest.dish].name} served. +$${earned}${tip ? ` including $${tip} tip` : ''}`;
    for (const challenge of advanceDailyChallenges(s.dailyChallenges, guest, tip)) {
      s.cash += challenge.reward; s.lifetimeChallengeBonus += challenge.reward;
      this.recordIncome(challenge.reward, 'challenge');
      this.event = `Daily challenge complete: ${challengeTitles[challenge.kind]}. +$${challenge.reward} automatically added.`;
      if (!this.catchingUp) this.rewardSavePending = true;
    }
  }
  /**
   * After a night closes: two loss-making nights in a row, or cash below zero, put the restaurant on final notice. A further loss while
   * the notice stands lets the bank take things (see FORECLOSURE_GRACE). A good night lifts the notice.
   */
  private settleBank(profit: number): void {
    const s = this.state, trouble = s.cash < 0 || s.streaks.losses >= 2, newbie = s.history.length < FORECLOSURE_GRACE;
    if (newbie) { s.notice = 0; return; }
    if (s.notice === 1 && (profit < 0 || s.cash < 0) && (!s.foreclosure || s.day - s.foreclosure.day >= FORECLOSURE_GRACE)) { this.foreclose(); return; }
    if (trouble && s.notice === 0) { s.notice = 1; this.event = 'Final notice from the bank: one more loss-making night and it will take things.'; }
    else if (!trouble) s.notice = 0;
  }
  /** The bank sells up to three of the most valuable removable pieces into storage, lets the extra crew go and clears the debt. */
  private foreclose(): void {
    const s = this.state, needed = new Set<string>();
    for (const dish of DISH_IDS) if (s.menu[dish].enabled) needed.add(DISHES[dish].station);
    const keepOne = (kind: string): boolean => s.furniture.filter(f => f.kind === kind).length <= 1;
    const taken = [...s.furniture].filter(f => !(f.kind === 'table' ? keepOne('table') : needed.has(f.kind) && keepOne(f.kind))).sort((a, b) => CATALOG[b.kind].price - CATALOG[a.kind].price || a.id - b.id).slice(0, FORECLOSURE_PIECES);
    const proceeds = taken.reduce((sum, f) => sum + Math.floor(CATALOG[f.kind].price * FORECLOSURE_SALE), 0);
    s.furniture = s.furniture.filter(f => !taken.includes(f)); s.storage.push(...taken.map(f => f.kind)); s.cash += proceeds;
    const keep = new Set<number>(); for (const role of ['chef', 'server'] as const) { const first = s.staff.find(m => m.role === role); if (first) keep.add(first.id); }
    const released = s.staff.length - keep.size; s.staff = s.staff.filter(m => keep.has(m.id));
    s.debt = 0; s.reputation = Math.max(REPUTATION_FLOOR, Math.round((s.reputation - FORECLOSURE_REPUTATION) * 100) / 100);
    s.notice = 0; s.streaks.losses = 0; s.foreclosure = { day: s.day, kinds: taken.map(f => f.kind), released, proceeds };
    this.event = `The bank took ${taken.length} piece${taken.length === 1 ? '' : 's'} into storage and let ${released} of your crew go. Everything else is yours.`;
  }
  /** Whether the pantry holds everything this dish takes. An empty pantry (every bot, every browser game) never does. */
  private hasStock(dish: Dish): boolean { return inStock(this.state.pantry, dish); }
  /** The dish takes one of each ingredient from the pantry and tips a little more for it. */
  private spendStock(guest: Guest): void {
    for (const crop of DISH_INGREDIENTS[guest.dish]) this.state.pantry[crop] = (this.state.pantry[crop] ?? 0) - 1;
    for (const crop of Object.keys(this.state.pantry)) if (!this.state.pantry[crop]) delete this.state.pantry[crop];
    guest.grown = true;
  }
  /** A prepared good in the pantry that suits this dish is used up: the team cooks it faster and the guest tips a little more. */
  private spendPrepared(guest: Guest): void {
    const good = goodFor(this.state.pantry, guest.dish); if (!good) return;
    this.state.pantry[good] = (this.state.pantry[good] ?? 0) - 1; if (!this.state.pantry[good]) delete this.state.pantry[good]; guest.prepped = true;
  }
  private finish(): void {
    const s = this.state;
    for (const guest of s.guests) if (!guest.paid && guest.stage !== 'leaving') s.totals.missed++;
    const share = billsShare(s), wages = Math.round(s.staff.reduce((sum, staff) => sum + staffWage(staff), 0) * share), rent = Math.round((s.expanded ? 50 : 30) * share), debtPayment = Math.min(Math.round(30 * share), s.debt);
    const research = s.research.budget > 0 && s.cash - (wages + rent + debtPayment) >= s.research.budget ? s.research.budget : 0; s.research.points += research;
    const owed = s.debt; s.cash -= wages + rent + debtPayment + research; s.debt -= debtPayment; if (owed > 0 && s.debt === 0) s.streaks.loanCleared = 1;
    const fx = this.fx, h = s.headline;
    const rating = nightRating(s, fx, h ? h.dirtyAtClose : 0, h ? h.walkouts : 0);
    s.reputation = Math.round((s.reputation * .65 + rating * .35) * 100) / 100;
    const value = companyValue(s); if (value > s.best.value) s.best = { value, day: s.day };
    const profit = s.totals.revenue + s.totals.tips - s.totals.ingredients - wages - rent - debtPayment - research;
    const honest = DISH_IDS.filter(dish => s.menu[dish].enabled).every(dish => Math.abs(s.menu[dish].price - DISHES[dish].fair) <= HONEST_BAND);
    s.streaks.nailed++; s.streaks.honest = honest && profit > 0 ? s.streaks.honest + 1 : 0; s.streaks.losses = profit < 0 ? s.streaks.losses + 1 : 0;
    // The story's end (album.ts): a regular whose fifth visit or later went well hangs on the wall, and their seat frees up. At closing, so the
    // night's arrival slots never shift.
    const told = s.regulars.filter(r => r.visits >= STORY_VISITS && r.streak > 0);
    if (told.length) { s.album = [...(s.album ?? []), ...told.map(r => ({ name: r.name, species: r.species }))]; s.regulars = s.regulars.filter(r => !told.includes(r)); }
    s.history.push({ ...s.totals, headline: h ? h.id : null, challenges: s.dailyChallenges.map(c => ({ ...c })), day: s.day, wages, rent, debtPayment, research, profit, rating, ...(s.shift === 'lunch' ? { lunch: true as const } : {}), ...(s.shift === 'banquet' ? { banquet: true as const } : {}) }); s.history = s.history.slice(-20);
    for (const g of s.guests) if (g.visitor && !g.paid) this.settleVisitor(g.visitor, 'left', 0, g.waiting, 0);
    this.recruit(); s.visitors = []; this.settleBank(profit);
    this.beginNextDay(); this.changed();
  }
}
function browserStorage(): StorageAdapter | undefined { return typeof window === 'undefined' ? undefined : { getItem: key => window.localStorage.getItem(key), setItem: (key, value) => window.localStorage.setItem(key, value) }; }
export const restaurant = new RestaurantEngine(browserStorage());
