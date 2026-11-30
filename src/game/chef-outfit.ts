/** Rooftop palette shared by wardrobe swatches and the procedural clothing materials. */
export const OUTFIT_COLORS = [
  { id: 'cream', name: 'Cream', hex: '#FFF2D7', swatch: 'bg-paper text-ink' },
  { id: 'tomato', name: 'Tomato', hex: '#DC533C', swatch: 'bg-tomato text-paper' },
  { id: 'teal', name: 'Teal', hex: '#3B9C98', swatch: 'bg-[#3B9C98] text-ink' },
  { id: 'gold', name: 'Gold', hex: '#F2B743', swatch: 'bg-gold text-ink' },
  { id: 'apricot', name: 'Apricot', hex: '#F0AB70', swatch: 'bg-[#F0AB70] text-ink' },
  { id: 'dusk', name: 'Dusk', hex: '#526579', swatch: 'bg-[#526579] text-paper' },
] as const;
export type OutfitColor = typeof OUTFIT_COLORS[number]['id'];
export type OutfitPart = 'hat' | 'apron';
/**
 * Hat pins (plan v5, X7): chef cosmetics unlocked by the stars across every kitchen shift and both modes. The server strips a pin the
 * stored scores have not earned (mergeArcade), so a pin is always earned. Worn in the kitchen and by your chef on the rooftop.
 */
export const PINS = [
  { id: 'star', name: 'Gold star', stars: 3 },
  { id: 'heart', name: 'Heart', stars: 9 },
  { id: 'leaf', name: 'Leaf', stars: 18 },
  { id: 'crown', name: 'Crown', stars: 30 },
] as const;
export type PinId = typeof PINS[number]['id'];
export const isPin = (value: unknown): value is PinId => PINS.some(p => p.id === value);
export const pinUnlocked = (pin: PinId | undefined, stars: number): boolean => !pin || stars >= (PINS.find(p => p.id === pin)?.stars ?? Infinity);
export interface ChefOutfit { hat: OutfitColor; apron: OutfitColor; pin?: PinId; }
export type ChefOutfits = [ChefOutfit, ChefOutfit];
export const DEFAULT_OUTFIT: Readonly<ChefOutfit> = { hat: 'cream', apron: 'cream' };

/** Accept only palette identifiers, never arbitrary persisted CSS or material values. */
export function isOutfitColor(value: unknown): value is OutfitColor {
  return OUTFIT_COLORS.some(color => color.id === value);
}
export function outfitColor(id: OutfitColor): typeof OUTFIT_COLORS[number] {
  return OUTFIT_COLORS.find(color => color.id === id) ?? OUTFIT_COLORS[0];
}
/** Each player and each garment recovers independently from missing/corrupt storage. */
export function cleanOutfits(value: unknown): ChefOutfits {
  const clean = (entry: unknown): ChefOutfit => {
    const outfit = entry && typeof entry === 'object' ? entry as Partial<ChefOutfit> : {};
    return { hat: isOutfitColor(outfit.hat) ? outfit.hat : 'cream', apron: isOutfitColor(outfit.apron) ? outfit.apron : 'cream', ...(isPin(outfit.pin) ? { pin: outfit.pin } : {}) };
  };
  return [clean(Array.isArray(value) ? value[0] : null), clean(Array.isArray(value) ? value[1] : null)];
}
