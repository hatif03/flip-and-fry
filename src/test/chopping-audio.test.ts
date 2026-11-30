import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KITCHEN_CUES, KitchenAudio } from '@/game/audio';
import { engine } from '@/game/engine';
import type { Mixer } from '@/audio/mixer';
import type { Mix } from '@/audio/score';

/** The Test Kitchen plays through the restaurant's mixer (X9): no files, one speaker switch. */
class FakeMixer { cues: string[] = []; mixes: Mix[] = []; unlocked = 0; hidden = false; disposed = false; cue(name: string) { this.cues.push(name); } set(mix: Mix) { this.mixes.push(mix); } unlock() { this.unlocked++; } setHidden(h: boolean) { this.hidden = h; } dispose() { this.disposed = true; } }
let events: EventTarget, mixer: FakeMixer, audio: KitchenAudio;
beforeEach(() => {
  events = new EventTarget(); vi.stubGlobal('window', events); vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
  engine.setPhase('menu'); engine.setAudio('sound', true); engine.setAudio('music', true); mixer = new FakeMixer(); audio = new KitchenAudio(mixer as unknown as Mixer);
});
afterEach(() => { audio.dispose(); vi.unstubAllGlobals(); });

describe('kitchen sound through the shared mixer', () => {
  it('turns every kitchen event into a synthesised cue', () => {
    for (const event of Object.keys(KITCHEN_CUES) as (keyof typeof KITCHEN_CUES)[]) engine.onSound(event);
    expect(mixer.cues).toEqual(Object.values(KITCHEN_CUES));
  });
  it('unlocks on the first tap and follows the one speaker switch, telling the mixer only about a change', () => {
    events.dispatchEvent(new Event('pointerdown')); expect(mixer.unlocked).toBe(1);
    const before = mixer.mixes.length; engine.notify(); engine.notify(); expect(mixer.mixes.length).toBe(before);
    engine.setAudio('music', false); expect(mixer.mixes[mixer.mixes.length - 1]?.music).toBe(false);
    engine.start(true); expect(mixer.mixes[mixer.mixes.length - 1]).toMatchObject({ service: true, paused: false });
    engine.pause(true); expect(mixer.mixes[mixer.mixes.length - 1]?.paused).toBe(true);
  });
  it('lets go of everything when the kitchen closes', () => {
    audio.dispose(); expect(mixer.disposed).toBe(true); engine.onSound('chop'); expect(mixer.cues).toEqual([]);
    audio = new KitchenAudio(new FakeMixer() as unknown as Mixer);
  });
});
