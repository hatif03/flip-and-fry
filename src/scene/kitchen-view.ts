import type { GameState } from '@/game/types';

/**
 * How the kitchen camera frames the room (X8). On a desktop the whole kitchen fits. On a phone held upright, or a phone on its side,
 * a timed shift zooms in and the camera follows the chef left and right, so food, hazards and labels are big enough to read.
 */
export const FOLLOW_LIMIT = 3.4;
export function kitchenFrame(width: number, height: number, phase: GameState['phase']): { zoom: number; follow: boolean; centerX: number } {
  const menu = phase === 'menu', wide = width >= 850, base = Math.min(width / (menu && wide ? 26 : 20.5), height / (menu ? 17.5 : 16));
  if (phase === 'playing' && width < 700 && height > width) return { zoom: Math.max(base, width / 11), follow: true, centerX: 0 };
  if (phase === 'playing' && height < 500) return { zoom: Math.max(base, Math.min(width / 17, height / 11)), follow: true, centerX: 0 };
  return { zoom: base, follow: false, centerX: menu && wide ? -4.4 : 0 };
}

/**
 * The kitchen's quality tier (X8): touch screens and small machines draw fewer pixels and a smaller shadow map. `?quality=low|high`
 * overrides it, for testing and for a player whose phone is fast.
 */
export type KitchenQuality = { tier: 'high' | 'low'; dpr: [number, number]; shadow: number };
export function kitchenQuality(search = typeof location === 'undefined' ? '' : location.search, coarse = typeof matchMedia === 'undefined' ? false : matchMedia('(pointer: coarse)').matches, cores = typeof navigator === 'undefined' ? 8 : navigator.hardwareConcurrency ?? 8, memory = typeof navigator === 'undefined' ? 8 : (navigator as { deviceMemory?: number }).deviceMemory ?? 8): KitchenQuality {
  const asked = new URLSearchParams(search).get('quality');
  const low = asked === 'low' || (asked !== 'high' && (coarse || cores <= 4 || memory <= 4));
  return low ? { tier: 'low', dpr: [1, 1.25], shadow: 1024 } : { tier: 'high', dpr: [1, 1.5], shadow: 2048 };
}
