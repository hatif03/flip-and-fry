import { UPSTAIRS_X, upstairs } from './types';

/** Which floor the scene shows (P13). Set by the scene each render; figures read it every frame. */
export const sceneFloor = { floor: 0 as 0 | 1 };
export const onShownFloor = (x: number): boolean => upstairs(x) === (sceneFloor.floor === 1);
/** A grid x as drawn: the second floor is drawn on the terrace's own footprint. */
export const shownX = (x: number): number => upstairs(x) ? x - UPSTAIRS_X : x;
