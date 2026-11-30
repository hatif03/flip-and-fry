import { packInput, replayKitchen, type KitchenLog } from '@/game/kitchen-replay';
import { pilotLog } from '@/game/kitchen-pilot';
import type { PlayerInput } from '@/game/types';

/**
 * Scripted kitchen shifts for the golden hashes (V1). They wander, chop, pick, dash and hold Work on a seeded pattern, so walking,
 * turning, collisions, cooking, hazards and orders all run. A change to the kitchen's rules changes these hashes on purpose.
 */
function wander(level: number, mode: 'solo' | 'coop', seed: number): KitchenLog {
  const steps: [number, number, number][] = []; let r = seed >>> 0;
  const rnd = (): number => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  for (let tick = 0; tick < 3600; tick += 6) for (const chef of mode === 'coop' ? [0, 1] : [0]) {
    const i: PlayerInput = { x: Math.round((rnd() * 2 - 1) * 8) / 8, y: Math.round((rnd() * 2 - 1) * 8) / 8, pick: rnd() < .3, work: rnd() < .4, dash: rnd() < .05 };
    steps.push([tick, chef, packInput(i)]);
  }
  return { v: 1, level, mode, date: '2026-12-09', headline: 'rush', steps };
}
export const KITCHEN_FIXTURES: Record<string, KitchenLog> = {
  idle: { v: 1, level: 0, mode: 'solo', date: '2026-12-09', headline: null, steps: [] },
  'golden-hour-wander': wander(0, 'solo', 1),
  'last-call-wander': wander(2, 'solo', 2),
  'banquet-wander': wander(8, 'solo', 3),
  'wok-night-coop': wander(6, 'coop', 4),
  'golden-hour-pilot': pilotLog(0).log,
  'garden-party-pilot': pilotLog(3).log,
};
export const kitchenHashes = (): Record<string, string> => Object.fromEntries(Object.entries(KITCHEN_FIXTURES).map(([name, log]) => { const r = replayKitchen(log); return [name, 'error' in r ? `error:${r.error}` : `${r.score}:${r.served}:${r.missed}:${r.hash}`]; }));
