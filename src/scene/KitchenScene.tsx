import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal as createDOMPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, useProgress } from '@react-three/drei';
import { MODELS } from '@/game/assets';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { KitchenInput } from '@/game/input';
import type { GameState } from '@/game/types';
import { Rooftop } from './Rooftop';
import { StationView } from './Stations';
import { ChefView } from './Chef';
import { ActionEffects } from './ActionEffects';
import { Diners } from './Diners';
import { ServiceRewards } from './ServiceRewards';
import { Box } from './Primitives';
import { Food } from './Food';
import type { Ingredient } from '@/game/types';
import { MOP_SECONDS, SPILL_RADIUS } from '@/game/hazards';
import { FOLLOW_LIMIT, kitchenFrame, kitchenQuality } from './kitchen-view';
import { FIXED_BASIS, STEP } from '@/game/kitchen-replay';

export let activeInput:KitchenInput|null=null;
/** The live input bridge, or null until the canvas has mounted. A function, so a caller never holds a stale binding. */
export const getActiveInput=():KitchenInput|null=>activeInput;
Object.values(MODELS).forEach(asset=>useGLTF.preload(asset.url));
class GraphicsBoundary extends Component<{children:ReactNode},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?createDOMPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-teal p-6"><div className="paper max-w-sm p-6 text-center"><h2 className="text-2xl">The kitchen couldn’t load</h2><p className="my-4">Check your connection and enable hardware acceleration, or try a browser with WebGL 2 support.</p><button className="game-button mx-auto" onClick={()=>window.location.reload()}>Try again</button></div></div>,document.body):this.props.children;}
}
function Sky(){
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=32;c.height=512;const ctx=c.getContext('2d')!;const g=ctx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#866780');g.addColorStop(.4,'#d38984');g.addColorStop(.75,'#f6b581');g.addColorStop(1,'#f3c17e');ctx.fillStyle=g;ctx.fillRect(0,0,32,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;},[]);
 return <primitive attach="background" object={texture}/>;
}
function CameraAndSimulation({phase}:{phase:GameState['phase']}) {
 const {camera,size}=useThree();
 const frame=useRef(kitchenFrame(size.width,size.height,phase));
 useEffect(()=>{const cam=camera as THREE.OrthographicCamera;const f=kitchenFrame(size.width,size.height,phase);frame.current=f;cam.position.set(f.centerX,18,18);cam.lookAt(f.centerX,0,-.5);cam.zoom=f.zoom;cam.updateProjectionMatrix();},[camera,size,phase]);
 useEffect(()=>{activeInput=new KitchenInput(()=>engine.state.phase==='playing'&&!engine.state.paused,()=>{if(engine.state.phase==='playing')engine.pause(!engine.state.paused);});const visibility=()=>{if(document.hidden){activeInput?.clear();engine.pause(true);}};const blur=()=>{activeInput?.clear();engine.pause(true);};document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);return()=>{activeInput?.dispose();activeInput=null;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);};},[]);
 const acc=useRef(0),taps=useRef({pick:[false,false],dash:[false,false]});
 // The simulation steps at the replay's fixed 50 ms (V1, V2): frame rate never changes a shift. A tap between steps waits for the next one.
 useFrame((_,dt)=>{if(frame.current.follow){const target=Math.max(-FOLLOW_LIMIT,Math.min(FOLLOW_LIMIT,engine.state.chefs[engine.localChef].x));camera.position.x+=(target-camera.position.x)*Math.min(1,dt*5);camera.lookAt(camera.position.x,0,-.5);}
  const inputs=activeInput?.read()??[];inputs.forEach((input,i)=>{taps.current.pick[i]||=input.pick;taps.current.dash[i]||=input.dash;});
  acc.current=Math.min(acc.current+dt,.25);
  while(acc.current>=STEP){acc.current-=STEP;const step=inputs.map((input,i)=>({...input,pick:taps.current.pick[i],dash:taps.current.dash[i]}));taps.current={pick:[false,false],dash:[false,false]};if(engine.net){if(step[0])engine.net.step(step[0]);}else engine.update(STEP,step,FIXED_BASIS);}
 },-2);
 return null;
}
function LoadingModels(){
 const [loading,setLoading]=useState<{active:boolean;progress:number}>({active:true,progress:0});
 useEffect(()=>{const timer=window.setInterval(()=>{const {active,progress}=useProgress.getState();setLoading({active,progress});},300);return()=>window.clearInterval(timer);},[]);
 return loading.active?<div role="status" className="pointer-events-none fixed bottom-[24%] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink/90 px-5 py-3 text-sm font-bold text-paper shadow-xl">Setting the tables… {Math.round(loading.progress)}%</div>:null;
}
function Confetti({active}:{active:boolean}) {
 const ref=useRef<THREE.InstancedMesh>(null);const dummy=useMemo(()=>new THREE.Object3D(),[]);const colors=useMemo(()=>['#ed7753','#ffc351','#5aac98','#fff2d7'],[]);
 useEffect(()=>{if(ref.current)for(let i=0;i<40;i++)ref.current.setColorAt(i,new THREE.Color(colors[i%4]));},[colors]);
 useFrame(({clock})=>{if(!active||!ref.current)return;for(let i=0;i<40;i++){dummy.position.set(Math.sin(i*43)*7,6-((clock.elapsedTime*.6+i*.17)%6),Math.cos(i*23)*4);dummy.rotation.set(clock.elapsedTime+i,i,clock.elapsedTime*.5);dummy.scale.set(.08,.03,.13);dummy.updateMatrix();ref.current.setMatrixAt(i,dummy.matrix);}ref.current.instanceMatrix.needsUpdate=true;});
 return <instancedMesh ref={ref} args={[undefined,undefined,40]} visible={active&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches}><boxGeometry/><meshStandardMaterial/></instancedMesh>;
}
/** K6: the restaurant's garden produce in the Test Kitchen: a crate in the front corner, beside the lettuce and tomato. Decor only. */
function GardenCrate({ parts }: { parts: readonly string[] }) {
 const food = parts.filter((p): p is Ingredient => p === 'lettuce' || p === 'tomato');
 if (!food.length) return null;
 return <group name="garden-crate" position={[-6.4, 0, 3.2]}>
  <Box position={[0, .35, 0]} size={[1.1, .7, .9]} color="#a8744a" /><Box position={[0, .72, 0]} size={[1.16, .06, .96]} color="#73513d" />
  {[-.28, .28].map(z => <Box key={z} position={[0, .35, z * 1.62]} size={[1.14, .1, .02]} color="#73513d" />)}
  {food.flatMap((kind, k) => [-.22, .22].map((dz, i) => <group key={`${kind}${i}`} position={[food.length > 1 ? (k ? .24 : -.24) : (i ? .2 : -.2), .86, food.length > 1 ? dz : 0]} scale={.8}><Food item={{ kind, state: 'raw' }} /></group>))}
  <Box position={[.5, 1.1, .4]} size={[.03, .8, .03]} color="#224F4A" /><Box position={[.5, 1.42, .4]} size={[.36, .2, .03]} color="#5aac98" />
 </group>;
}
/** X6: "Show me" in practice: a ghost chef's hat bobbing over the station the coach points at, with a ring on the floor, for four seconds. */
function CoachGhost() {
 const ref=useRef<THREE.Group>(null);
 useFrame(({clock})=>{const g=ref.current;if(!g)return;const ghost=engine.ghost,st=ghost&&engine.state.elapsed<ghost.until?engine.state.stations.find(s=>s.id===ghost.station):undefined;g.visible=Boolean(st);if(st){g.position.set(st.x,0,st.z);g.children[0].position.y=3.3+Math.sin(clock.elapsedTime*4)*.18;}});
 return <group ref={ref} name="coach-ghost" visible={false}><group><mesh position={[0,0,0]}><cylinderGeometry args={[.28,.32,.34,16]}/><meshBasicMaterial color="#ffffff" transparent opacity={.75}/></mesh><mesh position={[0,.3,0]}><sphereGeometry args={[.36,16,12]}/><meshBasicMaterial color="#ffffff" transparent opacity={.75}/></mesh><mesh position={[0,-.45,0]} rotation={[Math.PI,0,0]}><coneGeometry args={[.18,.3,4]}/><meshBasicMaterial color="#f2b743"/></mesh></group><mesh rotation={[-Math.PI/2,0,0]} position={[0,1.56,0]}><ringGeometry args={[.82,1.02,32]}/><meshBasicMaterial color="#f2b743" transparent opacity={.9}/></mesh></group>;
}
/** X4: the spill on the walk to the hatch, shrinking as a chef mops it. */
function Spill({spill}:{spill:GameState['spill']}) {
 if(!spill)return null;
 const left=1-spill.mop/MOP_SECONDS;
 return <group name="spill" position={[spill.x,.07,spill.z]}><mesh rotation={[-Math.PI/2,0,0]} scale={[left,left,1]}><circleGeometry args={[SPILL_RADIUS,24]}/><meshStandardMaterial color="#3f9fd0" transparent opacity={.8} roughness={.05}/></mesh>{[[.35,.2],[-.3,-.25]].map(([x,z])=><mesh key={x} rotation={[-Math.PI/2,0,0]} position={[x*left,.005,z*left]}><circleGeometry args={[.12*left,12]}/><meshBasicMaterial color="#e9f8fb"/></mesh>)}</group>;
}
export default function KitchenScene({state}:{state:GameState}) {
 const [lost,setLost]=useState<boolean>(false);const playing=state.phase==='playing';const quality=useMemo(()=>kitchenQuality(),[]);
 return <GraphicsBoundary><Canvas orthographic shadows dpr={quality.dpr} camera={{position:[0,18,18],zoom:45,near:.1,far:160}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.localClippingEnabled=true;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.1;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.domElement.addEventListener('webglcontextlost',(event)=>{event.preventDefault();setLost(true);engine.pause(true);});}}>
 <Sky/><fog attach="fog" args={['#e4b395',35,85]}/><ambientLight intensity={state.flicker>0?.25:.65} color="#ffecdb"/><hemisphereLight args={['#ffe6c5','#576a49',state.flicker>0?.45:1.1]}/><directionalLight position={[-8,15,-9]} intensity={state.flicker>0?1:2.5} color="#ffd499" castShadow shadow-mapSize={[quality.shadow,quality.shadow]} shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-radius={3} shadow-normalBias={.035} shadow-bias={-.00015}/><directionalLight position={[4,8,12]} intensity={.6} color="#b9d8e0"/>
 <CameraAndSimulation phase={state.phase}/><Rooftop/>{state.stations.map(st=><StationView key={`${state.level}-${st.id}`} station={st} playing={playing}/>)}<GardenCrate parts={engine.garden}/><Spill spill={state.spill}/><CoachGhost/><ChefView id={0} playing={playing}/>{(!playing||state.mode==='coop'||engine.sous!==null)&&<ChefView id={1} playing={playing}/>}
 <ActionEffects/><ServiceRewards/><Diners phase={state.phase}/>
 <Confetti active={state.phase==='results'&&(state.results?.stars??0)>0}/>
 </Canvas><LoadingModels/>{lost&&<div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/80"><div className="paper max-w-sm p-6 text-center"><h2 className="text-2xl">Graphics paused</h2><p className="my-4">The browser reset its graphics connection. Reload to reopen the rooftop.</p><button className="game-button mx-auto" onClick={()=>window.location.reload()}>Reload kitchen</button></div></div>}</GraphicsBoundary>;
}
