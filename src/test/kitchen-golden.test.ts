import { describe, expect, it } from 'vitest';
import { kitchenHashes, KITCHEN_FIXTURES } from './kitchen-replay-fixtures';
import { packInput, replayKitchen, unpackInput, validLog } from '@/game/kitchen-replay';
import { pilotLog } from '@/game/kitchen-pilot';

describe('kitchen golden hashes (Node)', () => {
  // Refresh deliberately with `npx vitest run -u` when the kitchen's rules change on purpose.
  it('match the checked-in golden file that Chromium, Firefox and WebKit are held to', async () => {
    const hashes = kitchenHashes(); expect(Object.values(hashes).some(h => h.startsWith('error:'))).toBe(false);
    await expect(JSON.stringify(hashes, null, 1)).toMatchFileSnapshot('./fixtures/kitchen-golden.json');
  });
  it('a log replays to one result every time, and the wanderers really play', () => {
    const a = replayKitchen(KITCHEN_FIXTURES['golden-hour-wander']), b = replayKitchen(KITCHEN_FIXTURES['golden-hour-wander']);
    expect(a).toEqual(b); if ('error' in a) throw new Error(a.error); expect(a.ticks).toBeGreaterThan(3500);
    const idle = replayKitchen(KITCHEN_FIXTURES.idle); if ('error' in idle) throw new Error(idle.error); expect(idle.served).toBe(0); expect(idle.missed).toBeGreaterThan(0);
  });
  it('a chef who plays by stick and buttons alone serves dishes, and the log replays to exactly the same score', () => {
    for (const level of [0, 3, 8]) { const { log, score } = pilotLog(level), r = replayKitchen(log); if ('error' in r) throw new Error(r.error); expect(r.served, `shift ${level}`).toBeGreaterThan(2); expect(r.score).toBe(score); }
  });
  it('packs a stick and three buttons into one number and back', () => {
    const i = { x: -.5, y: 1, pick: true, work: false, dash: true }; expect(unpackInput(packInput(i))).toEqual(i);
  });
  it('refuses a malformed or impossible log', () => {
    const ok = KITCHEN_FIXTURES.idle;
    for (const bad of [null, { ...ok, v: 2 }, { ...ok, level: 9 }, { ...ok, mode: 'trio' }, { ...ok, steps: [[5, 0, 0], [4, 0, 0]] }, { ...ok, steps: [[0, 1, 0]] }, { ...ok, steps: [[0, 0, 1 << 13]] }, { ...ok, steps: [[0, 0, 1.5]] }]) expect(validLog(bad), JSON.stringify(bad)).toBe(false);
    expect(replayKitchen({ ...ok, level: -1 })).toEqual({ error: 'That shift log is not valid.' });
  });
});
