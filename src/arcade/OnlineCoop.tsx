import { useState, useSyncExternalStore } from 'react';
import { Globe2 } from 'lucide-react';
import { kitchenOnline } from '@/client/kitchen-online';

/**
 * Two chefs on two devices (V4), on Reddit. Host online opens a room for the chosen shift; a friend taps Join and types your username.
 * Two chefs on one keyboard is unchanged: that is still Let's cook in co-op mode.
 */
export function OnlineCoop({ level }: { level: number }) {
  const online = kitchenOnline;
  const status = useSyncExternalStore(online?.subscribe ?? (() => () => undefined), () => online?.status ?? null);
  const [name, setName] = useState('');
  if (!online || !status) return null;
  return <section aria-label="Play online" className="pointer-events-auto fixed bottom-4 right-4 z-30 w-[min(340px,calc(100vw-2rem))] rounded-2xl bg-paper/95 p-3 shadow-lg">
    <h2 className="flex items-center gap-2 font-display text-lg"><Globe2 className="size-5 text-teal" aria-hidden />Cook with a friend online</h2>
    <p className="mb-2 text-xs font-bold text-ink/60">Each of you plays one chef on your own device.</p>
    {status.kind === 'waiting' ? <div className="flex items-center gap-2"><p role="status" className="flex-1 text-sm font-bold">{status.text}</p><button type="button" className="game-button min-h-11 px-3 text-sm" onClick={() => void online.stop()}>Cancel</button></div>
      : <div className="flex flex-wrap gap-2">
        <button type="button" className="game-button game-button-primary min-h-11 px-3 text-sm" onClick={() => void online.host(level)}>Host online</button>
        <label className="flex flex-1 items-center gap-1 text-sm font-bold"><span className="sr-only">Your friend's Reddit username</span><input value={name} onChange={e => setName(e.target.value)} placeholder="u/friend" className="min-h-11 w-full min-w-0 rounded-xl border border-ink/20 bg-white px-2" /></label>
        <button type="button" disabled={!name.trim()} className="game-button min-h-11 px-3 text-sm disabled:opacity-50" onClick={() => void online.join(name)}>Join</button>
      </div>}
    {(status.kind === 'error' || status.kind === 'ended') && <p role="alert" className="mt-2 text-xs font-bold text-tomato">{status.text}</p>}
  </section>;
}
