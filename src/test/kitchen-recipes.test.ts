import { beforeEach, describe, expect, it, vi } from 'vitest';
import fixture from './fixtures/kitchen-layouts.json';
import { KitchenEngine } from '@/game/engine';
import { COOKERS, makeStations, RECIPES, SHIFTS, TIER_SIZE, recipeFor, targets } from '@/game/config';
import { arcadeSaveSchema } from '@/game/arcade-save';
import { botShift } from '@/game/kitchen-bot';
import type { Item, PlayerInput, Station, StationKind } from '@/game/types';

/** X1 (new recipes and stations) and X2 (nine shifts, star lines from the scripted bot). */
let g: KitchenEngine;
const none: PlayerInput = { x: 0, y: 0, pick: false, work: false, dash: false };
const storage = new Map<string, string>();
const at = (kind: StationKind, free = true): Station => g.state.stations.find(s => s.kind === kind && (!free || !s.item))!;
const shift = (level: number): void => { g.state.progress.solo = SHIFTS.map(() => 99999); g.select(level, 'solo'); g.start(); };
const tick = (seconds: number, input = none): void => { for (let i = 0; i < Math.round(seconds / .05); i++) g.update(.05, [input, none]); };
/** Stand in front of a station, facing it, and hold Work. */
const workAt = (st: Station, seconds: number): void => { const c = g.state.chefs[0]; Object.assign(c, { x: st.x, z: st.z + 1.25, facing: Math.PI }); if (!g.canMove(c.x, c.z)) Object.assign(c, { z: st.z - 1.25, facing: 0 }); tick(seconds, { ...none, work: true }); };
const take = (st: Station): Item | null => { const c = g.state.chefs[0]; g.interact(c, st); return c.held; };
beforeEach(() => { storage.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) }); g = new KitchenEngine(); });

describe('nine shifts', () => {
  it('keeps the first tier exactly as it was, and builds every layout from its recipes', () => {
    expect([0, 1, 2].map(l => makeStations(l).map(s => [s.id, s.kind, s.x, s.z]))).toEqual(fixture);
    expect(SHIFTS).toHaveLength(9); expect(SHIFTS.length % TIER_SIZE).toBe(0);
    for (const [level, s] of SHIFTS.entries()) {
      const kinds = makeStations(level).map(st => st.kind), parts = s.recipes.flatMap(r => RECIPES[r].parts);
      for (const part of parts) expect(kinds, `${s.name} ${part}`).toContain(part.split(':')[0]);
      for (const [cooker, c] of Object.entries(COOKERS)) if (parts.some(p => p === c.input.replace('raw', 'cooked').replace('chopped', 'cooked'))) expect(kinds, `${s.name} ${cooker}`).toContain(cooker);
    }
  });
  it('orders only what the shift serves, the same on two kitchens on one date', () => {
    const menus = (level: number) => { const e = new KitchenEngine(); e.state.progress.solo = SHIFTS.map(() => 99999); e.select(level, 'solo'); e.setDay('2026-12-09', null); e.start(); for (let i = 0; i < 2400; i++) e.update(.05, []); return e; };
    const a = menus(8), b = menus(8); expect(new Set(a.state.orders.map(o => o.recipe)).size).toBeGreaterThan(0);
    for (const o of a.state.orders) expect(SHIFTS[8].recipes).toContain(o.recipe);
    expect(a.state.orders.map(o => o.recipe)).toEqual(b.state.orders.map(o => o.recipe));
  });
  it('a theme sits on the headline: missed orders cost 40 on Critic\'s Night', () => { shift(5); g.state.orders.forEach(o => { o.remaining = .01; }); tick(.1); expect(g.state.penalties).toBe(80); });
  it('an older save of three scores is read as nine', () => {
    const old = { progress: { solo: [120, 0, 0], coop: [0, 0, 0] }, outfits: [{ hat: 'cream', apron: 'cream' }, { hat: 'cream', apron: 'cream' }] };
    expect(arcadeSaveSchema.parse(old).progress.solo).toEqual([120, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it('every star line is within the scripted bot\'s reach: its best day clears one star, and three stars is at most 1.7 times its best', () => {
    for (const [level, s] of SHIFTS.entries()) {
      const best = Math.max(...['2026-12-09', '2026-12-10', '2026-12-11'].map(d => botShift(level, 'solo', d))), [one, , three] = targets(level, 'solo');
      expect(best, `${s.name}: bot ${best}, one star ${one}`).toBeGreaterThanOrEqual(one); expect(three / best, `${s.name}: three stars ${three}, bot ${best}`).toBeLessThanOrEqual(1.7);
    }
  }, 240_000);
});

describe('new recipes', () => {
  it('soup: a chopped tomato stirred in the pot (hold Work), plated alone', () => {
    shift(3); const chef = g.state.chefs[0];
    take(at('tomato', false)); g.interact(chef, at('board')); const board = g.state.stations.find(s => s.item?.kind === 'tomato')!; workAt(board, 2); take(board);
    const pot = at('pot'); g.interact(chef, pot); tick(5); expect(pot.item).toEqual({ kind: 'tomato', state: 'chopped' }); // no stirring, no soup
    workAt(pot, 3.2); expect(pot.item).toEqual({ kind: 'tomato', state: 'cooked' }); take(pot);
    const counter = at('counter'); g.interact(chef, counter); g.interact(chef, at('plates', false)); expect(chef.held?.kind).toBe('plate');
    g.interact(chef, counter); expect(recipeFor(chef.held)).toBe('soup');
  });
  it('flatbread: the oven bakes dough by itself and burns it if it is left', () => {
    shift(5); const chef = g.state.chefs[0], oven = at('oven'); take(at('dough', false)); g.interact(chef, oven);
    tick(COOKERS.oven.ready + .1); expect(oven.item).toEqual({ kind: 'dough', state: 'cooked' }); tick(COOKERS.oven.burn! - COOKERS.oven.ready); expect(oven.item).toEqual({ kind: 'dough', state: 'burnt' });
  });
  it('fries: the fryer beeps when they are done, and they burn soon after', () => {
    shift(4); const sounds: string[] = []; g.onSound = e => sounds.push(e); const chef = g.state.chefs[0], fryer = at('fryer'); take(at('potato', false)); g.interact(chef, fryer);
    tick(COOKERS.fryer.ready + .1); expect(fryer.item).toEqual({ kind: 'potato', state: 'cooked' }); expect(sounds).toContain('beep');
    tick(COOKERS.fryer.burn! - COOKERS.fryer.ready); expect(fryer.item).toEqual({ kind: 'potato', state: 'burnt' });
  });
  it('wok noodles: cook only while tossed, then plate with chopped lettuce', () => {
    shift(6); const chef = g.state.chefs[0], wok = at('wok'); take(at('noodles', false)); g.interact(chef, wok); tick(6); expect(wok.item).toEqual({ kind: 'noodles', state: 'raw' });
    workAt(wok, 3.2); expect(wok.item).toEqual({ kind: 'noodles', state: 'cooked' });
    const plate: Item = { kind: 'plate', parts: ['noodles:cooked', 'lettuce:chopped'] }; expect(recipeFor(plate)).toBe('stirfry');
  });
  it('a cooker takes only its own ingredient, and a plate only parts of a real recipe', () => {
    shift(8); const chef = g.state.chefs[0]; take(at('bun', false)); g.interact(chef, at('fryer')); expect(g.state.message).toMatch(/Only a raw potato goes in the fryer/); expect(at('fryer').item).toBeNull();
    chef.held = { kind: 'plate', parts: ['dough:cooked'] }; const c = at('counter'); c.item = { kind: 'potato', state: 'cooked' }; g.interact(chef, c); expect(c.item).toEqual({ kind: 'potato', state: 'cooked' });
  });
  it('serving a new recipe pays its points', () => {
    shift(4); const chef = g.state.chefs[0], order = g.state.orders.find(o => o.recipe === 'fries')!; chef.held = { kind: 'plate', parts: ['potato:cooked'] };
    const before = g.state.orderPoints; g.interact(chef, at('serve', false)); expect(g.state.orderPoints - before).toBe(RECIPES.fries.points); expect(g.state.orders.some(o => o.id === order.id)).toBe(false);
  });
});
