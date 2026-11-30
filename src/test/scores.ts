import { SHIFTS } from '@/game/config';

/** A score list written for the first three shifts, padded with zeros to one score per shift (saves hold nine since X2). */
export const pad = (scores: number[]): number[] => [...scores, ...Array<number>(SHIFTS.length - scores.length).fill(0)];
