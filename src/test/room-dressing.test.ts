import { describe, expect, it } from 'vitest';
import { createRestaurant, type Guest } from '@/management/types';
import { levelStage, readyAt, skylineParts, skylineStage, SKYLINE_MAX } from '@/management/RoomDressing';

describe('room dressing (F2, P26)', () => {
  it('a cooked dish sits on its station’s shelf until a server picks it up', () => {
    const s = createRestaurant(), guest = { id: 1, stage: 'ready', stationId: 1 } as unknown as Guest;
    expect(readyAt({ guests: [guest] }, 1)).toHaveLength(1);
    expect(readyAt({ guests: [{ ...guest, stage: 'delivering' }] }, 1)).toHaveLength(0);
    expect(readyAt({ guests: [guest] }, 2)).toHaveLength(0);
    expect(readyAt(s, 1)).toHaveLength(0);
  });
  it('the building grows a storey a tier and steps back, never narrower than four tiles', () => {
    expect(skylineStage(1)).toBe(0); expect(skylineStage(2)).toBe(1); expect(skylineStage(7)).toBe(SKYLINE_MAX); expect(skylineStage(99)).toBe(SKYLINE_MAX);
    expect([1, 3, 5, 6, 8, 9, 20].map(levelStage)).toEqual([0, 1, 1, 2, 2, 3, 3]);
    expect(skylineParts(10, 0)).toEqual([]);
    const sizes = [1, 2, 3, 4, 5, 6].map(stage => skylineParts(14, stage).length);
    sizes.slice(1).forEach((n, i) => expect(n).toBeGreaterThan(sizes[i]));
    const widest = (stage: number) => Math.max(...skylineParts(14, stage).filter(p => p.scale[1] === 1.45).map(p => p.scale[0]));
    expect(Math.min(...skylineParts(10, 6).filter(p => p.scale[1] === 1.45).map(p => p.scale[0]))).toBeCloseTo(4 * 1.4 + .5);
    expect(widest(6)).toBeCloseTo(14 * 1.4 + .5);
  });
});
