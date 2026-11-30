/**
 * Hazards and events in a timed shift (plan v5, X4): a spill, a power flicker, a VIP order, a delivery crate and a rush of three
 * tickets. They come on a fixed timetable per shift, never at random, so everyone playing a date's shift meets the same kitchen.
 * None in practice or endless. Each has a sound cue, a line in the message bar and a counter on the results card.
 */
export type HazardKind = 'spill' | 'flicker' | 'vip' | 'crate' | 'rush';
export type HazardCounts = Record<HazardKind, number>;
export const NO_HAZARDS: HazardCounts = { spill: 0, flicker: 0, vip: 0, crate: 0, rush: 0 };
/** Seconds into the 180-second shift, per shift. */
export const HAZARDS: readonly (readonly { at: number; kind: HazardKind }[])[] = [
  [{ at: 45, kind: 'crate' }, { at: 100, kind: 'vip' }],
  [{ at: 35, kind: 'spill' }, { at: 75, kind: 'crate' }, { at: 110, kind: 'vip' }, { at: 145, kind: 'rush' }],
  [{ at: 25, kind: 'rush' }, { at: 55, kind: 'flicker' }, { at: 85, kind: 'spill' }, { at: 115, kind: 'vip' }, { at: 140, kind: 'crate' }],
];
/** The spill lies on the walk to the serving hatch; walking through it is slow until it dries or a chef mops it (hold Work in it). */
export const SPILL_AT = { x: 4.6, z: .3 }, SPILL_RADIUS = .85, SPILL_SLOW = .5, SPILL_SECONDS = 15, MOP_SECONDS = 1.2;
/** The power flickers: the grills stop heating for a few seconds (a patty neither cooks nor burns). */
export const FLICKER_SECONDS = 6;
/** A VIP waits less and pays half again in points. */
export const VIP_PATIENCE = .7, VIP_POINTS = 1.5;
/** The delivery crate lands on an empty front counter (the one nearest the plates); carried to the plate stack it adds two clean plates. Left alone, it goes back. */
export const CRATE_SECONDS = 25, CRATE_PLATES = 2;
export const RUSH_TICKETS = 3;
export const HAZARD_LINES: Record<HazardKind, string> = {
  spill: 'Spill by the hatch! Hold Work in it to mop, or walk around.',
  flicker: 'The power flickered: the grills are cold for a few seconds.',
  vip: 'A VIP order! Less patience, half again the points.',
  crate: 'Delivery! Carry the crate to the clean plates for two more.',
  rush: 'A rush: three tickets at once!',
};
/** What the results card says, for the counters that are above zero. */
export function hazardSummary(c: HazardCounts | undefined): string | null {
  if (!c) return null;
  const parts = [c.spill && `${c.spill} spill mopped`, c.crate && `${c.crate} crate stocked`, c.vip && `${c.vip} VIP served`, c.rush && `${c.rush} rush`, c.flicker && `${c.flicker} power flicker`].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}
