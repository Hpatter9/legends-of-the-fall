// BATTLE-FX's trial: the sheets of `trialFxRules.ts` cut into frames. Nothing is fetched until a look other than the game's own is asked
// for (`Fx.trial.wear`), and while the switch says `now` the effects are drawn exactly as before.

import { Rectangle, Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import { TRIAL_CELLS, type TrialCell } from './trialFxData';
import { BOLT_CUTS, type TrialClip, type TrialStyle } from './trialFxRules';

export class TrialFx {
  style: TrialStyle = 'now';
  private clips = new Map<TrialClip, Texture[]>();
  /** The bolt cut to each of its lengths, by frame. */
  private bolts = new Map<number, Texture[]>();

  /** Wear a look: its sheet loaded from `url`, then the switch turned. */
  async wear(style: TrialStyle, url = ''): Promise<void> {
    if (style === 'now') return void (this.style = 'now');
    const { source } = Texture.from(await loadImage(url));
    source.autoGenerateMipmaps = true;
    const cut = (c: TrialCell, i: number, w = c.w) => new Texture({ source, frame: new Rectangle(c.x + i * c.w, c.y, w, c.h) });
    for (const [k, c] of Object.entries(TRIAL_CELLS) as [TrialClip, TrialCell][]) this.clips.set(k, Array.from({ length: c.n }, (_, i) => cut(c, i)));
    for (const w of BOLT_CUTS) this.bolts.set(w, Array.from({ length: TRIAL_CELLS.bolt.n }, (_, i) => cut(TRIAL_CELLS.bolt, i, w)));
    this.style = style;
  }

  get on(): boolean {
    return this.style !== 'now';
  }

  frames(clip: TrialClip): Texture[] {
    return this.clips.get(clip) ?? [];
  }

  bolt(cut: number): Texture[] {
    return this.bolts.get(cut) ?? [];
  }
}
