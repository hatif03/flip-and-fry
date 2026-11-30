/**
 * How the scene is presented as pixels. `k` is how many CSS pixels one scene pixel covers (a whole number, so every pixel is the
 * same size); null means "pick from the screen width". The game is polished by default (the author's choice, 30 Nov 2026): `?pixel=1`
 * turns the pixel look on to compare, and `?k=2` forces a size.
 */
export type PixelSettings = { enabled: boolean; k: number | null };
export function pixelSettings(search: string = typeof location === 'undefined' ? '' : location.search): PixelSettings {
  const params = new URLSearchParams(search), k = Math.round(Number(params.get('k')));
  return { enabled: params.get('pixel') === '1', k: Number.isFinite(k) && k >= 1 && k <= 6 ? k : null };
}
/**
 * Pixel size from the width of the canvas in CSS pixels. Always 1: the palette snap and the hard edges give the look, and blocks of
 * 2 or 3 CSS pixels (the first rule, by width) turned buildings and animals into noise on a desktop window. Force a bigger block
 * with `?k=2` to compare. The argument is kept so a size by width can come back without touching the callers.
 */
export function autoPixelSize(_cssWidth: number): number { return 1; }
/**
 * The pixel look also dresses the interface: square corners, hard edges and a pixel typeface for headings and numbers. It follows the
 * scene's switch (?pixel=1 turns both on) and has its own (?ui=0), so the two can be compared.
 */
export function pixelUi(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  return pixelSettings(search).enabled && new URLSearchParams(search).get('ui') !== '0';
}
/** Put the marker class on the page so the stylesheet can restyle every card, button and heading at once. */
export function applyPixelUi(root: { classList: { toggle(name: string, force: boolean): unknown } } = document.documentElement, search?: string): boolean {
  const on = pixelUi(search); root.classList.toggle('pixel-ui', on); return on;
}
export const WEATHERS = ['sunset', 'sun', 'rain'] as const;
export type PixelWeather = (typeof WEATHERS)[number];
/** Blend weights for the three palettes from the scene's sun and rain blend (0 to 1 each). They always sum to 1. */
export function paletteWeights(sun: number, rain: number): [number, number, number] {
  const s = Math.min(1, Math.max(0, sun)), r = Math.min(1 - s, Math.max(0, rain));
  return [Math.max(0, 1 - s - r), s, r];
}
