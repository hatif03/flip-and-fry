import { lazy, Suspense, useState } from 'react';
import ManagementGame from '@/management/ManagementGame';
import { KitchenReward } from '@/management/ChefSkills';
import { restaurant } from '@/management/engine';
import { OUTFIT_IDS, researched, stationLevel, type OutfitId } from '@/management/types';
import { tierOf } from '@/management/tiers';

// The hands-on kitchen is its own chunk: nobody downloads it until they open the Test Kitchen.
const TestKitchen = lazy(() => import('@/arcade/TestKitchen'));

/** K7: what the kitchen takes from the restaurant: its best grill and prep levels, its tier, a hired second chef, and the staff cloth once researched. */
function kitchenOfRestaurant() {
  const s = restaurant.state, best = (kind: string): number => Math.max(1, ...s.furniture.filter(f => f.kind === kind).map(f => stationLevel(s, f.id)));
  const cloth = researched(s, 'cloth');
  return { house: { grill: best('grill'), prep: best('prep'), tier: tierOf(s) }, sous: s.staff.filter(m => m.role === 'chef')[1]?.name ?? null,
    outfit: cloth ? { hat: s.outfit.hat, apron: s.outfit.apron } : undefined, onOutfit: cloth ? (part: 'hat' | 'apron', color: string) => { if ((OUTFIT_IDS as readonly string[]).includes(color)) restaurant.setOutfit(part, color as OutfitId); } : undefined };
}

/** The rooftop restaurant, or the Test Kitchen in its place (only one 3D scene is alive at a time). */
export default function Index() {
  const [view, setView] = useState<'rooftop' | 'kitchen'>('rooftop');
  if (view === 'kitchen') {
    // On Reddit the kitchen knows the day's catering gig and reports what a shift gave the restaurant.
    const world = restaurant.remote?.world, gig = world?.peek?.()?.view.kitchen?.gig;
    return <Suspense fallback={<div role="status" className="fixed inset-0 grid place-items-center bg-teal font-display text-xl text-paper">Heating the grill…</div>}><TestKitchen onExit={() => { setView('rooftop'); void world?.load(); }} gig={gig} reward={world ? result => <KitchenReward result={result} /> : undefined} garden={world ? ['lettuce', 'tomato'].filter(c => (restaurant.state.pantry[c] ?? 0) > 0) : []} tools={{ knife: restaurant.state.skills?.knife ?? 0, fire: restaurant.state.skills?.fire ?? 0, rhythm: restaurant.state.skills?.rhythm ?? 0, charm: restaurant.state.skills?.charm ?? 0 }} speaker={restaurant.state.music} onSpeaker={on => restaurant.setMusic(on)} {...kitchenOfRestaurant()} /></Suspense>;
  }
  return <ManagementGame onTestKitchen={() => setView('kitchen')} />;
}
