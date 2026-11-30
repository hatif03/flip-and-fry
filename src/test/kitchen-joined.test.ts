import { pad } from './scores';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action } from '@/management/actions';
import { RestaurantEngine } from '@/management/engine';
import { createDailyHeadline } from '@/management/daily-headline';
import { runService, stateHash } from '@/management/replay';
import { DISHES, MOVE_AT, createRestaurant, moveQuality, prepQuality, idealPrep, type RestaurantState } from '@/management/types';
import { SKILLS, cleanSkills, skill, spent, type Skills } from '@/management/skills';
import { ENDLESS_MISSES, KitchenEngine } from '@/game/engine';
import { RECIPES } from '@/game/config';
import { NO_TOOLS, TWISTS, burnAt, chopSeconds, toolLine } from '@/game/kitchen-twist';
import { mergeArcade, emptyArcade, type ArcadeSave } from '@/game/arcade-save';
import { HANDS_MINUTES, gigFor, handsStars, recordDay } from '@/arcade/gig';
import { saveArcade } from '@/server/core/arcade';
import { loadPark, openService, type Deps, type Player } from '@/server/core/game';
import { claimGig, getWorld, handsOn, setSkills } from '@/server/core/world';
import { loadWorld, saveWorld } from '@/server/core/worldstore';
import { FakeStore } from './fake-store';

/** A lunch where the owner seats, orders, cooks and moves late in the box (ratio .665: perfect only with Fire 2 or more). */
function playLunch(start: RestaurantState, date: string): { owner: Action[]; hash: string; state: RestaurantState } {
  const headline = createDailyHeadline(date), e = new RestaurantEngine(undefined, () => 0), owner: Action[] = [];
  e.autoRoll = false; e.state = structuredClone(start); e.onAction = a => owner.push(a);
  expect(e.open(headline)).toBeNull();
  for (let i = 0; i < 20000 && e.state.phase === 'service'; i++) {
    const s = e.state;
    const party = s.guests.find(g => g.stage === 'queued');
    if (party) { const spot = s.furniture.filter(f => f.kind === 'table').flatMap(table => [0, 1].filter(seat => e.seatFree(table, seat)).map(seat => ({ table, seat })))[0]; if (spot) e.seat(party.id, spot.table.id, spot.seat); }
    const seated = s.guests.find(g => g.stage === 'seated'); if (seated) e.order(seated.id);
    if (!e.myDish()) { const waiting = s.guests.find(g => g.stage === 'waiting'); if (waiting) e.claimTicket(waiting.id); }
    const mine = e.myDish();
    if (mine) { const h = s.hands.find(x => x.guestId === mine.id), ratio = mine.cook / DISHES[mine.dish].seconds; if (h && !h.moved && ratio >= MOVE_AT + .165) e.move(mine.id); if (ratio >= 1) e.plate(mine.id); }
    e.update(.1);
  }
  return { owner, hash: stateHash(e.state), state: e.state };
}

describe('chef skills in the night (K1)', () => {
  it('rank 0 is the game as it was, and each rank widens its own rule', () => {
    expect(skill({}, 'knife')).toBe(.2); expect(skill({}, 'fire')).toBe(.15); expect(skill({}, 'rhythm')).toBe(8); expect(skill({}, 'charm')).toBe(1.1);
    const held = idealPrep('salad') * 1.24;
    expect(prepQuality(held, 'salad')).toBe(2); expect(prepQuality(held, 'salad', skill({ skills: { knife: 2 } }, 'knife'))).toBe(3);
    expect(moveQuality(MOVE_AT + .165)).toBe(2); expect(moveQuality(MOVE_AT + .165, skill({ skills: { fire: 2 } }, 'fire'))).toBe(3);
    for (const id of Object.keys(SKILLS) as (keyof typeof SKILLS)[]) expect(SKILLS[id].values).toHaveLength(4);
    expect(spent({ knife: 2, charm: 1 })).toBe(3); expect(cleanSkills({ knife: 0 })).toBeUndefined(); expect(cleanSkills({ knife: 0, fire: 1 })).toEqual({ fire: 1 });
  });
  it('a lunch with skills differs from one without, and each replays to its own hash on the server', () => {
    const date = '2026-12-09', plain = { ...createRestaurant(), shift: 'lunch' as const }, skilled: RestaurantState = { ...plain, skills: { fire: 3, rhythm: 3, charm: 3 } };
    const a = playLunch(plain, date), b = playLunch(skilled, date);
    expect(a.hash).not.toBe(b.hash);
    for (const [start, run] of [[plain, a], [skilled, b]] as const) { const replay = runService(start, run.owner, createDailyHeadline(date)); if ('error' in replay) throw new Error(replay.error); expect(replay.hash).toBe(run.hash); }
    expect('skills' in a.state).toBe(false); // a restaurant without skills never carries the key
  });
});

const alice: Player = { id: 't2_alice', name: 'alice' };
let store: FakeStore, deps: Deps;
beforeEach(() => { store = new FakeStore(); store.now = Date.UTC(2026, 11, 9, 9); deps = { store, now: () => store.now }; });
const good = <T,>(r: { ok: true; value: T } | { ok: false; status: number; error: string }): T => { if ('error' in r) throw new Error(`${r.status} ${r.error}`); return r.value; };
const rev = async (): Promise<number> => { const p = await loadPark(deps, alice); if ('status' in p) throw new Error(p.error); return p.rev; };
const today = (): string => new Date(store.now).toISOString().slice(0, 10);
const kitchen = (solo: number[], day?: ArcadeSave['day']): ArcadeSave => ({ ...emptyArcade(), progress: { solo, coop: [0, 0, 0] }, ...(day ? { day } : {}) });

describe('setting skills on the server (K1)', () => {
  it('never spends more points than the stored kitchen stars, and zero ranks leave no key', async () => {
    const none = await setSkills(deps, alice, await rev(), { knife: 1 });
    expect('error' in none && none.error).toMatch(/0 skill points/);
    good(await saveArcade(deps, alice, kitchen([300, 0, 0]))); // two stars on Golden Hour, solo
    expect(good(await getWorld(deps, alice)).kitchen?.points).toBe(2);
    expect(good(await setSkills(deps, alice, await rev(), { knife: 2 })).park.skills).toEqual({ knife: 2 });
    expect('error' in await setSkills(deps, alice, await rev(), { knife: 2, fire: 1 })).toBe(true);
    expect('error' in await setSkills(deps, alice, await rev(), { knife: 4 })).toBe(true); // over the rank cap
    expect('error' in await setSkills(deps, alice, await rev(), { sword: 1 })).toBe(true); // not a skill
    const cleared = good(await setSkills(deps, alice, await rev(), { knife: 0 })).park;
    expect('skills' in cleared).toBe(false);
  });
  it('is refused while the doors are open', async () => {
    good(await saveArcade(deps, alice, kitchen([300, 0, 0])));
    good(await openService(deps, alice, await rev(), []));
    expect('error' in await setSkills(deps, alice, await rev(), { charm: 1 })).toBe(true);
  });
});

describe('the catering gig (K2)', () => {
  it('pays cash, XP and produce once a day, only for today’s record on today’s shift', async () => {
    const before = good(await getWorld(deps, alice)), gig = before.kitchen!.gig;
    expect(gig.done).toBe(false); expect(gig.best).toBe(0);
    expect('error' in await claimGig(deps, alice, await rev())).toBe(true); // nothing played yet
    const best = [0, 0, 0]; best[gig.level] = gig.target;
    good(await saveArcade(deps, alice, kitchen([0, 0, 0], { date: '2026-12-08', best }))); // yesterday's record is dropped
    expect('error' in await claimGig(deps, alice, await rev())).toBe(true);
    good(await saveArcade(deps, alice, kitchen([0, 0, 0], { date: today(), best })));
    const cash = (await loadPark(deps, alice) as { state: RestaurantState }).state.cash;
    const paid = good(await claimGig(deps, alice, await rev()));
    expect(paid.park.cash).toBe(cash + gig.cash); expect(paid.park.pantry[gig.gift.crop]).toBe(gig.gift.n);
    expect(paid.kitchen?.gig.done).toBe(true); expect((await loadWorld(store, alice.id)).xp).toBe(before.xp + gig.xp);
    expect('error' in await claimGig(deps, alice, await rev())).toBe(true); // once a day
    store.now += 86400_000; // tomorrow: a new gig, and yesterday's record no longer counts
    expect(good(await getWorld(deps, alice)).kitchen?.gig.done).toBe(false);
    expect('error' in await claimGig(deps, alice, await rev())).toBe(true);
  });
  it('is refused with the doors open', async () => {
    const gig = good(await getWorld(deps, alice)).kitchen!.gig, best = [0, 0, 0]; best[gig.level] = 999;
    good(await saveArcade(deps, alice, kitchen([0, 0, 0], { date: today(), best })));
    good(await openService(deps, alice, await rev(), []));
    expect('error' in await claimGig(deps, alice, await rev())).toBe(true);
  });
  it('the gig is the date’s shift, never one the player has not unlocked, and pays more for harder shifts', () => {
    const dates = Array.from({ length: 9 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    for (const d of dates) expect(gigFor(d, { solo: [0, 0, 0], coop: [0, 0, 0] }, 1).level).toBe(0);
    expect(new Set(dates.map(d => gigFor(d, { solo: [999, 999, 0], coop: [0, 0, 0] }, 1).level)).size).toBe(3);
    expect(dates.map(d => gigFor(d, { solo: [999, 999, 0], coop: [0, 0, 0] }, 1)).every(g => g.cash === [60, 100, 150][g.level])).toBe(true);
  });
  it('the save keeps only today’s record and its best per shift', () => {
    const a = { ...emptyArcade(), day: { date: '2026-12-09', best: [100, 0, 0] } }, b = { ...emptyArcade(), day: { date: '2026-12-09', best: [50, 70, 0] } };
    expect(mergeArcade(a, b, '2026-12-09').day).toEqual({ date: '2026-12-09', best: pad([100, 70, 0]) });
    expect(mergeArcade(a, b, '2026-12-10').day).toBeUndefined();
    expect(recordDay(recordDay(undefined, '2026-12-09', 1, 200), '2026-12-09', 1, 150)).toEqual({ date: '2026-12-09', best: pad([0, 200, 0]) });
    expect(recordDay({ date: '2026-12-08', best: pad([300, 0, 0]) }, '2026-12-09', 0, 10).best).toEqual(pad([10, 0, 0]));
  });
});

describe('today’s headline in the kitchen (K3)', () => {
  const storage = new Map<string, string>();
  let game: KitchenEngine;
  beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); game = new KitchenEngine(); });
  const play = (headline: keyof typeof TWISTS | null, practice = false): KitchenEngine => { game.setDay('2026-12-09', headline); game.start(practice); return game; };
  const serve = (recipe: 'salad' | 'burger'): void => { const chef = game.state.chefs[0]; chef.held = { kind: 'plate', parts: [...RECIPES[recipe].parts] }; game.interact(chef, game.state.stations.find(s => s.kind === 'serve')!); };

  it('every headline has a line for the briefing', () => { for (const t of Object.values(TWISTS)) expect(t.line.length).toBeGreaterThan(10); });
  it('quiet: orders wait longer; rush: they come sooner', () => {
    expect(play('quiet').state.orders[0].duration).toBeCloseTo(110 * 1.15); expect(play(null).state.orders[0].duration).toBe(110);
    expect(play('rush').state.nextOrder).toBeCloseTo(28 * .8);
  });
  it('rain: the wet floor slows the walk', () => {
    const walk = (h: keyof typeof TWISTS | null): number => { play(h); const c = game.state.chefs[0], x = c.x; for (let i = 0; i < 10; i++) game.update(.02, [{ x: 0, y: 1, pick: false, work: false, dash: false }]); return Math.abs(c.x - x) + Math.abs(c.z - 1.1); };
    expect(walk('rain')).toBeCloseTo(walk(null) * .85, 2);
  });
  it('supplier: a burger earns 60; payday: tips are half again as big', () => {
    play('supplier'); serve('burger'); expect(game.state.orderPoints).toBe(60);
    play('payday'); serve('salad'); expect(game.state.tips).toBe(30);
    play(null); serve('salad'); expect(game.state.tips).toBe(20);
  });
  it('critic: a missed order costs 40; inspection: dirty plates at the hatch cost 10 each at the end', () => {
    play('critic'); game.state.orders[0].remaining = .01; game.update(.02, []); expect(game.state.penalties).toBe(40);
    play('inspection'); game.state.dirty = 2; game.state.time = .01; game.update(.02, []); expect(game.state.results?.penalties).toBe(20);
  });
  it('practice has no twist, and a solo result is kept for today’s gig', () => {
    expect(play('quiet', true).state.orders[0].duration).toBe(110);
    play(null); game.state.score = 250; game.state.time = .01; game.update(.02, []);
    expect(game.state.day).toEqual({ date: '2026-12-09', best: pad([250, 0, 0]) }); expect(game.state.results?.gained).toBe(1);
  });
});

describe('your produce in the kitchen (K6)', () => {
  it('lettuce and tomatoes in the pantry add 10% to every dish, and practice is unchanged', () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    const game = new KitchenEngine(), serve = (recipe: 'salad' | 'burger'): void => { const chef = game.state.chefs[0]; chef.held = { kind: 'plate', parts: [...RECIPES[recipe].parts] }; game.interact(chef, game.state.stations.find(s => s.kind === 'serve')!); };
    game.garden = ['tomato']; game.start(); serve('salad'); expect(game.state.orderPoints).toBe(50);
    game.garden = ['lettuce', 'tomato']; game.start(); serve('salad'); expect(game.state.orderPoints).toBe(55);
    game.start(true); serve('salad'); expect(game.state.orderPoints).toBe(50);
  });
});

describe('tools from the skills in the kitchen (X5)', () => {
  it('a sharper knife chops sooner, tongs let a patty wait longer, charm and rhythm raise tips; rank 0 is unchanged', () => {
    expect(chopSeconds(1.8, NO_TOOLS)).toBe(1.8); expect(chopSeconds(1.8, { ...NO_TOOLS, knife: 3 })).toBeCloseTo(1.8 * .76);
    expect(burnAt(NO_TOOLS)).toBe(15); expect(burnAt({ ...NO_TOOLS, fire: 2 })).toBe(19);
    expect(toolLine(NO_TOOLS)).toBeNull(); expect(toolLine({ ...NO_TOOLS, knife: 2 })).toMatch(/sharper knife \(2\)/);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    const game = new KitchenEngine(), serve = (): void => { const chef = game.state.chefs[0]; chef.held = { kind: 'plate', parts: [...RECIPES.salad.parts] }; game.interact(chef, game.state.stations.find(s => s.kind === 'serve')!); };
    game.start(); serve(); expect(game.state.tips).toBe(20);
    game.tools = { ...NO_TOOLS, charm: 2 }; game.start(); serve(); expect(game.state.tips).toBe(22);
  });
});

describe('hands-on batch (K5)', () => {
  it('today’s kitchen stars take time off a cooking batch, once a day for each good', async () => {
    const w = await loadWorld(store, alice.id); w.xp = 200; w.crafts = [{ good: 'stock', readyAt: store.now + 2 * 3600_000 }]; await saveWorld(store, alice.id, w, store.now);
    expect('error' in await handsOn(deps, alice, await rev(), 'stock')).toBe(true); // no kitchen star today
    good(await saveArcade(deps, alice, kitchen([0, 0, 0], { date: today(), best: [300, 0, 0] }))); // two stars on Golden Hour
    expect(handsStars({ date: today(), best: [300, 0, 0] }, today())).toBe(2);
    good(await handsOn(deps, alice, await rev(), 'stock'));
    expect((await loadWorld(store, alice.id)).crafts[0].readyAt).toBe(store.now + 2 * 3600_000 - 2 * HANDS_MINUTES * 60_000);
    expect('error' in await handsOn(deps, alice, await rev(), 'stock')).toBe(true); // once a day for that good
    expect('error' in await handsOn(deps, alice, await rev(), 'dough')).toBe(true); // nothing cooking there
  });
});

describe('the daily orders and endless mode (X3)', () => {
  beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined }); });
  const orders = (date: string): string[] => { const g = new KitchenEngine(); g.setDay(date, null); g.start(); for (let i = 0; i < 12; i++) (g as unknown as { addOrder(): void }).addOrder(); return g.state.orders.map(o => o.recipe); };
  it('two kitchens on the same date get the same orders, and another date can differ', () => {
    expect(orders('2026-12-09')).toEqual(orders('2026-12-09'));
    expect(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'].some(d => orders(d).join() !== orders('2026-12-09').join())).toBe(true);
  });
  it('an endless run has no clock, ends after three missed orders, and keeps only a best', () => {
    const g = new KitchenEngine(); g.start(false, true);
    for (let i = 0; i < 200; i++) g.update(.05, []);
    expect(g.state.time).toBe(180); expect(g.state.phase).toBe('playing');
    let guard = 0; while (g.state.phase === 'playing' && guard++ < 100000) { g.state.orders.forEach(o => { o.remaining = .01; }); g.update(.05, []); }
    expect(g.state.missed).toBeGreaterThanOrEqual(ENDLESS_MISSES); expect(g.state.results?.endless).toBe(true); expect(g.state.results?.stars).toBe(0);
    expect(g.state.progress.solo).toEqual(pad([0, 0, 0])); // an endless run is not a shift score
    expect(mergeArcade({ ...emptyArcade(), endless: 900 }, { ...emptyArcade(), endless: 400 }).endless).toBe(900);
  });
});
