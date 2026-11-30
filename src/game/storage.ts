import type { Progress } from './types';
import { SHIFTS } from './config';
import { cleanOutfits, type ChefOutfits } from './chef-outfit';
import type { KitchenDay } from '../arcade/gig';
const KEY = 'kitchen-rush-progress-v1';
const OUTFIT_KEY = 'kitchen-rush-outfits-v1';

/** Where the Test Kitchen keeps its scores and outfits. The browser build uses localStorage; on Reddit the client swaps in a driver that talks to the server. */
export interface ArcadeDriver {
  loadProgress(): Progress;
  saveProgress(progress: Progress): boolean;
  loadOutfits(): ChefOutfits;
  saveOutfits(outfits: ChefOutfits): boolean;
  /** Today's solo bests for the catering gig. Only the Reddit driver keeps them; the browser game has no gig. */
  loadDay?(): KitchenDay | undefined;
  saveDay?(day: KitchenDay): boolean;
  /** The best endless run. */
  loadEndless?(): number;
  saveEndless?(score: number): boolean;
}

/** Invalid or unavailable browser storage never prevents playing. */
const ENDLESS_KEY = 'kitchen-rush-endless-v1';
export const localDriver: ArcadeDriver = {
  loadEndless() { try { const n = Number(localStorage.getItem(ENDLESS_KEY) ?? 0); return Number.isSafeInteger(n) && n > 0 ? n : 0; } catch { return 0; } },
  saveEndless(score) { try { localStorage.setItem(ENDLESS_KEY, String(score)); return true; } catch { return false; } },
  loadOutfits() {
    try { return cleanOutfits(JSON.parse(localStorage.getItem(OUTFIT_KEY) ?? 'null')); }
    catch { return cleanOutfits(null); }
  },
  saveOutfits(outfits) {
    try { localStorage.setItem(OUTFIT_KEY, JSON.stringify(outfits)); return true; }
    catch { return false; }
  },
  loadProgress() {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (data && typeof data === 'object') {
        const value = data as Partial<Progress>;
        return { solo: cleanScores(value.solo), coop: cleanScores(value.coop) };
      }
    } catch { /* Storage may be disabled in private browsing. */ }
    return { solo: cleanScores(null), coop: cleanScores(null) };
  },
  saveProgress(progress) {
    try { localStorage.setItem(KEY, JSON.stringify(progress)); return true; } catch { return false; }
  },
};
/** One non-negative whole score per shift, whatever was stored (an older save of three is padded). */
export const cleanScores = (scores: unknown): number[] => SHIFTS.map((_, i) => Array.isArray(scores) && typeof scores[i] === 'number' && Number.isSafeInteger(scores[i]) ? Math.max(0, scores[i]) : 0);

let driver: ArcadeDriver = localDriver;
export const setArcadeDriver = (next: ArcadeDriver): void => { driver = next; };
export const loadOutfits = (): ChefOutfits => driver.loadOutfits();
export const saveOutfits = (outfits: ChefOutfits): boolean => driver.saveOutfits(outfits);
export const loadProgress = (): Progress => driver.loadProgress();
export const saveProgress = (progress: Progress): boolean => driver.saveProgress(progress);
export const loadDay = (): KitchenDay | undefined => driver.loadDay?.();
export const saveDay = (day: KitchenDay): boolean => driver.saveDay?.(day) ?? false;
export const loadEndless = (): number => driver.loadEndless?.() ?? 0;
export const saveEndless = (score: number): boolean => driver.saveEndless?.(score) ?? false;
