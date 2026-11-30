import { Mixer } from '@/audio/mixer';
import type { Cue } from '@/audio/cues';
import type { Mix } from '@/audio/score';
import { engine } from './engine';
import type { SoundEvent } from './types';

/** Each kitchen sound as one of the mixer's synthesised cues (X9): no audio files. */
export const KITCHEN_CUES: Record<SoundEvent, Cue> = { pick: 'pop', chop: 'chop', wash: 'wash', serve: 'bell', miss: 'miss', fire: 'fire', dash: 'dash', spill: 'plop', flicker: 'flip', vip: 'ding', crate: 'hammer', rush: 'chain', beep: 'ding' };

/**
 * The kitchen's sound is the restaurant's mixer: the same generated soundtrack and effects, made while they play. It follows the one
 * speaker switch (`music`, shared with the rooftop), starts only after the first tap or key, and is silent when paused or hidden.
 */
export class KitchenAudio {
  private readonly unsubscribe: () => void;
  private last = '';
  constructor(private readonly mixer = new Mixer()) {
    window.addEventListener('pointerdown', this.unlock); window.addEventListener('keydown', this.unlock);
    document.addEventListener('visibilitychange', this.visibility); this.visibility();
    engine.onSound = event => this.mixer.cue(KITCHEN_CUES[event]);
    this.unsubscribe = engine.subscribe(this.sync); this.sync();
  }
  private unlock = (): void => this.mixer.unlock();
  private visibility = (): void => this.mixer.setHidden(document.hidden);
  /** The engine notifies every frame; the mixer hears only a change. */
  private sync = (): void => {
    const s = engine.state, mix: Mix = { music: s.music, weather: 'sunset', service: s.phase === 'playing', paused: s.paused }, key = JSON.stringify(mix);
    if (key !== this.last) { this.last = key; this.mixer.set(mix); }
  };
  dispose(): void {
    window.removeEventListener('pointerdown', this.unlock); window.removeEventListener('keydown', this.unlock); document.removeEventListener('visibilitychange', this.visibility);
    this.unsubscribe(); this.mixer.dispose(); engine.onSound = () => {};
  }
}
