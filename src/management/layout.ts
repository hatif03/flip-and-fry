import { CATALOG, HEIGHT, UPSTAIRS_WIDTH, UPSTAIRS_X, entrance, isCozy, width, type Furniture, type FurnitureKind, type Point, type RestaurantState } from './types';

export const cellKey = (p: Point): string => `${p.x},${p.z}`;
export const sameCell = (a: Point, b: Point): boolean => a.x === b.x && a.z === b.z;
/** Rotate local grid/socket coordinates around a furniture footprint center. */
export function localPoint(item: Furniture, x: number, z: number): Point {
  const center = (CATALOG[item.kind].size - 1) / 2;
  let dx = x - center, dz = z - center;
  for (let i = 0; i < item.rotation; i++) { const previous = dx; dx = -dz; dz = previous; }
  return { x: item.x + center + dx, z: item.z + center + dz };
}
export function accessPoints(item: Furniture): Point[] {
  if (item.kind === 'table') return [localPoint(item, 0, 2), localPoint(item, 1, 2)];
  if (CATALOG[item.kind].category === 'Kitchen') return [localPoint(item, 0, 1)];
  return [];
}
export const seatPoint = (item: Furniture, seat: number): Point => localPoint(item, seat === 0 ? .08 : .92, 1.05);
export function occupied(items: Furniture[]): Set<string> {
  const blocked = new Set<string>();
  for (const item of items) if (item.kind !== 'stairs') for (let x = 0; x < CATALOG[item.kind].size; x++) for (let z = 0; z < CATALOG[item.kind].size; z++) blocked.add(cellKey({ x: item.x + x, z: item.z + z }));
  return blocked;
}
/** On the terrace, or (with a staircase, `up`) on the second floor. */
export function inBounds(p: Point, columns: number, up = false): boolean { return p.z >= 0 && p.z < HEIGHT && (p.x >= 0 && p.x < columns || up && p.x >= UPSTAIRS_X && p.x < UPSTAIRS_X + UPSTAIRS_WIDTH); }
const stairsOf = (items: readonly Furniture[]): Furniture | undefined => items.find(f => f.kind === 'stairs');
/** The tile at the top of the stairs (P13): the same place, one floor up. */
export const landing = (stairs: Pick<Furniture, 'x' | 'z'>): Point => ({ x: stairs.x + UPSTAIRS_X, z: stairs.z });
/** Four-way BFS: paths use actual empty tiles, never diagonal shortcuts through tables. */
export function findPath(items: Furniture[], columns: number, start: Point, end: Point): Point[] | null {
  const from = { x: Math.round(start.x), z: Math.round(start.z) }, to = { x: Math.round(end.x), z: Math.round(end.z) };
  const blocked = occupied(items), stairs = stairsOf(items), up = stairs !== undefined, top = stairs ? landing(stairs) : null;
  if (!inBounds(from, columns, up) || !inBounds(to, columns, up) || blocked.has(cellKey(to))) return null;
  const queue: Point[] = [from], parents = new Map<string, Point | null>([[cellKey(from), null]]);
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    if (sameCell(cell, to)) {
      const result: Point[] = []; let cursor: Point | null = cell;
      while (cursor && !sameCell(cursor, from)) { result.unshift(cursor); cursor = parents.get(cellKey(cursor)) ?? null; }
      return result;
    }
    const steps: Point[] = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dz]) => ({ x: cell.x + dx, z: cell.z + dz })).filter(n => n.x >= UPSTAIRS_X === cell.x >= UPSTAIRS_X);
    // The staircase is the only way between the floors (P13).
    if (stairs && top) { if (sameCell(cell, stairs)) steps.push(top); else if (sameCell(cell, top)) steps.push({ x: stairs.x, z: stairs.z }); }
    for (const next of steps) {
      const key = cellKey(next);
      if (!inBounds(next, columns, up) || blocked.has(key) || parents.has(key)) continue;
      parents.set(key, cell); queue.push(next);
    }
  }
  return null;
}
/** Validate both collision and all customer/staff approach cells before charging. */
export function layoutError(items: Furniture[], columns: number): string | null {
  const cells = new Set<string>(), stairs = items.filter(f => f.kind === 'stairs'), up = stairs.length > 0;
  if (stairs.length > 1) return 'One staircase is enough.';
  if (stairs[0] && stairs[0].x >= UPSTAIRS_X) return 'The staircase stands on the ground floor.';
  if (stairs[0] && stairs[0].x >= UPSTAIRS_WIDTH) return 'Put the staircase in the first ten columns: the second floor above is ten wide.';
  if (stairs[0] && items.some(f => f.kind !== 'stairs' && f.x <= landing(stairs[0]).x && landing(stairs[0]).x < f.x + CATALOG[f.kind].size && f.z <= stairs[0].z && stairs[0].z < f.z + CATALOG[f.kind].size)) return 'Keep the top of the stairs clear.';
  for (const item of items) {
    for (let x = 0; x < CATALOG[item.kind].size; x++) for (let z = 0; z < CATALOG[item.kind].size; z++) {
      const p = { x: item.x + x, z: item.z + z }, key = cellKey(p);
      if (!inBounds(p, columns, up)) return up ? 'Keep every tile inside your terrace or your second floor.' : 'Keep every tile inside your terrace.';
      if (sameCell(p, entrance)) return 'Keep the entrance clear.';
      if (cells.has(key)) return 'This space is already occupied.';
      cells.add(key);
    }
  }
  for (const item of items) for (const point of accessPoints(item)) if (findPath(items, columns, entrance, point) === null) return `Leave a clear path to every ${item.kind === 'table' ? 'chair' : 'workstation'}. Rotate it or leave an aisle.`;
  return null;
}
export function placementError(state: RestaurantState, candidate: Furniture): string | null {
  return layoutError([...state.furniture.filter(f => f.id !== candidate.id), candidate], width(state));
}
/**
 * Where a piece bought in Build first appears: the first spot that fits, from the front row back. A table takes the first cosy spot if
 * one fits, so a new owner's first table already tips more and Confirm is all it needs (the guide's gold tiles were easy to miss).
 */
export function startSpot(state: RestaurantState, kind: FurnitureKind): Furniture {
  let first: Furniture | null = null;
  for (let z = 7; z >= 0; z--) for (let x = 0; x < width(state); x++) {
    const spot: Furniture = { id: -1, kind, x, z, rotation: 0 };
    if (placementError(state, spot)) continue;
    if (kind !== 'table' || isCozy(state.furniture, spot)) return spot;
    first ??= spot;
  }
  return first ?? { id: -1, kind, x: 0, z: 7, rotation: 0 };
}

/** A table's number as the player sees it: its place among the tables, from 1. The pass and the plates in the room both use this, so they always agree. */
export const tableNumber = (furniture: readonly Furniture[], id: number): number => furniture.filter(f => f.kind === 'table').findIndex(f => f.id === id) + 1;

/** The tiles where a table would be cosy: within two tiles of any decor piece, the same rule as `isCozy`. Keys are "x:z". The Build grid tints them. */
export function cozyTiles(furniture: readonly Furniture[], columns: number): Set<string> {
  const out = new Set<string>();
  for (const f of furniture) if (CATALOG[f.kind].comfort > 0) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const x = f.x + dx, z = f.z + dz; if (inBounds({ x, z }, columns, true) && (x >= UPSTAIRS_X) === (f.x >= UPSTAIRS_X)) out.add(`${x}:${z}`);
  }
  return out;
}
