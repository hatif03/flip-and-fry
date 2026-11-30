import { Check } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { isOutfitColor, OUTFIT_COLORS, outfitColor, PINS, pinUnlocked, type ChefOutfit, type OutfitColor, type OutfitPart, type PinId } from '@/game/chef-outfit';
import { cn } from '@/lib/utils';

interface OutfitPickerProps { outfit: ChefOutfit; onChange: (part: OutfitPart, color: OutfitColor) => void; /** X7: the kitchen stars so far, and a pin setter; no setter, no pin row. */ stars?: number; onPin?: (pin: PinId | null) => void; }
/** Labeled, keyboard-accessible palettes; selected state never depends on color alone. */
export function OutfitPicker({ outfit, onChange, stars = 0, onPin }: OutfitPickerProps) {
  return <div className="space-y-5">{(['hat', 'apron'] as const).map(part => <fieldset key={part}>
    <legend className="mb-2 flex w-full items-center justify-between gap-3"><span className="font-display text-xl">{part === 'hat' ? 'Chef’s hat' : 'Apron'}</span><span className="text-xs font-extrabold text-ink/60">{outfitColor(outfit[part]).name}</span></legend>
    <RadioGroup aria-label={part === 'hat' ? 'Hat color' : 'Apron color'} value={outfit[part]} onValueChange={color => { if (isOutfitColor(color)) onChange(part, color); }} className="grid grid-cols-6 gap-1.5 max-[359px]:grid-cols-3">
      {OUTFIT_COLORS.map(color => <label key={color.id} className="flex cursor-pointer flex-col items-center gap-1.5">
        <span className="relative flex size-11 items-center justify-center">
          <RadioGroupItem value={color.id} aria-label={color.name} className={cn('size-11 border-2 border-ink/15 shadow-sm transition-transform duration-150 hover:scale-105 focus-visible:ring-gold focus-visible:ring-offset-paper [&>span]:hidden motion-reduce:transition-none', color.swatch, outfit[part] === color.id && 'border-ink ring-2 ring-ink ring-offset-2 ring-offset-paper')} />
          {outfit[part] === color.id && <Check aria-hidden="true" className={cn('pointer-events-none absolute size-5', color.id === 'tomato' || color.id === 'dusk' ? 'text-paper' : 'text-ink')} strokeWidth={3} />}
        </span><span className="text-[10px] font-extrabold text-ink/75">{color.name}</span>
      </label>)}
    </RadioGroup>
  </fieldset>)}{onPin && <fieldset>
    <legend className="mb-2 flex w-full items-center justify-between gap-3"><span className="font-display text-xl">Hat pin</span><span className="text-xs font-extrabold text-ink/60">{stars} kitchen stars</span></legend>
    <div role="radiogroup" aria-label="Hat pin" className="grid grid-cols-5 gap-1.5">
      {[{ id: null, name: 'None', stars: 0 }, ...PINS].map(p => { const open = pinUnlocked(p.id ?? undefined, stars), on = (outfit.pin ?? null) === p.id; return <button key={p.name} type="button" role="radio" aria-checked={on} disabled={!open} onClick={() => onPin(p.id)} aria-label={open ? p.name : `${p.name}, unlocks at ${p.stars} kitchen stars`} className={cn('flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-1 text-[10px] font-extrabold', on ? 'border-gold bg-gold/30' : 'border-ink/15', !open && 'opacity-50')}>{p.name}{!open && <span className="text-[9px] text-ink/60">{p.stars}★</span>}</button>; })}
    </div>
  </fieldset>}</div>;
}
