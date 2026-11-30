import { describe, expect, it } from 'vitest';
import { actionFor } from '@/arcade/TouchControls';
import { kitchenFrame, kitchenQuality } from '@/scene/kitchen-view';

/** X8: one contextual action button, a phone camera that zooms in and follows, and a lower quality tier on phones. */
describe('the phone kitchen', () => {
  it('the action button holds for Work jobs and taps for the rest, named for the job', () => {
    expect(actionFor('Hold Work · Chop')).toEqual({ label: 'Chop', hold: true }); expect(actionFor('Hold Work · Mop')).toEqual({ label: 'Mop', hold: true });
    expect(actionFor('Pick up · Lettuce')).toEqual({ label: 'Pick up', hold: false }); expect(actionFor('Place · Serve here')).toEqual({ label: 'Serve', hold: false });
    expect(actionFor('Move near a station')).toEqual({ label: 'Pick', hold: false });
  });
  it('a phone held upright or on its side zooms in and follows the chef during a shift; a desktop sees the whole kitchen', () => {
    const desk = kitchenFrame(1440, 810, 'playing'), upright = kitchenFrame(360, 760, 'playing'), side = kitchenFrame(760, 360, 'playing');
    expect(desk.follow).toBe(false); expect(upright.follow).toBe(true); expect(side.follow).toBe(true);
    expect(upright.zoom).toBeGreaterThan(kitchenFrame(360, 760, 'menu').zoom * 1.5); expect(side.zoom).toBeGreaterThan(Math.min(760 / 20.5, 360 / 16));
    expect(kitchenFrame(360, 760, 'menu').follow).toBe(false);
  });
  it('touch screens and small machines get the low tier, unless asked', () => {
    expect(kitchenQuality('', false, 8, 8).tier).toBe('high'); expect(kitchenQuality('', true, 8, 8)).toEqual({ tier: 'low', dpr: [1, 1.25], shadow: 1024 });
    expect(kitchenQuality('', false, 4, 8).tier).toBe('low'); expect(kitchenQuality('?quality=high', true, 2, 2).tier).toBe('high'); expect(kitchenQuality('?quality=low', false, 8, 8).tier).toBe('low');
  });
});
