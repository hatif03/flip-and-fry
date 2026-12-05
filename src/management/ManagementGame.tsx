import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { hasRoom } from './tiers';
import { Camera, Flag, Sprout, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Building2, Check, ChefHat, CircleHelp, Hammer, Maximize2, Minus, Move, Music2, Pause, Play, Plus, RotateCw, Settings2, ThumbsUp, Trash2, Users, UtensilsCrossed, Volume2, VolumeX, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from '@/components/game/toast';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/game/dialog';
import { Switch } from '@/components/game/controls';
import { cn } from '@/lib/utils';
import { Mixer } from '@/audio/mixer';
import { cues } from '@/audio/cues';
import { restaurant, type Speed } from './engine';
import { placementError, startSpot } from './layout';
import { CATALOG, buyPrice, isCozy, shiftLength, width, type Furniture, type FurnitureKind, type Point } from './types';
import { GoalsPanel, MenuPanel, MoneyPanel, StreetPanel, TeamPanel, SmallButton, type Panel } from './Panels';
import { InteriorsPanel } from './InteriorsPanel';
import { money } from './format';
import { DailyReport } from './DailyReport';
import { PlacementReadout } from './PlacementReadout';
import { CashRegister } from './CashRegister';
import { CITY_DISTRICTS, type CityDistrict } from './city-map';
import { BusinessUpdates } from './BusinessUpdates';
import { CapitalWarningBanner } from './CapitalWarningBanner';
import { getCapitalWarning } from './capital-warning';
import { BulletinReader } from './BulletinReader';
import { WeatherReadout, WeatherSettings } from './WeatherSettings';
import { KitchenPostCard } from './KitchenPostCard';
import { HelpingBanner } from './CoopPanel';
import { DailyBar, RedditLayer, ShiftPicker, hintLine } from './RedditLayer';
import { Pass } from './Pass';
import { TonightBar } from './TonightBar';
import { NoticeBanner } from './NoticeBanner';
import { Garden, countdown } from './Garden';
import { CROPS } from './crops';
import { cue } from '@/audio/cues';
import { TasksStrip } from './TasksStrip';
import { HELP, ONE_LINE } from './help-content';
import { Coach, guideOn, ladderCtx, prefs, tourReplay } from './Coach';
import { unlocked, writeShowAll, type Feature } from './ladder';
import { badgesFor } from './badges';

import type { WeatherKind, WeatherMode } from './weather';
const RestaurantScene = lazy(() => import('./RestaurantScene'));
const nameSchema = z.object({ name: z.string().trim().min(1, 'Give your restaurant a name.').max(28, 'Keep it under 29 characters.').regex(/^[\p{L}\p{N} ']+$/u, 'Use letters, numbers, spaces and apostrophes.') });
const tabs = [{ id: 'build', label: 'Build', Icon: Hammer }, { id: 'garden', label: 'Garden', Icon: Sprout }, { id: 'team', label: 'Team', Icon: Users }, { id: 'menu', label: 'Menu', Icon: UtensilsCrossed }, { id: 'goals', label: 'Goals', Icon: Flag }] as const;
const panelNames: Record<Panel, string> = { build: 'Interiors', garden: 'The rooftop garden', team: 'Your little team', menu: 'Made with love', goals: 'Your goals', money: 'The owner’s books', street: 'Your street' };

/** The restaurant-owner entry point. Legacy arcade controls are intentionally not mounted. */
export default function ManagementGame({ onTestKitchen }: { onTestKitchen?: () => void } = {}) {
  useSyncExternalStore(restaurant.subscribe, restaurant.getSnapshot);
  const state = restaurant.state, paused = restaurant.paused;
  const [panel, setPanel] = useState<Panel | null>(null), [draft, setDraft] = useState<Furniture | null>(null), [selected, setSelected] = useState<number | null>(null);
  // P13: which floor the scene shows, once there is a staircase.
  const [floor, setFloor] = useState<0 | 1>(0), hasStairs = state.furniture.some(f => f.kind === 'stairs');
  const [zoom, setZoom] = useState<number>(1), [angle, setAngle] = useState<number>(0), [settings, setSettings] = useState<boolean>(false), [help, setHelp] = useState<boolean>(false), [resetConfirm, setResetConfirm] = useState<boolean>(false);
  const [reportDay, setReportDay] = useState<number | null>(null);
  const [focusChallenges, setFocusChallenges] = useState<boolean>(false);
  const [cityView, setCityView] = useState<boolean>(false), [camera, setCamera] = useState<boolean>(false), [farm, setFarm] = useState<boolean>(false);
  const [cityDistrict, setCityDistrict] = useState<CityDistrict>('city');
  const [trafficAudio, setTrafficAudio] = useState<boolean>(true);
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('auto');
  const [weatherKind, setWeatherKind] = useState<WeatherKind>('sunset');
  const reportIndex = state.history.findIndex(report => report.day === reportDay);
  const displayedReport = state.history[reportIndex];
  const mixer = useRef<Mixer | null>(null);
  const action = useCallback((error: string | null) => { if (error) toast.error(error); }, []);
  const form = useForm<z.infer<typeof nameSchema>>({ resolver: zodResolver(nameSchema), defaultValues: { name: state.name } });
  const editable = state.phase === 'planning';
  /** The unlock ladder: which systems this player sees yet (everything in the browser game, after a skipped tour, or with Show everything). */
  const ladder = ladderCtx();
  const peeked = restaurant.remote?.world?.peek?.(), badges = state.phase === 'planning' ? badgesFor(state, peeked?.view, Date.now() + (peeked?.offset ?? 0)) : { goals: false, garden: false };
  /** While the doors are open on Reddit the floor is what you watch: the management tabs fold away and a thin control bar stays. */
  const dockCollapsed = Boolean(restaurant.remote) && state.phase === 'service';
  const selectedItem = state.furniture.find(item => item.id === selected);
  const kitchenOn = Boolean(onTestKitchen) && unlocked('kitchen', state.history.length, ladder);
  const error = draft ? placementError(state, draft) : null;
  const purchaseBalance = draft?.id === -1 ? state.cash - buyPrice(state, draft.kind) : null;
  const openingReserve = restaurant.operatingCost() + 30;
  // On Reddit the night bar shows the bills and the bank's notice covers losses; this banner's renovation button is a browser-game action.
  const capitalWarning = restaurant.catchingUp || restaurant.remote ? null : getCapitalWarning(state, restaurant.operatingCost());
  const showInspector = Boolean(draft || selectedItem && editable);
  // A panel or the placement bar covers part of the scene. The canvas keeps its size; the camera frames the room in what is left and glides there.
  const sceneRef = useRef<HTMLDivElement>(null), dockCollapsedRef = useRef(false); dockCollapsedRef.current = dockCollapsed;
  const [cover, setCover] = useState<{ bottom: number; right: number; left: number; top: number }>({ bottom: 0, right: 0, left: 0, top: 0 });
  useLayoutEffect(() => {
    const scene = sceneRef.current, workspace = scene?.parentElement; if (!scene || !workspace) return;
    // The pass grows and shrinks with the jobs on it; the camera keeps the largest height it has had this service, so the room does not breathe.
    let passMax = 0;
    const measure = () => {
      const box = scene.getBoundingClientRect(), covers = Array.from(workspace.querySelectorAll<HTMLElement>('[data-cover]'));
      const desktop = window.matchMedia('(min-width: 1024px)').matches, left = 0;
      let bottom = 0, right = 0, top = 0;
      for (const el of covers) {
        const r = el.getBoundingClientRect();
        // A bar across the top counts only when it spans most of the scene (the desktop modal, a phone): there the room sat behind it.
        if (el.dataset.cover === 'top') { if (r.width * 2 > box.width) top = Math.max(top, Math.round(r.bottom - box.top)); continue; }
        if (el.dataset.cover === 'panel' && desktop) right = Math.max(right, Math.round(box.right - r.left + 8));
        else if (el.dataset.cover === 'pass') { passMax = Math.max(passMax, Math.round(box.bottom - r.top + 8)); bottom = Math.max(bottom, passMax); }
        else bottom = Math.max(bottom, Math.round(box.bottom - r.top + 8));
      }
      if (!covers.some(el => el.dataset.cover === 'pass')) passMax = 0;
      const next = { bottom: Math.max(0, bottom), right: Math.max(0, right), left, top };
      setCover(c => c.bottom === next.bottom && c.right === next.right && c.left === next.left && c.top === next.top ? c : next);
    };
    measure();
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    watch?.observe(workspace); workspace.querySelectorAll('[data-cover]').forEach(el => watch?.observe(el));
    window.addEventListener('resize', measure);
    return () => { watch?.disconnect(); window.removeEventListener('resize', measure); };
  }, [panel, showInspector, Boolean(capitalWarning), state.phase, dockCollapsed]);
  useEffect(() => {
    const visibility = () => { if (document.hidden) restaurant.suspend(); else void restaurant.resume(); };
    const save = () => restaurant.suspend();
    const restore = () => { if (!document.hidden) void restaurant.resume(); };
    void restaurant.resume();
    document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', save); window.addEventListener('pageshow', restore);
    return () => { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', save); window.removeEventListener('pageshow', restore); restaurant.suspend(); };
  }, []);
  // The soundtrack is made while it plays. It starts only after the first tap, stops when the tab is hidden, and follows the one speaker switch.
  useEffect(() => {
    const m = new Mixer(); mixer.current = m; cues.listener = (name, n) => m.cue(name, n);
    const unlock = (): void => m.unlock(), visibility = (): void => m.setHidden(document.hidden);
    document.addEventListener('pointerdown', unlock); document.addEventListener('keydown', unlock); document.addEventListener('visibilitychange', visibility); visibility();
    return () => { document.removeEventListener('pointerdown', unlock); document.removeEventListener('keydown', unlock); document.removeEventListener('visibilitychange', visibility); m.dispose(); mixer.current = null; cues.listener = null; };
  }, []);
  useEffect(() => { mixer.current?.set({ music: state.music, weather: weatherKind, service: state.phase === 'service', paused }); }, [state.music, weatherKind, state.phase, paused]);
  // After the first night the card sends you to the shop with your cash; the card sets this and the screen takes it.
  useEffect(() => { if (restaurant.nextPanel && restaurant.state.phase === 'planning') { setPanel(restaurant.nextPanel); setDraft(null); setSelected(null); restaurant.nextPanel = null; } });
  // A new owner's first service is lunch, always: a minute of play, not two and a half.
  useEffect(() => { if (restaurant.remote && restaurant.state.phase === 'planning' && restaurant.state.history.length === 0 && restaurant.state.shift !== 'lunch') restaurant.setShift('lunch'); });
  // The farm view is for between services; the doors opening brings the camera home.
  useEffect(() => { if (state.phase === 'service') setFarm(false); }, [state.phase]);
  const farmView = Boolean(restaurant.remote?.world) && (farm || panel === 'garden') && state.phase !== 'service';
  /** Tap a bed on the farm: harvest it if it is ready, water it if it is growing, or choose a seed if it is empty. */
  const tapBed = useCallback(async (index: number): Promise<void> => {
    const world = restaurant.remote?.world, seen = world?.peek?.(); if (!world || !seen) return;
    if (restaurant.state.phase !== 'planning') { toast('The farm waits until the doors are shut.'); return; }
    const plot = seen.view.plots[index]; if (!plot) { toast('That bed opens at a higher level.'); return; }
    const now = Date.now() + seen.offset;
    if (!plot.crop) { setPanel('garden'); return; }
    if (now >= plot.readyAt) { const r = await world.act('harvest', { plot: index }); if ('error' in r) toast.error(r.error); else { toast.success('Harvested into the pantry.'); cue('pop'); } return; }
    if (!plot.watered) { const r = await world.act('water', { plot: index }); if ('error' in r) toast.error(r.error); else { toast.success(`${CROPS[plot.crop].name} watered.`); cue('plop'); } return; }
    toast(`${CROPS[plot.crop].name}: ready in ${countdown(plot.readyAt - now)}`);
  }, []);
  const rotateDraft = useCallback(() => setDraft(current => current ? { ...current, rotation: (current.rotation + 1) % 4 } : null), []);
  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (restaurant.catchingUp) return;
      if ((event.target as HTMLElement)?.closest('input,textarea,select,[role="dialog"]')) return;
      if (event.key === 'Escape') { setDraft(null); setSelected(null); setPanel(null); }
      if (draft && event.key.toLowerCase() === 'r') rotateDraft();
      const directions: Record<string, Point> = { ArrowUp: { x: 0, z: -1 }, ArrowDown: { x: 0, z: 1 }, ArrowLeft: { x: -1, z: 0 }, ArrowRight: { x: 1, z: 0 } };
      const d = directions[event.key]; if (draft && d) { event.preventDefault(); setDraft(current => current ? { ...current, x: Math.max(0, Math.min(width(restaurant.state) - 1, current.x + d.x)), z: Math.max(0, Math.min(9, current.z + d.z)) } : null); }
      if (!draft && event.code === 'Space' && restaurant.state.phase === 'service' && !(event.target as HTMLElement)?.closest('button')) { event.preventDefault(); restaurant.pause(!restaurant.paused); }
    };
    window.addEventListener('keydown', keyboard); return () => window.removeEventListener('keydown', keyboard);
  }, [draft, rotateDraft]);
  const choose = (kind: FurnitureKind) => {
    if (state.phase !== 'planning' || state.cash < buyPrice(state, kind)) return;
    setDraft(startSpot(state, kind)); setSelected(null); setPanel(null); restaurant.welcome();
  };
  const onTile = useCallback((point: Point) => setDraft(current => current ? { ...current, ...point } : null), []);
  const onSelect = useCallback((id: number) => { if (restaurant.state.phase === 'planning') { setSelected(id); setPanel(null); } }, []);
  const confirm = () => { if (!draft) return; const result = restaurant.place(draft); action(result); if (!result) { setDraft(null); setSelected(null); toast.success(draft.id === -1 ? `${CATALOG[draft.kind].name} placed · ${money(buyPrice(state, draft.kind))} paid.` : 'Furniture moved. No charge.'); } };
  const open = async () => { const result = restaurant.remote ? await restaurant.remote.open() : restaurant.open(); action(result); if (!result) { setPanel(null); setDraft(null); setSelected(null); restaurant.welcome(); } };
  const togglePanel = (next: Panel) => { setFocusChallenges(false); setPanel(current => current === next ? null : next); setDraft(null); setSelected(null); };
  const pauseForDialog = (type: 'settings' | 'help') => { if (type === 'settings') { form.reset({ name: state.name }); setSettings(true); } else setHelp(true); };
  const hour = state.shift === 'lunch' ? Math.min(14, 12 + state.elapsed / shiftLength(state) * 2) : Math.min(22, 17 + state.elapsed / shiftLength(state) * 5), clock = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
  return <><main inert={restaurant.catchingUp} className="fixed inset-0 overflow-hidden bg-[#eac099] text-ink">
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-2 sm:p-3">
      <div className="hud-plate pointer-events-auto flex min-w-0 items-center gap-2 py-1 pl-1 pr-3">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-teal text-paper"><ChefHat size={19} /></span>
        <div className="min-w-0"><h1 className="truncate font-display text-base leading-tight sm:text-lg">{state.name}</h1><p className="whitespace-nowrap text-[11px] font-extrabold leading-tight text-ink/60">Day {state.day} · {editable ? (state.shift === 'lunch' ? '12:00' : '17:00') : clock}<span className="sm:hidden"> · ★ {state.reputation.toFixed(1)}</span></p></div>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button type="button" aria-label={`Money: ${money(state.cash)}. Open the books`} title="Open the books" className="hud-pill pointer-events-auto pl-1 hover:brightness-110" onClick={() => togglePanel('money')}><CashRegister /></button>
        <div className="hud-pill pointer-events-auto ml-1.5 max-sm:hidden" title="Reputation: how often guests come" aria-label={`Reputation ${state.reputation.toFixed(1)} of 5`}><span aria-hidden className="hud-pill-icon"><ThumbsUp size={16} strokeWidth={2.5} /></span><span aria-hidden>{state.reputation.toFixed(1)}</span></div>
        <button type="button" className="hud-icon pointer-events-auto" aria-label="How to play" onClick={() => pauseForDialog('help')}><CircleHelp size={19} strokeWidth={2.5} /></button>
        <button type="button" className="hud-icon pointer-events-auto" aria-label="Restaurant settings" onClick={() => pauseForDialog('settings')}><Settings2 size={19} strokeWidth={2.5} /></button>
      </div>
    </header>
    <div data-testid="management-workspace" className="absolute inset-0">
    <div ref={sceneRef} className="absolute inset-0" data-testid="restaurant-scene"><div data-testid="scene-frame" aria-hidden className="pointer-events-none absolute" style={{ left: cover.left, right: cover.right, bottom: cover.bottom, top: cover.top }} /><Suspense fallback={<div className="grid h-full place-items-center font-display text-xl">Setting the tables…</div>}><RestaurantScene floor={hasStairs ? floor : 0} state={state} draft={draft} building={Boolean(editable && (panel === 'build' || draft || selectedItem))} selected={selected} onTile={onTile} onSelect={onSelect} zoom={zoom} angle={angle} cityView={cityView} cityDistrict={cityDistrict} trafficAudio={trafficAudio} weatherMode={restaurant.remote?.today ? restaurant.remote.today.headline.weather : weatherMode} cover={cover} garden={farmView} onBed={tapBed} onWeatherChange={setWeatherKind} /></Suspense></div>
    <div className="pointer-events-none absolute left-2 top-[60px] z-10 flex w-[min(480px,calc(100%-16px))] flex-col items-start gap-1.5 sm:left-3 sm:top-[66px]">
      {state.phase === 'service' ? <><TonightBar /><div role="group" aria-label="Service speed" className="hud-segment pointer-events-auto"><button type="button" className={cn(restaurant.paused && 'bg-gold')} aria-label={restaurant.paused ? 'Resume service' : 'Pause service'} onClick={() => restaurant.pause(!restaurant.paused)}>{restaurant.paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}</button>{speedsFor(state.history.length, Boolean(restaurant.remote)).map(speed => <button type="button" key={speed} aria-label={`${speed === .5 ? 'Half' : `${speed}x`} speed`} aria-pressed={!restaurant.paused && restaurant.speed === speed} onClick={() => restaurant.setSpeed(speed)} className="font-display !text-sm">{speed === .5 ? '½' : speed}×</button>)}</div></> : restaurant.remote && <DailyBar />}
      {!panel && <div className="flex max-w-full flex-wrap gap-1.5">{restaurant.remote && unlocked('garden', state.history.length, ladder) && <TasksStrip kitchen={kitchenOn} onOpen={key => { if (key === 'gig') { onTestKitchen?.(); return; } setFocusChallenges(false); setPanel(key === 'round' ? 'goals' : 'garden'); }} />}{!showInspector && !dockCollapsed && !cityView && <BusinessUpdates onReport={setReportDay} onChallenges={() => { setFocusChallenges(true); setPanel('goals'); }} />}</div>}
      <NoticeBanner />{restaurant.remote && <KitchenPostCard />}{restaurant.remote && <HelpingBanner />}{capitalWarning && <div data-cover="top" className="w-full"><CapitalWarningBanner warning={capitalWarning} paused={paused} onClose={() => restaurant.closeEarly()} onResume={() => restaurant.pause(false)} onLedger={() => { setFocusChallenges(false); setDraft(null); setSelected(null); setPanel('money'); }} /></div>}
    </div>
    {!capitalWarning && !panel && !showInspector && !cityView && !(restaurant.remote && state.history.length > 0 && state.phase === 'planning') && <Hint onBuild={() => { restaurant.welcome(); setPanel('build'); }} />}
    <Coach building={panel === 'build'} drafting={Boolean(draft)} cozyDraft={draft?.kind === 'table' && !placementError(state, draft) && isCozy(state.furniture, draft)} hidden={settings || help} />
    <div className={cn('absolute right-2 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-1.5 sm:right-3', panel && 'lg:right-[360px]')}><CameraButton label={camera ? 'Hide camera controls' : 'Camera controls'} onClick={() => setCamera(v => !v)} className="sm:hidden"><Camera size={18} /></CameraButton>{hasStairs && <CameraButton label={floor ? 'Show the ground floor' : 'Show the second floor'} onClick={() => setFloor(f => f ? 0 : 1)}><span className="text-xs font-extrabold">{floor ? 'F2' : 'F1'}</span></CameraButton>}<CameraButton label="Zoom in" className={camera ? '' : 'max-sm:hidden'} onClick={() => setZoom(z => Math.min(1.8, z + .15))}><Plus size={18} /></CameraButton><CameraButton label="Zoom out" className={camera ? '' : 'max-sm:hidden'} onClick={() => setZoom(z => Math.max(.7, z - .15))}><Minus size={18} /></CameraButton><CameraButton label="Rotate view" className={camera ? '' : 'max-sm:hidden'} onClick={() => setAngle(a => (a + 1) % 4)}><RotateCw size={18} /></CameraButton><CameraButton label="Reset view" className={camera ? '' : 'max-sm:hidden'} onClick={() => { setZoom(1); setAngle(0); setCityView(false); }}><Maximize2 size={17} /></CameraButton>{restaurant.remote?.world && state.phase !== 'service' && <CameraButton label={farmView ? 'Restaurant view' : 'Farm view'} className={camera ? '' : 'max-sm:hidden'} onClick={() => { setFarm(v => !v); setCityView(false); setPanel(p => p === 'garden' ? null : p); setZoom(1); }}><Sprout size={18} /></CameraButton>}<CameraButton label={cityView ? 'Restaurant view' : 'Neighborhood view'} className={camera ? '' : 'max-sm:hidden'} onClick={() => { setCityView(value => !value); setZoom(1); }}><Building2 size={18} /></CameraButton>{cityView && !panel && !showInspector && state.phase !== 'report' && <BulletinReader />}{cityView && restaurant.remote && unlocked('street', state.history.length, ladder) && !panel && !showInspector && <CameraButton label="Your street: neighbors, visits, cooking together" onClick={() => togglePanel('street')}><Users size={18} /></CameraButton>}</div>
    {cityView && !panel && !showInspector && <nav aria-label="City districts" className="hud-segment pointer-events-auto absolute bottom-[92px] left-1/2 z-20 max-w-[calc(100%-16px)] -translate-x-1/2 overflow-x-auto sm:bottom-[96px]">{CITY_DISTRICTS.map(({ id, label }) => <button type="button" key={id} aria-pressed={cityDistrict === id} onClick={() => { setCityDistrict(id); setZoom(1); }} className="shrink-0 !min-h-11 sm:!min-h-9">{label}</button>)}</nav>}
    {panel && <aside aria-label={panelNames[panel]} data-cover="panel" data-wrapped-dock={(state.phase === 'service' && !dockCollapsed) || undefined} style={capitalWarning && cover.top ? { maxHeight: `calc(100% - ${cover.top + 160}px)` } : undefined} className={cn('paper absolute inset-x-2 z-20 flex h-[288px] flex-col overflow-hidden sm:bottom-[96px] lg:inset-x-auto lg:right-3 lg:top-[62px] lg:h-auto lg:w-[340px]', state.phase === 'service' ? 'bottom-[92px]' : 'bottom-[148px]', panel === 'build' && 'h-[min(372px,calc(100svh-200px))]', (panel === 'goals' || panel === 'money') && 'h-[min(440px,calc(100svh-214px))] sm:h-[min(440px,calc(100svh-180px))]', capitalWarning && 'lg:!max-h-none')}><div className="flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-ink/10 py-2 pl-4 pr-2"><h2 className="font-display text-xl leading-tight">{panelNames[panel]}</h2><button type="button" aria-label="Close panel" onClick={() => setPanel(null)} className="hud-icon size-11 sm:size-9"><X size={17} strokeWidth={3} /></button></div><div className="min-h-0 overflow-y-auto overscroll-contain p-4">{panel === 'build' ? <InteriorsPanel state={state} choose={choose} inspect={onSelect} action={action} /> : panel === 'garden' ? <Garden /> : panel === 'team' ? <TeamPanel state={state} action={action} /> : panel === 'menu' ? <MenuPanel state={state} action={action} /> : panel === 'goals' ? <GoalsPanel state={state} action={action} focusChallenges={focusChallenges} onStreet={unlocked('street', state.history.length, ladder) ? () => setPanel('street') : undefined} /> : panel === 'money' ? <MoneyPanel state={state} action={action} onReport={setReportDay} /> : <StreetPanel state={state} />}</div></aside>}
    {showInspector && <section aria-label="Furniture placement" data-cover="inspector" className={cn('paper absolute inset-x-2 bottom-[92px] z-20 mx-auto max-w-[650px] p-3 sm:bottom-[96px] sm:p-4', capitalWarning && 'max-h-[calc(100%-178px)] overflow-y-auto sm:max-h-[calc(100%-120px)]')}>
      {draft ? <><div className="flex items-center gap-3"><div className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-teal/10 sm:flex"><Hammer /></div><div className="min-w-0 flex-1"><h2 className="text-lg">{draft.id === -1 ? 'Place' : 'Move'} {CATALOG[draft.kind].name.toLowerCase()} <span className="text-sm text-teal">{draft.id === -1 ? money(buyPrice(state, draft.kind)) : 'Free'}</span></h2><p role="status" className={cn('text-xs', error ? 'text-tomato' : 'text-ink/60')}>{error ?? 'Tap a grid cell to snap. Gold rings need a clear aisle.'}</p></div><button aria-label="Cancel placement" className="grid size-11 shrink-0 place-items-center" onClick={() => setDraft(null)}><X size={18} /></button></div>{purchaseBalance !== null && <div data-testid="purchase-budget" className={cn('mt-2 flex flex-wrap justify-between gap-x-3 text-[10px] font-bold sm:text-xs', purchaseBalance < openingReserve ? 'text-tomato' : 'text-teal')}><span>After purchase: {money(purchaseBalance)}</span><span>{purchaseBalance < openingReserve ? 'Below opening reserve · ' : 'Keep '}{money(openingReserve)} to reopen</span></div>}<PlacementReadout item={draft} error={error} /><div className="mt-2 flex flex-wrap items-center gap-1.5"><div className="flex gap-0.5">{[{ Icon: ArrowLeft, x: -1, z: 0, label: 'left' }, { Icon: ArrowUp, x: 0, z: -1, label: 'back' }, { Icon: ArrowDown, x: 0, z: 1, label: 'forward' }, { Icon: ArrowRight, x: 1, z: 0, label: 'right' }].map(({ Icon, x, z, label }) => <button key={label} aria-label={`Move furniture ${label}`} className="grid size-11 place-items-center rounded-lg bg-ink/5" onClick={() => onTile({ x: Math.max(0, Math.min(width(state) - 1, draft.x + x)), z: Math.max(0, Math.min(9, draft.z + z)) })}><Icon size={17} /></button>)}</div><SmallButton className="min-w-11" onClick={rotateDraft} label="Rotate furniture"><RotateCw size={17} /><span className="hidden sm:inline">Rotate</span></SmallButton><button data-tour="confirm" className="ml-auto flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal px-4 text-sm font-extrabold text-paper disabled:opacity-40" disabled={Boolean(error) || draft.id === -1 && state.cash < buyPrice(state, draft.kind)} onClick={confirm}><Check size={17} />Confirm</button></div></>
      : selectedItem && <div className="flex flex-wrap items-center gap-2"><div className="mr-auto"><h2 className="text-lg">{CATALOG[selectedItem.kind].name}</h2><p className="max-w-[270px] text-xs text-ink/60">{CATALOG[selectedItem.kind].description}</p></div><SmallButton onClick={() => { setDraft({ ...selectedItem }); setSelected(null); }}><Move size={16} />Move</SmallButton><SmallButton onClick={() => action(restaurant.place({ ...selectedItem, rotation: (selectedItem.rotation + 1) % 4 }))} label="Rotate selected furniture"><RotateCw size={16} /></SmallButton>{selectedItem.kind === 'table' && hasRoom(state, 'private') && <SmallButton label={state.privateTables?.includes(selectedItem.id) ? 'Make it an ordinary table' : 'Make it a VIP table'} onClick={() => action(restaurant.setPrivate(selectedItem.id, !state.privateTables?.includes(selectedItem.id)))}>{state.privateTables?.includes(selectedItem.id) ? '♛ VIP' : '♛'}</SmallButton>}<SmallButton label={`Sell ${CATALOG[selectedItem.kind].name} for ${money(Math.floor(CATALOG[selectedItem.kind].price * .7))}`} onClick={() => { const result = restaurant.sell(selectedItem.id); action(result); if (!result) setSelected(null); }}><Trash2 size={16} />{money(Math.floor(CATALOG[selectedItem.kind].price * .7))}</SmallButton><button className="grid size-11 place-items-center" aria-label="Deselect furniture" onClick={() => setSelected(null)}><X size={17} /></button></div>}
    </section>}
    <div className={cn('pointer-events-none absolute inset-x-2 z-20 flex justify-center', dockCollapsed ? 'bottom-4' : 'bottom-[92px] sm:bottom-[96px]')}><div className="pointer-events-auto w-full max-w-[1100px]"><Pass /></div></div>
    {!dockCollapsed && <nav aria-label="Restaurant management" data-cover="dock" className="pointer-events-auto absolute inset-x-2 bottom-5 z-30 flex justify-between gap-1 sm:inset-x-auto sm:bottom-6 sm:left-3 sm:justify-start sm:gap-2">{tabs.filter(t => (t.id !== 'garden' || restaurant.remote?.world) && unlocked(t.id as Feature, state.history.length, ladder)).map(({ id, label, Icon }) => <button type="button" key={id} data-tour={`tab-${id}`} aria-pressed={panel === id} onClick={() => togglePanel(id)} className="group relative flex w-14 flex-col items-center gap-1"><span aria-hidden className="hud-icon size-11 group-aria-pressed:bg-gold"><Icon size={20} strokeWidth={2.4} /></span><span className="hud-label">{label}</span>{(badges as Record<string, boolean>)[id] && panel !== id && <span aria-hidden title="Something is ready here" className="absolute right-1 top-0 size-3.5 rounded-full border-2 border-ink bg-tomato" />}</button>)}</nav>}
    {state.phase !== 'service' && !showInspector && <div className={cn('pointer-events-none absolute bottom-[92px] right-2 z-30 flex flex-col items-end gap-2 sm:bottom-6 sm:right-3', cityView && 'max-sm:hidden')}>
      {!capitalWarning && !panel && !cityView && <ShiftPicker />}
      <div className="pointer-events-auto flex items-end gap-2">
        {kitchenOn && <button type="button" data-tour="kitchen" aria-label="Test Kitchen: cook by hand, any time the doors are closed" onClick={onTestKitchen} className="group flex w-14 flex-col items-center gap-1"><span aria-hidden className="hud-icon size-12 bg-gold sm:size-12"><ChefHat size={22} strokeWidth={2.4} /></span><span className="hud-label">Kitchen</span></button>}
        <button type="button" data-tour="open" aria-label={state.phase === 'report' ? 'Plan next day' : 'Open restaurant'} className="hud-cta h-12 whitespace-nowrap sm:h-14 sm:px-6" onClick={state.phase === 'report' ? () => restaurant.nextDay() : open}><Play size={20} fill="currentColor" aria-hidden />{state.phase === 'report' ? 'Plan next day' : 'Open'}<span className="font-body text-xs font-extrabold opacity-85">Day {state.phase === 'report' ? state.day + 1 : state.day}</span></button>
      </div>
    </div>}
    <p className={cn('hud-label pointer-events-none absolute inset-x-0 bottom-1 z-30 justify-center gap-1 !text-[10px]', panel ? 'hidden sm:flex' : 'flex')}><span className="max-sm:hidden"><WeatherReadout kind={weatherKind} /></span><span className={cn('mt-px size-1.5 rounded-full', restaurant.saveFailed ? 'bg-tomato' : 'bg-[#8fd18f]')} /><span>{restaurant.saveFailed ? 'Not saved' : restaurant.remote ? 'Saved on Reddit' : 'Saved on this device'}</span></p>
    {restaurant.saveFailed && <button onClick={() => { const saved = restaurant.save(true); restaurant.notify(); if (!saved) toast.error('Storage is unavailable. Keep this tab open to retain progress.'); }} className="absolute left-1/2 top-[126px] z-40 max-w-[90%] -translate-x-1/2 rounded-xl bg-tomato px-4 py-2 text-xs font-bold text-white shadow-lg">{restaurant.loadWarning || 'Progress is only in this session.'} Tap to retry saving.</button>}
    </div>
    <Dialog open={settings && !restaurant.catchingUp} onOpenChange={setSettings}><DialogContent className="max-h-[85svh] w-[calc(100%-24px)] overflow-y-auto rounded-3xl border-paper bg-paper p-6 text-ink"><DialogTitle className="font-display text-3xl">Your restaurant</DialogTitle><DialogDescription>{restaurant.remote ? 'Your team keeps working while the doors are open. Use Pause if you want to stop service.' : 'Your team keeps working. Use Pause if you want to stop service, including offline progress.'}</DialogDescription><form onSubmit={form.handleSubmit(values => { restaurant.rename(values.name); toast.success('A lovely name.'); })} className="space-y-2"><label htmlFor="restaurant-name" className="text-sm font-extrabold">Restaurant name</label><div className="flex gap-2"><input id="restaurant-name" {...form.register('name')} className="min-h-11 min-w-0 flex-1 rounded-xl border border-ink/20 bg-white/50 px-3" /><SmallButton onClick={() => void form.handleSubmit(values => { restaurant.rename(values.name); toast.success('Restaurant renamed.'); })()}>Save</SmallButton></div>{form.formState.errors.name && <p className="text-xs text-tomato">{form.formState.errors.name.message}</p>}</form><div className="rounded-xl bg-teal/5 p-3 text-xs leading-relaxed text-ink/65"><p className="font-extrabold text-teal">{restaurant.remote ? 'One service a night · saved on Reddit' : 'Continuous days · saved locally'}</p>{restaurant.remote ? <><p className="mt-1">Open the doors once a day for the neighborhood’s headline. Your restaurant, staff and cash are saved on Reddit, so you can come back from any device. Watching at 2× or 3× never changes your score.</p><p className="mt-2">The latest 20 nightly receipts are in the books: tap your cash.</p></> : <><p className="mt-1">Your team works at 1× while you are away. On return, we calculate service and costs, then save the results. Pause stops offline progress. Renovation or insufficient funds holds the next opening.</p><p className="mt-2">Saved in this browser, not the cloud. Clearing site data removes this restaurant. The latest 20 daily receipts are in the books: tap your cash.</p></>}</div>{restaurant.remote ? <p className="rounded-xl bg-teal/5 p-3 text-xs text-ink/65">Today’s weather comes from the neighborhood headline: it changes how guests walk, tip and wait.</p> : <WeatherSettings mode={weatherMode} onChange={setWeatherMode} />}<div className="flex items-center justify-between rounded-xl bg-teal/5 p-3"><span className="flex items-center gap-2 text-sm font-bold">{state.music ? <Music2 size={19} /> : <VolumeX size={19} />}Rooftop soundtrack</span><Switch checked={state.music} onCheckedChange={value => restaurant.setMusic(value)} aria-label="Rooftop soundtrack" /></div>{restaurant.remote?.tour && <label htmlFor="show-all" className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-teal/5 p-3"><span><span className="block text-sm font-bold">Show everything</span><span id="show-all-hint" className="mt-1 block text-xs text-ink/60">New owners see each part of the game as it becomes useful. Turn this on to see it all now.</span></span><Switch id="show-all" checked={prefs.showAll} onCheckedChange={on => { prefs.showAll = on; writeShowAll(on); restaurant.notify(); }} aria-label="Show everything" aria-describedby="show-all-hint" className="shrink-0" /></label>}<label htmlFor="city-traffic" className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-teal/5 p-3"><span><span className="flex items-center gap-2 text-sm font-bold">{trafficAudio ? <Volume2 size={19} /> : <VolumeX size={19} />}City traffic</span><span id="traffic-audio-hint" className="mt-1 block text-xs text-ink/60">Soft engines & occasional horns · this visit</span></span><Switch id="city-traffic" checked={trafficAudio} onCheckedChange={setTrafficAudio} aria-label="City traffic" aria-describedby="traffic-audio-hint" className="shrink-0" /></label><SmallButton onClick={() => { setSettings(false); setHelp(true); }}><CircleHelp size={17} />How to play</SmallButton><p className="text-xs leading-relaxed text-ink/60">{restaurant.remote ? 'Saved automatically on Reddit. Reduced-motion preferences are respected.' : 'Saved automatically in this browser. No account or internet connection is needed for progress after assets load. Clearing browser data removes this save. Reduced-motion preferences are respected.'}</p>{state.phase === 'service' && !restaurant.remote && <SmallButton onClick={() => { restaurant.closeEarly(); restaurant.pause(false); setSettings(false); }}>Stop new arrivals & finish service</SmallButton>}{!restaurant.remote && <div className="border-t border-ink/10 pt-4">{resetConfirm ? <><p className="mb-3 text-sm">Replace this restaurant and its progress? Your old arcade records will not be touched.</p><div className="flex gap-2"><SmallButton className="bg-tomato text-white" onClick={() => { restaurant.reset(); setResetConfirm(false); setSettings(false); setPanel(null); setSelected(null); setDraft(null); }}>Yes, start fresh</SmallButton><SmallButton onClick={() => setResetConfirm(false)}>Keep my restaurant</SmallButton></div></> : <button className="min-h-11 text-sm font-extrabold text-tomato" onClick={() => setResetConfirm(true)}>Start a new restaurant</button>}</div>}</DialogContent></Dialog>
    <Dialog open={help && !restaurant.catchingUp} onOpenChange={setHelp}><DialogContent className="max-h-[85svh] w-[calc(100%-24px)] overflow-y-auto rounded-3xl border-paper bg-paper p-6">{restaurant.remote ? <RedditHelp onClose={() => setHelp(false)} /> : <><DialogTitle className="font-display text-3xl">Be the owner.</DialogTitle><DialogDescription>Less running around. More making it your own.</DialogDescription>{[{ title: '1. Make room for good food', text: 'Build opens Interiors. Shop for tables with two chairs, plants, lanterns and screens using your register cash. In your room lets you select, move or sell existing pieces. You only pay after Confirm; moves are free and sales return 70%. Keep the shown opening reserve for your next service. The grid appears when building or rearranging. Tap a cell to snap furniture into place; dotted gold guides help align rows. Teal outlines fit, red outlines are blocked. Gold rings need a clear aisle. Rotate if needed, then Confirm.', Icon: Hammer }, { title: '2. Put your team to work', text: 'Chefs prepare orders. Servers carry dishes and clear tables. Add equipment before hiring more chefs; train staff for faster service.', Icon: Users }, { title: '3. Open, learn, grow', text: 'Days continue automatically, with a receipt in the books (tap your cash) after each service. A day lasts about 2½ minutes at 1×, plus time for remaining guests. Use Close for renovation in Build to make changes. Away time runs at 1× when you return; Pause stops it. All progress is saved in this browser. Watch the bars above your guests: teal means comfortable, gold means growing impatient, and red means urgent. Serving a meal restores satisfaction. Set prices, watch costs and reinvest your profit. Daily challenges in Goals refresh each service day; gold-star guests and paid meals count toward automatic cash bonuses, including offline.', Icon: TrendingIcon }].map(({ title, text, Icon }) => <div key={title} className="flex gap-3 rounded-2xl bg-teal/5 p-4"><Icon className="mt-1 size-6 shrink-0 text-teal" /><div><h3 className="text-lg">{title}</h3><p className="mt-1 text-sm leading-relaxed text-ink/65">{text}</p></div></div>)}<p className="text-xs text-ink/55">Desktop: R rotates placement, arrow keys move it, Escape cancels. Space pauses during service. Touch: use the same on-screen controls.</p><SmallButton className="bg-teal text-paper" onClick={() => setHelp(false)}>Let’s make something wonderful</SmallButton></>}</DialogContent></Dialog>
    <RedditLayer />
    {displayedReport && !restaurant.catchingUp && <DailyReport report={displayedReport} previous={state.history[reportIndex - 1]} restaurantName={state.name} closing={false} onInteriors={() => { setReportDay(null); setDraft(null); setSelected(null); setPanel('build'); }} onContinue={() => setReportDay(null)} onClose={() => { setReportDay(null); setFocusChallenges(false); setPanel('money'); }} />}
  </main>{restaurant.catchingUp && <div role="status" aria-live="polite" className="fixed inset-0 z-[100] grid place-items-center bg-ink/30 p-6"><div className="paper w-full max-w-sm p-6"><h2 className="text-2xl">Catching up with your team</h2><p className="my-3 text-sm text-ink/65">Calculating real service, expenses and daily reports from your time away. Progress is saved along the way.</p><progress aria-label="Offline progress" value={restaurant.catchUpProgress} max={1} /><p className="mt-2 text-xs font-bold text-teal">{Math.floor(restaurant.catchUpProgress * 100)}% · Day {state.day}</p></div></div>}</>;
}
function CameraButton({ children, label, onClick, className }: { children: React.ReactNode; label: string; onClick: () => void; className?: string }) { return <button type="button" aria-label={label} title={label} onClick={onClick} className={cn('hud-icon size-11 sm:size-9', className)}>{children}</button>; }
/** One line, tied to the real state, for the first nights. It replaces the welcome card and the long coach paragraph. */
function Hint({ onBuild }: { onBuild: () => void }) {
  const state = restaurant.state, remote = restaurant.remote;
  const text = hintLine(state.phase, state.history.length === 0, Boolean(remote?.today?.run || remote?.result));
  if (!text || guideOn()) return null;
  return <div role="status" aria-label="Hint" className="pointer-events-none absolute inset-x-2 bottom-[150px] z-[6] flex justify-center sm:bottom-[96px]"><p className="hud-banner pointer-events-auto flex max-w-full items-center gap-2 !rounded-full px-3 py-1.5 text-xs font-bold"><span className="truncate">{text}</span>{state.phase === 'planning' && state.history.length === 0 && <button type="button" aria-label="Start building" className="shrink-0 rounded-full border-2 border-ink bg-gold px-2.5 py-0.5 text-[11px] font-extrabold text-ink" onClick={onBuild}>Build</button>}</p></div>;
}
/** How to play on Reddit: the five-step night, the three stars, what to do between nights and what every symbol means. */
function RedditHelp({ onClose }: { onClose: () => void }) {
  return <><DialogTitle className="font-display text-3xl">How to play</DialogTitle><DialogDescription>{ONE_LINE}</DialogDescription>
    {HELP.map(({ id, title, Icon, lines }) => <section key={id} aria-label={title} className="flex gap-3 rounded-2xl bg-teal/5 p-4"><Icon aria-hidden className="mt-1 size-6 shrink-0 text-teal" /><div className="min-w-0"><h3 className="text-lg">{title}</h3><ul className="mt-1 space-y-1 text-sm leading-relaxed text-ink/70">{lines.map(line => <li key={line}>{line}</li>)}</ul></div></section>)}
    <div className="flex flex-wrap gap-2"><SmallButton className="bg-teal text-paper" onClick={onClose}>Got it</SmallButton><SmallButton onClick={() => { tourReplay.on = true; if (restaurant.state.phase === 'planning' && restaurant.state.shift !== 'lunch') restaurant.setShift('lunch'); onClose(); }}>Replay the tour on my next lunch</SmallButton></div></>;
}
/** The speeds offered: on Reddit a new owner gets ½× and 1× for the first three nights; watching faster comes later. The browser game keeps 1× to 3×. */
export function speedsFor(nights: number, reddit: boolean): Speed[] { return !reddit ? [1, 2, 3] : nights < 3 ? [.5, 1] : [.5, 1, 2, 3]; }
function TrendingIcon({ className }: { className?: string }) { return <ArrowUpRight className={className} />; }
