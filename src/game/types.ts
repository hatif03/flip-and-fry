import type { ChefOutfits } from './chef-outfit';
import type { HeadlineId } from '../management/daily-headline';
import type { KitchenDay } from '../arcade/gig';
import type { HazardCounts } from './hazards';

/** Serializable cooking domain and mutable simulation state. */
export type Mode = 'solo' | 'coop';
export type Recipe = 'salad' | 'burger' | 'soup' | 'flatbread' | 'fries' | 'stirfry';
export type Ingredient = 'lettuce' | 'tomato' | 'patty' | 'bun' | 'dough' | 'potato' | 'noodles';
export type FoodState = 'raw' | 'chopped' | 'cooked' | 'burnt';
export type Item = { kind: Ingredient; state: FoodState } | { kind: 'plate'; parts: string[] } | { kind: 'dirty' } | { kind: 'extinguisher' } | { kind: 'crate' };
export type StationKind = Ingredient | 'board' | 'counter' | 'grill' | 'pot' | 'oven' | 'fryer' | 'wok' | 'sink' | 'plates' | 'serve' | 'dirty' | 'trash' | 'extinguisher';
export interface Station { id: string; kind: StationKind; x: number; z: number; item: Item | null; progress: number; heat: number; fire: number; }
/** Transient successful-action cue, separate from saved progress and HUD snapshots. */
export interface ChefActionEffect { id: number; kind: 'place' | 'wash' | 'chop'; chefId: number; stationId: string; x: number; z: number; startedAt: number; ingredient?: Ingredient; cutIndex?: number; item?: Item; }
export interface Chef { id: number; x: number; z: number; facing: number; held: Item | null; near: string | null; moving: boolean; working: boolean; dash: number; cooldown: number; }
export interface Order { id: number; recipe: Recipe; remaining: number; duration: number; /** A VIP order (X4). */ vip?: boolean; }
/** Simulation-second tuning for scheduled arrivals and each new guest's patience. */
export interface ServicePace { readonly arrivalSeconds: number; readonly patienceSeconds: number; }
/** A shift's theme on top of the day's headline (X2): multipliers, and a missed-order cost that replaces the usual one when higher. */
export interface ShiftTheme { walk?: number; arrival?: number; patience?: number; tip?: number; miss?: number }
export interface Shift { name: string; subtitle: string; description: string; thresholds: [number, number, number]; service: Readonly<Record<Mode, ServicePace>>; /** What it serves (X1, X2); the first two are the opening orders. */ recipes: readonly Recipe[]; /** Which island layout it uses (0 to 2). */ layout: number; theme?: ShiftTheme; }
export interface Results { score: number; orderPoints: number; tips: number; penalties: number; served: number; missed: number; stars: number; /** Stars above this shift's previous best: each is a new chef skill point. */ gained: number; /** An endless run (X3): no stars, only a best. */ endless?: boolean; endlessBest?: number; level: number; mode: Mode; newBest: boolean; unlocked: boolean; /** What the shift's hazards came to (X4). */ hazards?: HazardCounts; /** A recorded Daily Kitchen run (V2). */ daily?: boolean; /** A watched run (V3): nothing was saved. */ watched?: boolean; }
export interface Progress { solo: number[]; coop: number[]; }
export interface GameState { phase: 'menu' | 'briefing' | 'playing' | 'results'; mode: Mode; level: number; practice: boolean; paused: boolean; time: number; elapsed: number; score: number; combo: number; orderPoints: number; tips: number; penalties: number; served: number; missed: number; orders: Order[]; stations: Station[]; chefs: Chef[]; plates: number; dirty: number; returns: number[]; nextOrder: number; nextId: number; message: string; messageKind: 'info' | 'service'; messageTime: number; tutorial: number; results: Results | null; progress: Progress; progressSaveFailed: boolean; outfits: ChefOutfits; outfitSaveFailed: boolean; revision: number; sound: boolean; music: boolean; /** Today (UTC) and its headline, set by the kitchen screen; empty in tests that never set them. */ date: string; headline: HeadlineId | null; day?: KitchenDay; /** Endless mode (X3): no clock; the shift ends after ENDLESS_MISSES orders time out. */ endless: boolean; endlessBest: number; /** Hazards (X4): the spill on the floor, seconds of power flicker left, seconds the crate stays, the next timetable entry and the counters. */ spill: { x: number; z: number; left: number; mop: number } | null; flicker: number; crateLeft: number; hazardNext: number; hazards: HazardCounts; }
export interface PlayerInput { x: number; y: number; pick: boolean; work: boolean; dash: boolean; }
export type SoundEvent = 'pick' | 'chop' | 'wash' | 'serve' | 'miss' | 'fire' | 'dash' | 'spill' | 'flicker' | 'vip' | 'crate' | 'rush' | 'beep';
