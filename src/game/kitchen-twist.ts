import type { HeadlineId } from '../management/daily-headline';

/**
 * Today's headline in the Test Kitchen (plan v5, K3): the same day's theme across both games. Each headline changes one visible thing in
 * a timed shift (never in practice), and the briefing says what. The kitchen is not replayed, so these are plain numbers on its own rules.
 */
export type Twist = { walk: number; arrival: number; patience: number; tip: number; burger: number; miss: number; dirty: number; line: string };
/**
 * Your produce in the kitchen (plan v5, K6): a recipe whose garden parts (lettuce, tomato) are all in the restaurant's pantry scores 10%
 * more. The pantry is read, never used up. The kitchen is not replayed, so this is a small bonus on its own score only.
 */
export const GARDEN_PARTS = ['lettuce', 'tomato'] as const, GARDEN_BONUS = 1.1;
export const gardenBonus = (garden: readonly string[]): number => GARDEN_PARTS.every(p => garden.includes(p)) ? GARDEN_BONUS : 1;
export const NO_TWIST: Twist = { walk: 1, arrival: 1, patience: 1, tip: 1, burger: 1, miss: 20, dirty: 0, line: '' };
export const TWISTS: Record<HeadlineId, Twist> = {
  quiet: { ...NO_TWIST, patience: 1.15, line: 'A quiet street: every order waits 15% longer.' },
  rush: { ...NO_TWIST, arrival: .8, line: 'The street is busy: orders arrive a fifth sooner.' },
  rain: { ...NO_TWIST, walk: .85, line: 'Rain on the roof: the wet floor slows your walk.' },
  supplier: { ...NO_TWIST, burger: .75, line: 'Meat is dear today: a burger earns 60 points, not 80.' },
  critic: { ...NO_TWIST, miss: 40, line: 'A critic is watching: a missed order costs 40 points, not 20.' },
  payday: { ...NO_TWIST, tip: 1.5, line: 'Payday: every tip is half again as big.' },
  inspection: { ...NO_TWIST, dirty: 10, line: 'The inspector comes at the end: each dirty plate left at the hatch costs 10 points.' },
};
