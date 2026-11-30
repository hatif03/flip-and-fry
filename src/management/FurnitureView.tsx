import { memo, Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { Batch, Box, Cylinder, Sphere, type InstanceSpec } from '@/scene/Primitives';
import { GeneratedProp } from '@/scene/GeneratedModel';
import { MODELS } from '@/game/assets';
import { Food } from '@/scene/Food';
import { CATALOG, CELL, DISHES, type Dish, type Furniture } from './types';

/** Salads and burgers keep their models. Every other dish is a plate or a bowl in its own colour, built from the same primitives. */
export function Meal({ dish }: { dish: Dish }) {
  const { look, tint } = DISHES[dish];
  if (look === 'bowl') return <group><Cylinder position={[0, .08, 0]} radius={.26} bottom={.16} height={.16} color="#F6E7CA" /><Cylinder position={[0, .17, 0]} radius={.22} height={.03} color={tint} /></group>;
  return <Suspense fallback={<Cylinder radius={.25} height={.04} />}><GeneratedProp asset={MODELS[look]} size={.55} dimension="width" /></Suspense>;
}

/** Decor set pieces (decor-sets.ts), from the same primitives as the rest of the room. */
const Glow = ({ position, color = '#F2B743', r = .07 }: { position: [number, number, number]; color?: string; r?: number }) => <mesh position={position}><sphereGeometry args={[r, 10, 8]} /><meshStandardMaterial color="#FFF2D7" emissive={color} emissiveIntensity={1.8} /></mesh>;
function SetPiece({ kind }: { kind: Furniture['kind'] }) {
  if (kind === 'trellis') return <>{[-.48, .48].map(x => <group key={x}><Box position={[x, .9, 0]} size={[.08, 1.8, .08]} color="#A8794C" />{[.4, .8, 1.2, 1.6].map(y => <Sphere key={y} position={[x, y, 0]} scale={[.2, .2, .16]} color="#678347" />)}<Sphere position={[x + .08, 1.05, .1]} scale={[.07, .07, .07]} color="#e86f8a" /><Sphere position={[x - .06, 1.45, .1]} scale={[.07, .07, .07]} color="#e86f8a" /></group>)}<Box position={[0, 1.82, 0]} size={[1.12, .1, .14]} color="#A8794C" />{[-.3, 0, .3].map(x => <Sphere key={x} position={[x, 1.9, 0]} scale={[.2, .14, .16]} color="#789753" />)}<Sphere position={[.12, 1.95, .1]} scale={[.08, .08, .08]} color="#e86f8a" /></>;
  if (kind === 'paperLanterns') return <><Cylinder position={[0, .06, 0]} radius={.28} height={.12} color="#224F4A" /><Box position={[0, 1, 0]} size={[.07, 2, .07]} color="#224F4A" /><Box position={[0, 1.95, 0]} size={[1.1, .05, .05]} color="#224F4A" />{[[-.42, '#DC533C'], [0, '#F2B743'], [.42, '#DC533C']].map(([x, c]) => <group key={x as number} position={[x as number, 1.62, 0]}><Box position={[0, .2, 0]} size={[.02, .2, .02]} color="#224F4A" /><Sphere scale={[.17, .21, .17]} color={c as string} /><Glow position={[0, -.02, 0]} r={.06} /></group>)}</>;
  if (kind === 'candles') return <><Cylinder position={[0, .45, 0]} radius={.08} height={.9} color="#73513d" /><Cylinder position={[0, .05, 0]} radius={.3} height={.1} color="#73513d" /><Cylinder position={[0, .92, 0]} radius={.42} height={.06} color="#e3c998" />{[[-.18, .12, .3], [.16, .16, .22], [0, -.18, .38]].map(([x, z, h]) => <group key={`${x}${z}`}><Cylinder position={[x, .95 + h / 2, z]} radius={.05} height={h} color="#FFF2D7" /><Glow position={[x, .98 + h, z]} r={.045} /></group>)}</>;
  if (kind === 'lanternArch') return <>{[-.5, .5].map(x => <Box key={x} position={[x, 1, 0]} size={[.1, 2, .1]} color="#224F4A" />)}{[-.4, -.2, 0, .2, .4].map((x, i) => <Box key={x} position={[x, 2.02 + Math.cos(x * 2.4) * .12, 0]} size={[.22, .07, .08]} color="#224F4A" rotation={[0, 0, -x * .5]} />)}{[-.3, 0, .3].map((x, i) => <group key={x} position={[x, 1.68, 0]}><Sphere scale={[.12, .15, .12]} color={i % 2 ? '#DC533C' : '#F2B743'} /><Glow position={[0, 0, 0]} r={.05} /></group>)}</>;
  if (kind === 'jukebox') return <><Box position={[0, .6, 0]} size={[.9, 1.2, .6]} color="#B76544" /><Cylinder position={[0, 1.2, 0]} radius={.45} height={.6} color="#DC533C" /><Box position={[0, .82, .31]} size={[.62, .44, .02]} color="#F2B743" />{[-.2, 0, .2].map(x => <Box key={x} position={[x, .82, .33]} size={[.08, .38, .02]} color="#73513d" />)}<Box position={[0, .3, .31]} size={[.7, .16, .02]} color="#3d8a7c" /><Glow position={[0, 1.22, .3]} color="#e86f8a" r={.12} /></>;
  if (kind === 'neonSign') return <><Box position={[0, .5, 0]} size={[.08, 1, .08]} color="#233D3B" /><Box position={[0, .04, 0]} size={[.5, .08, .4]} color="#233D3B" /><Box position={[0, 1.4, 0]} size={[1.05, .8, .08]} color="#233D3B" /><mesh position={[0, 1.36, .06]}><torusGeometry args={[.2, .035, 6, 20, Math.PI]} /><meshStandardMaterial color="#ffd0e0" emissive="#e86f8a" emissiveIntensity={2.2} /></mesh>{[-.2, .2].map(x => <mesh key={x} position={[x, 1.5, .06]}><boxGeometry args={[.05, .3, .04]} /><meshStandardMaterial color="#ffd0e0" emissive="#e86f8a" emissiveIntensity={2.2} /></mesh>)}<mesh position={[0, 1.66, .06]}><boxGeometry args={[.5, .05, .04]} /><meshStandardMaterial color="#d8fff6" emissive="#5aac98" emissiveIntensity={2.2} /></mesh></>;
  if (kind === 'retroClock') return <><Cylinder position={[0, .06, 0]} radius={.26} height={.12} color="#224F4A" /><Cylinder position={[0, 1, 0]} radius={.05} height={2} color="#224F4A" /><group position={[0, 2, 0]} rotation={[Math.PI / 2, 0, 0]}><Cylinder radius={.34} height={.1} color="#224F4A" /><Cylinder position={[0, -.055, 0]} radius={.29} height={.02} color="#FFF2D7" /></group><Box position={[0, 2.06, .07]} size={[.03, .16, .02]} color="#233D3B" /><Box position={[.06, 2, .07]} size={[.13, .03, .02]} color="#233D3B" /></>;
  if (kind === 'phoneBooth') return <><Box position={[0, 1.05, 0]} size={[.86, 2.1, .86]} color="#DC533C" /><Box position={[0, 2.16, 0]} size={[.94, .12, .94]} color="#b8432f" /><Box position={[0, 2.02, .44]} size={[.6, .12, .02]} color="#FFF2D7" />{[.5, 1.05, 1.6].map(y => <Box key={y} position={[0, y + .1, .44]} size={[.56, .4, .02]} color="#a9c9cf" />)}</>;
  if (kind === 'parasol') return <><Cylinder position={[0, .06, 0]} radius={.3} height={.12} color="#F6E7CA" /><Cylinder position={[0, 1.1, 0]} radius={.04} height={2.2} color="#73513d" />{Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, 2.06, 0]} castShadow><coneGeometry args={[.8, .38, 3, 1, false, i * Math.PI / 4, Math.PI / 4]} /><meshStandardMaterial color={i % 2 ? '#FFF2D7' : '#3d8a7c'} /></mesh>)}</>;
  if (kind === 'surfboard') return <><Box position={[0, .06, 0]} size={[.6, .12, .4]} color="#A8794C" /><group position={[0, 1.02, -.05]} rotation={[-.12, 0, 0]}><Sphere scale={[.3, 1, .07]} color="#5aac98" /><Box position={[0, 0, .055]} size={[.07, 1.7, .02]} color="#F2B743" /></group></>;
  if (kind === 'shellPlanter') return <><Cylinder position={[0, .25, 0]} radius={.4} bottom={.3} height={.5} color="#F6E7CA" /><Sphere position={[0, .5, .1]} scale={[.42, .3, .32]} color="#f0c4b0" />{[-.24, -.08, .08, .24].map(x => <Box key={x} position={[x, .55, .3]} size={[.03, .22, .06]} color="#e3a58e" rotation={[0, 0, x * 1.4]} />)}{[0, 1.2, 2.4, 3.6, 4.8].map(a => <Sphere key={a} position={[Math.sin(a) * .2, .95 + (a % 2) * .15, Math.cos(a) * .15 - .1]} scale={[.16, .26, .14]} color="#789753" />)}</>;
  return <><Box position={[0, .06, 0]} size={[.5, .12, .4]} color="#73513d" /><Box position={[0, .7, -.08]} size={[.08, 1.3, .08]} color="#73513d" /><mesh position={[0, 1.15, 0]}><torusGeometry args={[.3, .1, 8, 20]} /><meshStandardMaterial color="#DC533C" /></mesh>{[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(a => <Box key={a} position={[Math.cos(a) * .3, 1.15 + Math.sin(a) * .3, 0]} size={[.12, .12, .22]} color="#FFF2D7" rotation={[0, 0, a]} />)}</>;
}
export const FurnitureBody = memo(function FurnitureBody({ kind }: { kind: Furniture['kind'] }) {
  const cloth = useMemo<InstanceSpec[]>(() => Array.from({ length: 24 }, (_, i) => ({ position: [(i % 6) * .28 - .7, 1.025, Math.floor(i / 6) * .28 - .42], scale: [.28, .02, .28], color: (i + Math.floor(i / 6)) % 2 ? '#FFF2D7' : '#DC533C' })), []);
  if (kind === 'table') return <group>
    <group position={[0, 0, -.3]}><Box position={[0, .94, 0]} size={[1.78, .14, 1.24]} color="#e3c998" /><Batch items={cloth} />{[-.64, .64].flatMap(x => [-.4, .4].map(z => <Box key={`${x}${z}`} position={[x, .46, z]} size={[.1, .9, .1]} color="#694c37" />))}<Cylinder position={[0, 1.15, 0]} radius={.09} height={.26} color="#F2B743" /><Sphere position={[0, 1.32, 0]} scale={[.04, .07, .04]} color="#fff8d4" /></group>
    {[-.59, .59].map(x => <group key={x} position={[x, 0, .77]}><Box position={[0, .43, 0]} size={[.62, .14, .6]} color="#224F4A" /><Box position={[0, .79, .3]} size={[.65, .67, .12]} color="#275A55" />{[-.22, .22].flatMap(dx => [-.22, .22].map(z => <Box key={`${dx}${z}`} position={[dx, .2, z]} size={[.07, .4, .07]} color="#73513d" />))}</group>)}
  </group>;
  if (kind === 'stairs') return <group name="staircase">
    {[0, 1, 2, 3, 4].map(i => <Box key={i} position={[0, .12 + i * .22, .36 - i * .18]} size={[.86, .24 + i * .44, .2]} color={i % 2 ? '#c9a27a' : '#b88b62'} />)}
    {[-.45, .45].map(x => <Box key={x} position={[x, .8, 0]} size={[.05, .06, 1]} color="#224F4A" rotation={[.72, 0, 0]} />)}
  </group>;
  if (kind === 'window') return <group name="takeaway-window">
    <Box position={[0, .5, -.25]} size={[.94, 1, .2]} color="#224F4A" /><Box position={[0, 1.12, -.25]} size={[.94, .24, .22]} color="#f2ebdd" />
    <Box position={[0, .98, .06]} size={[.9, .05, .44]} color="#e3c998" /><Box position={[0, 1.42, -.05]} size={[1.02, .06, .62]} color="#DC533C" rotation={[.25, 0, 0]} />
    {[-.3, .3].map(x => <Box key={x} position={[x, 1.08, .12]} size={[.18, .14, .16]} color="#c9a15c" />)}
  </group>;
  if (kind === 'bar') return <group name="drinks-bar">
    <Box position={[0, .46, 0]} size={[.92, .92, .72]} color="#73513d" /><Box position={[0, .95, 0]} size={[1, .07, .8]} color="#e3c998" />
    <Box position={[0, .46, .37]} size={[.86, .6, .02]} color="#8a5a3c" />
    {[-.3, 0, .3].map((x, i) => <group key={x} position={[x, 1.12, -.24]}><Cylinder position={[0, 0, 0]} radius={.06} height={.28} color={['#3d8a7c', '#c94a35', '#e0a63b'][i]} /><Cylinder position={[0, .18, 0]} radius={.025} height={.1} color="#f2ebdd" /></group>)}
    {[-.18, .18].map(x => <Cylinder key={x} position={[x, 1.07, .14]} radius={.05} height={.16} color="#cfe6ea" />)}
  </group>;
  if (kind === 'grill') return <Suspense fallback={<Box position={[0, .5, 0]} size={[1.2, 1, 1.2]} color="#233D3B" />}><GeneratedProp asset={MODELS.grill} size={1.06} /></Suspense>;
  if (kind === 'prep') return <><Box position={[0, .47, 0]} size={[1.26, .94, 1.22]} color="#275A55" /><Box position={[0, .97, 0]} size={[1.35, .12, 1.3]} color="#F6E7CA" /><Box position={[0, 1.055, .06]} size={[.8, .055, .65]} color="#b88854" /><Box position={[0, .63, .625]} size={[.35, .04, .03]} color="#F2B743" /><group position={[-.18, 1.09, 0]} scale={.6}><Food item={{ kind: 'tomato', state: 'raw' }} /></group><group position={[.35, 1.05, -.35]} scale={.6}><Food item={{ kind: 'lettuce', state: 'raw' }} /></group></>;
  if (kind === 'pot') return <><Box position={[0, .47, 0]} size={[1.2, .94, 1.16]} color="#275A55" /><Box position={[0, .97, 0]} size={[1.3, .12, 1.26]} color="#F6E7CA" /><Cylinder position={[0, 1.3, 0]} radius={.42} bottom={.36} height={.55} color="#8b9690" /><Cylinder position={[0, 1.58, 0]} radius={.36} height={.03} color="#e08a43" />{[-.46, .46].map(x => <Box key={x} position={[x, 1.38, 0]} size={[.14, .06, .06]} color="#233D3B" />)}</>;
  if (kind === 'wok') return <><Box position={[0, .47, 0]} size={[1.2, .94, 1.16]} color="#233D3B" /><Box position={[0, .97, 0]} size={[1.3, .12, 1.26]} color="#3c4942" /><Cylinder position={[0, 1.2, 0]} radius={.5} bottom={.22} height={.3} color="#4a4f4d" /><Cylinder position={[0, 1.36, 0]} radius={.46} height={.03} color="#c4793a" /><Box position={[.78, 1.28, 0]} size={[.5, .06, .08]} color="#73513d" /></>;
  if (kind === 'oven') return <><Box position={[0, .5, 0]} size={[1.3, 1, 1.2]} color="#B76544" /><Cylinder position={[0, 1.2, 0]} radius={.5} bottom={.62} height={.5} color="#c47852" /><Box position={[0, .62, .62]} size={[.62, .46, .04]} color="#2b2321" /><Box position={[0, .62, .64]} size={[.46, .3, .02]} color="#F2B743" /><Cylinder position={[.38, 1.62, -.2]} radius={.09} height={.5} color="#73513d" /></>;
  if (kind === 'bench') return <><Box position={[0, .36, 0]} size={[1.2, .16, .6]} color="#B76544" /><Box position={[0, .5, 0]} size={[1.14, .12, .54]} color="#F0AB70" /><Box position={[0, .86, -.26]} size={[1.2, .56, .1]} color="#B76544" />{[-.52, .52].flatMap(x => [-.22, .22].map(z => <Box key={`${x}${z}`} position={[x, .14, z]} size={[.08, .28, .08]} color="#73513d" />))}</>;
  if (kind === 'plant') return <><Cylinder position={[0, .28, 0]} radius={.32} bottom={.23} height={.56} color="#B76544" /><Cylinder position={[0, .56, 0]} radius={.35} height={.1} color="#F0AB70" /><Cylinder position={[0, 1, 0]} radius={.055} height={1.1} color="#765739" />{Array.from({ length: 9 }, (_, i) => <Sphere key={i} position={[Math.sin(i * 2.4) * .25, 1.2 + i % 3 * .17, Math.cos(i * 2.4) * .25]} scale={[.3, .4, .26]} color={['#557647', '#789753', '#9ba665'][i % 3]} />)}</>;
  if (CATALOG[kind].description.includes(' set.')) return <SetPiece kind={kind} />;
  if (kind === 'divider') return <><Box position={[0, .27, 0]} size={[1.25, .54, .43]} color="#224F4A" />{[-.4, 0, .4].map(x => <group key={x}><Box position={[x, 1, 0]} size={[.045, 1.4, .045]} color="#A8794C" /><Sphere position={[x, 1, 0]} scale={[.29, .6, .19]} color="#678347" /></group>)}</>;
  return <><Cylinder position={[0, .07, 0]} radius={.32} height={.14} color="#224F4A" /><Cylinder position={[0, 1.1, 0]} radius={.045} height={2.1} color="#224F4A" /><Cylinder position={[0, 2.02, 0]} radius={.33} bottom={.43} height={.46} color="#F2B743" /><Sphere position={[0, 1.78, 0]} scale={[.13, .13, .13]} color="#fff0ba" /></>;
});

export function FurnitureView({ item, selected, onSelect }: { item: Furniture; selected: boolean; onSelect: (id: number) => void }) {
  const n = CATALOG[item.kind].size, size = n * CELL;
  return <group name={`furniture-${item.id}`} position={[(item.x + (n - 1) / 2) * CELL, .07, (item.z + (n - 1) / 2) * CELL]} rotation={[0, -item.rotation * Math.PI / 2, 0]} onClick={e => { e.stopPropagation(); onSelect(item.id); }}>
    <FurnitureBody kind={item.kind} />
    {selected && <Line points={[[-size / 2, .04, -size / 2], [size / 2, .04, -size / 2], [size / 2, .04, size / 2], [-size / 2, .04, size / 2], [-size / 2, .04, -size / 2]]} color="#F2B743" lineWidth={3} />}
  </group>;
}

export function RestaurantSign({ name, stars = 0 }: { name: string; stars?: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 256;
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#224F4A'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#F2B743'; ctx.lineWidth = 4; ctx.strokeRect(15, 15, 994, 226); ctx.fillStyle = '#FFF2D7'; ctx.textAlign = 'center';
    ctx.font = `600 ${name.length > 20 ? 49 : 64}px Fredoka, sans-serif`; ctx.fillText(name.toUpperCase(), 512, 116);
    ctx.font = '600 24px Nunito, sans-serif'; ctx.fillStyle = '#F2B743'; ctx.fillText(stars > 0 ? '★'.repeat(stars) + '☆'.repeat(5 - stars) : 'GOOD FOOD. GREAT COMPANY.', 512, 181);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; return map;
  }, [name, stars]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh><planeGeometry args={[4.6, 1.15]} /><meshStandardMaterial map={texture} roughness={.8} /></mesh>;
}
