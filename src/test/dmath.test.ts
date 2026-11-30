import { describe, expect, it } from 'vitest';
import { datan2, dcos, dhypot, dsin } from '@/game/dmath';

/** V1: the kitchen's own trig matches the platform's to well under anything a chef could notice. */
describe('deterministic trigonometry', () => {
  it('matches Math.sin, cos, atan2 and hypot closely over many turns', () => {
    for (let i = -2000; i <= 2000; i++) { const x = i * .0173; expect(Math.abs(dsin(x) - Math.sin(x))).toBeLessThan(1e-7); expect(Math.abs(dcos(x) - Math.cos(x))).toBeLessThan(1e-7); }
    for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) { const y = i * .37, x = j * .29; expect(Math.abs(datan2(y, x) - Math.atan2(y, x))).toBeLessThan(1e-5); expect(dhypot(x, y)).toBeCloseTo(Math.hypot(x, y), 12); }
    expect(datan2(0, 0)).toBe(0); expect(datan2(1, 0)).toBeCloseTo(Math.PI / 2, 9); expect(datan2(0, -1)).toBeCloseTo(Math.PI, 9);
  });
});
