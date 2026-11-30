import { lazy, Suspense, useState } from 'react';
import ManagementGame from '@/management/ManagementGame';
import { KitchenReward } from '@/management/ChefSkills';
import { restaurant } from '@/management/engine';

// The hands-on kitchen is its own chunk: nobody downloads it until they open the Test Kitchen.
const TestKitchen = lazy(() => import('@/arcade/TestKitchen'));

/** The rooftop restaurant, or the Test Kitchen in its place (only one 3D scene is alive at a time). */
export default function Index() {
  const [view, setView] = useState<'rooftop' | 'kitchen'>('rooftop');
  if (view === 'kitchen') {
    // On Reddit the kitchen knows the day's catering gig and reports what a shift gave the restaurant.
    const world = restaurant.remote?.world, gig = world?.peek?.()?.view.kitchen?.gig;
    return <Suspense fallback={<div role="status" className="fixed inset-0 grid place-items-center bg-teal font-display text-xl text-paper">Heating the grill…</div>}><TestKitchen onExit={() => { setView('rooftop'); void world?.load(); }} gig={gig} reward={world ? result => <KitchenReward result={result} /> : undefined} garden={world ? ['lettuce', 'tomato'].filter(c => (restaurant.state.pantry[c] ?? 0) > 0) : []} tools={{ knife: restaurant.state.skills?.knife ?? 0, fire: restaurant.state.skills?.fire ?? 0, rhythm: restaurant.state.skills?.rhythm ?? 0, charm: restaurant.state.skills?.charm ?? 0 }} speaker={restaurant.state.music} onSpeaker={on => restaurant.setMusic(on)} /></Suspense>;
  }
  return <ManagementGame onTestKitchen={() => setView('kitchen')} />;
}
