import { BookOpen, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { restaurant } from './engine';
import { DISHES, DISH_IDS, type RestaurantState } from './types';
import { MASTERY_AT, kitchenTarget, masteryLevel } from './mastery';
import { SHIFTS } from '@/game/config';

/**
 * The recipe book (plan v5, P16): every dish on the menu with its mastery from perfect plates at the pass, the next line, and the
 * signature badge at mastery 3. Reddit only: the counts are the server's, from verified nights.
 */
export function RecipeBook({ state }: { state: RestaurantState }) {
  const mastery = restaurant.remote?.world?.peek?.()?.view.mastery;
  if (!mastery) return null;
  const dishes = DISH_IDS.filter(d => state.menu[d].enabled || (mastery[d] ?? 0) > 0);
  return <section aria-label="Recipe book" className="mt-4 rounded-2xl border border-ink/10 bg-white/40 p-3">
    <h3 className="flex items-center gap-2 text-lg"><BookOpen size={18} aria-hidden className="text-teal" />Recipe book</h3>
    <p className="text-[11px] text-ink/60">Perfect plates you make at the pass build each dish's mastery. Mastery 3 makes it a signature dish: it tips 5% more.</p>
    <ul className="mt-2 space-y-2">{dishes.map(d => { const n = mastery[d] ?? 0, level = masteryLevel(n), next = MASTERY_AT[Math.min(level, 2)], k = level === 0 ? kitchenTarget(d) : null; return <li key={d} className="text-sm">
      <p className="flex items-center gap-2 font-extrabold"><span className="min-w-0 flex-1 truncate">{DISHES[d].name}</span>
        <span aria-label={`mastery ${level} of 3`} className="flex">{[0, 1, 2].map(i => <Star key={i} size={13} aria-hidden className={i < level ? 'fill-gold text-gold' : 'text-ink/25'} />)}</span>
        {level === 3 && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink">Signature</span>}</p>
      {level < 3 && <p className={cn('text-[11px]', 'text-ink/60')}>{Math.min(n, next)}/{next} perfect plates{k ? ` · or two stars on ${SHIFTS[k.level].name} in the Test Kitchen (${k.score} pts)` : ''}</p>}
    </li>; })}</ul>
  </section>;
}
