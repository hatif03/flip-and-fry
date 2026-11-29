import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Batch, Box, Cylinder, Sphere, type InstanceSpec } from '@/scene/Primitives';
import { CATALOG, CELL, entrance, type RestaurantState } from './types';
import { Meal, RestaurantSign } from './FurnitureView';
import { portraitCells, type Species } from './portraits';
import type { Trophy } from './trophies';
import { cityFixtures } from './city-lighting';

/** Scene-only dressing that signposts the room (plan v5, F1, F2) and shows how far the restaurant has grown (P2, P26). No state, no rules. */

const Bell = ({ position }: { position: [number, number, number] }) => <group position={position}>
  <Cylinder radius={.075} height={.025} color="#73513d" /><Sphere position={[0, .03, 0]} scale={[.07, .055, .07]} color="#F2B743" /><Sphere position={[0, .09, 0]} scale={[.018, .018, .018]} color="#F2B743" />
</group>;

/** F1: a host stand and a door mat at the entrance, where the queue forms. Off the walkway, so it never blocks a guest or a tile. */
export const HostStand = memo(function HostStand() {
  const x = entrance.x * CELL, z = entrance.z * CELL;
  return <group name="host-stand">
    <Box position={[x, .17, z + .6]} size={[1.1, .02, .55]} color="#224F4A" /><Box position={[x, .175, z + .6]} size={[.9, .02, .38]} color="#DC533C" />
    <group position={[x - .62, .07, z + .2]}>
      <Box position={[0, .45, 0]} size={[.36, .9, .3]} color="#224F4A" /><Box position={[0, .93, .02]} size={[.44, .06, .4]} color="#F6E7CA" rotation={[-.25, 0, 0]} />
      <Box position={[0, .97, .04]} size={[.22, .03, .16]} color="#B76544" rotation={[-.25, 0, 0]} /><Box position={[0, .5, .155]} size={[.22, .05, .02]} color="#F2B743" />
      <Bell position={[.13, .98, -.08]} />
    </group>
  </group>;
});

/**
 * F2: the pass. Each cooking station has a steel ledge with a bell on the side its cook stands; a finished dish waits there until a server
 * carries it (guest stage 'ready'), then it is in their hands. Two plates at most, side by side.
 */
/** The dishes waiting on a station's shelf: cooked, not yet picked up. */
export const readyAt = (state: Pick<RestaurantState, 'guests'>, stationId: number) => state.guests.filter(g => g.stage === 'ready' && g.stationId === stationId).slice(0, 2);
export function PassLedges({ state }: { state: RestaurantState }) {
  return <>{state.furniture.filter(f => CATALOG[f.kind].category === 'Kitchen').map(f => {
    const ready = readyAt(state, f.id);
    return <group key={f.id} name={`pass-${f.id}`} position={[f.x * CELL, .07, f.z * CELL]} rotation={[0, -f.rotation * Math.PI / 2, 0]}>
      <Box position={[0, .99, .76]} size={[1.18, .05, .3]} color="#7d8a85" roughness={.35} /><Box position={[0, .95, .91]} size={[1.2, .1, .04]} color="#224F4A" /><Box position={[0, .88, .64]} size={[1.1, .14, .05]} color="#5b6763" />
      <Bell position={[.47, 1.03, .76]} />
      {ready.map((g, i) => <group key={g.id} name="pass-dish" position={[i ? .14 : -.24, 1.02, .76]}>
        <mesh position={[0, .005, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.27, 20]} /><meshStandardMaterial color="#FFF2D7" emissive="#F2B743" emissiveIntensity={1.4} /></mesh>
        <group scale={.85}><Meal dish={g.dish} /></group>
      </group>)}
    </group>;
  })}</>;
}

/** P26: the restaurant's own building behind the terrace, one storey per tier above the first. Stage 0 is today's open rooftop. */
export const SKYLINE_MAX = 6;
export const skylineStage = (tier: number): number => Math.max(0, Math.min(SKYLINE_MAX, tier - 1));
/** P2, before tiers exist: the same building grows with the player level, a storey at levels 3, 6 and 9. */
export const levelStage = (level: number): number => level >= 9 ? 3 : level >= 6 ? 2 : level >= 3 ? 1 : 0;
const STOREY = 1.45, BASE = 1.3, Z = -1.75, DEPTH = 1.3;
/** Storeys above the second step back a tile on each side, down to four tiles, so a tall restaurant reads as a tower, not a wall. */
const storeyCells = (columns: number, k: number): number => Math.max(4, columns - 2 * Math.max(0, k - 1));
export function skylineParts(columns: number, stage: number): InstanceSpec[] {
  const out: InstanceSpec[] = []; if (!stage) return out;
  const cx = (columns - 1) * CELL / 2, front = Z + DEPTH / 2, wall = stage >= 4 ? '#F6E7CA' : '#F0AB70';
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string) => out.push({ position: [x, y, z], scale: [sx, sy, sz], color });
  box(cx, (BASE - 1) / 2, Z, columns * CELL + .5, BASE + 1, DEPTH, wall);
  for (let k = 0; k < stage; k++) {
    const y = BASE + k * STOREY, cells = storeyCells(columns, k), first = Math.round((columns - cells) / 2), w = cells * CELL + .5;
    box(cx, y + STOREY / 2, Z, w, STOREY, DEPTH, wall);
    box(cx, y + STOREY, Z, w + .24, .14, DEPTH + .24, '#FFF2D7');
    for (let i = first; i < first + cells; i++) {
      const lit = stage >= 4 || (i + k * 2) % 3 === 0;
      box(i * CELL, y + .7, front + .02, .74, .86, .06, '#FFF2D7');
      box(i * CELL, y + .7, front + .06, .56, .68, .04, lit ? '#F2B743' : '#526579');
    }
  }
  // A café awning over the back of the terrace from the first storey, striped like the street's shops.
  for (let i = 0; i < columns * 2; i++) box(-CELL / 2 + (i + .5) * CELL / 2, BASE + .05, front + .35, CELL / 2, .14, .7, i % 2 ? '#FFF2D7' : '#DC533C');
  const top = BASE + stage * STOREY, cells = storeyCells(columns, stage - 1), first = Math.round((columns - cells) / 2);
  // From the Bistro, lanterns along the roofline; from the Landmark, a water tower on the roof.
  if (stage >= 2) for (let i = first; i < first + cells; i++) box(i * CELL, top + .3, front + .05, .16, .2, .16, '#F2B743');
  if (stage >= 5) { const x = (first + cells - 1) * CELL - .3, z = Z - .1; box(x, top + 1.25, z, 1, 1.05, 1, '#73513D'); box(x, top + 1.84, z, 1.2, .14, 1.2, '#224F4A'); for (const dx of [-.35, .35]) for (const dz of [-.35, .35]) box(x + dx, top + .45, z + dz, .08, .7, .08, '#224F4A'); }
  return out;
}
export const Skyline = memo(function Skyline({ columns, stage, name }: { columns: number; stage: number; name: string }) {
  const group = useRef<THREE.Group>(null), parts = useMemo(() => skylineParts(columns, stage), [columns, stage]);
  const cx = (columns - 1) * CELL / 2, top = BASE + stage * STOREY, signX = cx - (stage >= 5 ? .8 : 0);
  // Hidden while the camera looks from behind, where it would stand between the camera and the room.
  useFrame(({ camera }) => { if (group.current) group.current.visible = camera.position.z > 0; });
  if (!stage) return null;
  return <group ref={group} name="skyline">
    <Batch items={parts} />
    {stage >= 3 && <group position={[signX, top + .95, Z + .2]} scale={stage >= 6 ? .85 : .65}><RestaurantSign name={name} stars={stage >= 6 ? 5 : 0} /></group>}
    {stage >= 6 && Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[signX - 2 + i * .5, top + 1.62, Z + .25]}><sphereGeometry args={[.09, 10, 8]} /><meshStandardMaterial color="#FFF2D7" emissive="#F2B743" emissiveIntensity={2.4} /></mesh>)}
  </group>;
});

/** P17: each finished regular's pixel portrait on the left wall, facing the room, in the order their stories ended. */
const portraitTexture = (species: Species): THREE.CanvasTexture => {
  const cells = portraitCells(species), canvas = document.createElement('canvas'); canvas.width = canvas.height = cells.length;
  const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#F6E7CA'; ctx.fillRect(0, 0, cells.length, cells.length);
  cells.forEach((row, y) => row.forEach((c, x) => { if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }));
  const map = new THREE.CanvasTexture(canvas); map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.colorSpace = THREE.SRGBColorSpace; return map;
};
export const Portraits = memo(function Portraits({ species }: { species: string }) {
  const list = useMemo(() => species ? species.split(',') as Species[] : [], [species]);
  const textures = useMemo(() => list.map(portraitTexture), [list]);
  useEffect(() => () => textures.forEach(t => t.dispose()), [textures]);
  return <group name="portraits">{list.map((_, i) => <group key={i} position={[-.72, .58, 3.3 + i * .82]} rotation={[0, Math.PI / 2, 0]}>
    <Box size={[.74, .74, .04]} color="#73513d" /><Box position={[0, 0, .005]} size={[.64, .64, .04]} color="#F2B743" />
    <mesh position={[0, 0, .03]}><planeGeometry args={[.56, .56]} /><meshStandardMaterial map={textures[i]} roughness={.9} /></mesh>
  </group>)}</group>;
});

/** P19: the trophy shelf on the back wall, to the right of the kitchen: cups, medals, stars and plates, only from verified results. */
function TrophyPiece({ t }: { t: Trophy }) {
  if (t.shape === 'cup') return <><Box position={[0, .03, 0]} size={[.16, .06, .16]} color="#73513d" /><Cylinder position={[0, .1, 0]} radius={.025} height={.1} color={t.color} /><Cylinder position={[0, .22, 0]} radius={.1} bottom={.05} height={.16} color={t.color} />{[-.11, .11].map(x => <Box key={x} position={[x, .23, 0]} size={[.03, .08, .03]} color={t.color} />)}</>;
  if (t.shape === 'medal') return <><Box position={[0, .2, -.02]} size={[.08, .16, .02]} color={t.color} /><group position={[0, .1, 0]} rotation={[Math.PI / 2, 0, 0]}><Cylinder radius={.07} height={.025} color="#F2B743" /></group></>;
  if (t.shape === 'star') return <mesh position={[0, .13, 0]} scale={[.11, .13, .05]}><octahedronGeometry args={[1, 0]} /><meshStandardMaterial color={t.color} emissive={t.color} emissiveIntensity={.25} /></mesh>;
  return <group position={[0, .13, -.02]} rotation={[Math.PI / 2 - .2, 0, 0]}><Cylinder radius={.12} height={.02} color={t.color} /><Cylinder position={[0, .012, 0]} radius={.08} height={.01} color="#DC533C" /></group>;
}
export const TrophyShelf = memo(function TrophyShelf({ trophies, columns }: { trophies: Trophy[]; columns: number }) {
  if (!trophies.length) return null;
  const step = .62, x0 = Math.min(7.8, columns * CELL - 1.4 - trophies.length * step);
  return <group name="trophy-shelf" position={[x0, .62, -.56]}>
    <Box position={[(trophies.length - 1) * step / 2, 0, 0]} size={[trophies.length * step + .2, .06, .32]} color="#73513d" />
    {trophies.map((t, i) => <group key={t.id} name={`trophy-${t.id}`} position={[i * step, .03, 0]} scale={1.6}><TrophyPiece t={t} /></group>)}
  </group>;
});

/** P20: once a festival week is finished, pennants hang between the string lights, one colour for each festival won (up to four). */
const PENNANTS = ['#DC533C', '#F2B743', '#3d8a7c', '#FFF2D7'];
export const FestivalBunting = memo(function FestivalBunting({ columns, festivals }: { columns: number; festivals: number }) {
  if (festivals <= 0) return null;
  const colors = PENNANTS.slice(0, Math.min(PENNANTS.length, festivals));
  return <group name="festival-bunting">{Array.from({ length: 29 }, (_, i) => i).filter(i => i % 3).map((i, k) => {
    const t = (i + .5) / 29;
    return <mesh key={i} position={[-.5 + columns * CELL * t, 3.86 - Math.sin(t * Math.PI) * .6, -.7]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[.2, .44, 3]} /><meshStandardMaterial color={colors[k % colors.length]} side={THREE.DoubleSide} /></mesh>;
  })}</group>;
});

/** P22: the street dresses up with the block level: banners on the lamps from level 2, flower pots from 3, bunting between lamps from 4. */
export function streetParts(columns: number, level: number): InstanceSpec[] {
  const out: InstanceSpec[] = []; if (level < 2) return out;
  const lamps = cityFixtures(columns).lamps;
  lamps.forEach((l, i) => {
    out.push({ position: [l.x + .14, 1.05, l.z], scale: [.04, .72, .34], color: i % 2 ? '#DC533C' : '#F2B743' });
    if (level >= 3) { out.push({ position: [l.x + .45, -.75, l.z], scale: [.36, .3, .36], color: '#B76544' }); out.push({ position: [l.x + .45, -.52, l.z], scale: [.3, .2, .3], color: i % 2 ? '#e86f8a' : '#F2B743' }); }
  });
  if (level >= 4) for (let a = 0; a < lamps.length; a++) for (let b = a + 1; b < lamps.length; b++) {
    const p = lamps[a], q = lamps[b]; if (Math.abs(p.x - q.x) > .1 || Math.abs(p.z - q.z) > 10) continue;
    for (let k = 1; k < 12; k++) { const t = k / 12; out.push({ position: [p.x, 1.85 - Math.sin(t * Math.PI) * .5, p.z + (q.z - p.z) * t], scale: [.05, .22, .2], color: PENNANTS[k % 3] }); }
  }
  return out;
}
export const StreetDressing = memo(function StreetDressing({ columns, level }: { columns: number; level: number }) {
  const parts = useMemo(() => streetParts(columns, level), [columns, level]);
  return parts.length ? <group name="street-dressing"><Batch items={parts} /></group> : null;
});
