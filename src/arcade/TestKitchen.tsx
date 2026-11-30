import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Briefing, GameHUD, HomeScreen, ResultsScreen, Toolbar } from '@/components/KitchenUI';
import { KitchenAudio } from '@/game/audio';
import { engine } from '@/game/engine';
import KitchenScene from '@/scene/KitchenScene';
import { ArcadeShare } from './ArcadeShare';
import { DailyShiftCard } from './DailyShiftCard';
import { DailyKitchenButton, DailyVerdict } from './DailyKitchen';
import { OnlineCoop } from './OnlineCoop';
import { isTouchDevice, TouchControls } from './TouchControls';
import { createDailyHeadline } from '@/management/daily-headline';
import type { Results } from '@/game/types';
import { NO_HOUSE, NO_TOOLS, type House, type Tools } from '@/game/kitchen-twist';
import type { ChefOutfit, OutfitPart } from '@/game/chef-outfit';

/** Today's catering gig as the restaurant's world sees it (Reddit only). */
export type GigOffer = { level: number; target: number; cash: number; done: boolean };

/**
 * The hands-on kitchen, any time the doors are closed: three shifts, solo or two chefs, the practice tutorial and the scorecard.
 * It replaces the rooftop view while it is open, so only one WebGL context is alive. Scores and outfits are kept by the storage
 * driver (the server on Reddit, the browser elsewhere); nothing here can touch the restaurant's money or its score.
 */
export default function TestKitchen({ onExit, touch = isTouchDevice(), date = new Date().toISOString().slice(0, 10), gig, reward, garden = [], tools = NO_TOOLS, speaker, onSpeaker, house = NO_HOUSE, sous = null, outfit, onOutfit }: { onExit: () => void; touch?: boolean; date?: string; gig?: GigOffer; reward?: (result: Results) => ReactNode; garden?: string[]; tools?: Tools; /** The rooftop's speaker switch: the kitchen starts with it and writes changes back (X9). */ speaker?: boolean; onSpeaker?: (on: boolean) => void; /** K7: the restaurant's station levels and tier, its hired chef's name, and the staff cloth (once researched) shared with your kitchen chef. */ house?: House; sous?: string | null; outfit?: ChefOutfit; onOutfit?: (part: OutfitPart, color: string) => void }) {
  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot), today = date;
  useEffect(() => {
    engine.setPhase('menu'); engine.setDay(today, createDailyHeadline(today).id); engine.garden = garden; engine.tools = tools; if (speaker !== undefined) engine.setAudio('music', speaker); engine.house = house; engine.sous = sous;
    if (outfit) { engine.setOutfitColor(0, 'hat', outfit.hat); engine.setOutfitColor(0, 'apron', outfit.apron); }
    const audio = new KitchenAudio();
    return () => { audio.dispose(); engine.setPhase('menu'); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);
  useEffect(() => { if (speaker !== undefined && state.music !== speaker) onSpeaker?.(state.music); }, [state.music]); // eslint-disable-line react-hooks/exhaustive-deps
  // K7: a change to your chef's outfit in the kitchen is your staff's cloth on the rooftop too.
  const mine = state.outfits[0];
  useEffect(() => { if (!outfit || !onOutfit) return; if (mine.hat !== outfit.hat) onOutfit('hat', mine.hat); if (mine.apron !== outfit.apron) onOutfit('apron', mine.apron); }, [mine.hat, mine.apron]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (path: string): void => engine.setPhase(path === '/briefing' ? 'briefing' : 'menu');
  const start = (practice = false): void => engine.start(practice);
  const props = { state, go, start };
  return <div className="fixed inset-0 z-0 overflow-y-auto overflow-x-hidden bg-teal" data-testid="test-kitchen">
    <div className="fixed inset-0"><KitchenScene state={state} /></div>
    {state.phase === 'menu' && <HomeScreen {...props} />}
    {state.phase === 'briefing' && <Briefing {...props} />}
    {state.phase === 'playing' && <GameHUD state={state} />}
    {state.phase === 'results' && <ResultsScreen {...props} share={result => <ArcadeShare result={result} />} reward={result => <>{reward?.(result)}{result.daily && <DailyVerdict />}</>} />}
    {state.phase === 'playing' && touch && (state.mode === 'solo' || engine.net !== null) && !state.paused && <TouchControls />}
    <Toolbar {...props} />
    {state.phase === 'menu' && <DailyShiftCard date={today} gig={gig} />}
    {state.phase === 'menu' && <DailyKitchenButton date={today} />}
    {state.phase === 'menu' && state.mode === 'coop' && <OnlineCoop level={state.level} />}
    {state.phase !== 'playing' && <button type="button" aria-label="Back to your restaurant" onClick={onExit} className="pointer-events-auto fixed left-4 top-4 z-30 flex min-h-11 items-center gap-2 rounded-xl bg-ink/70 px-3 text-sm font-extrabold text-paper shadow-md md:left-8"><ArrowLeft size={18} aria-hidden /><span className="sm:hidden">Back</span><span className="hidden sm:inline">Back to your restaurant</span></button>}
  </div>;
}
