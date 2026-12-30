// BATTLE-SENSE: a painted loop or clip drawn as two pictures at once, the next coming up through the one before it (`blend`), so a short
// row of frames runs as one movement. Set `texture` and it is a plain sprite again (reduced motion holds one picture).

import { Container, Sprite, type Texture } from 'pixi.js';
import { blend, feels } from './feelRules';

export class BlendSprite extends Container {
  private now: Sprite;
  private next: Sprite;

  constructor(first: Texture, ax: number, ay: number) {
    super();
    this.now = new Sprite(first);
    this.next = new Sprite(first);
    for (const s of [this.now, this.next]) s.anchor.set(ax, ay);
    this.next.visible = false;
    this.addChild(this.now, this.next);
  }

  /** One picture alone. */
  set texture(t: Texture) {
    this.now.texture = t;
    this.now.alpha = 1;
    this.next.visible = false;
  }

  /** `at` frames into `frames` (2.5: half way from the third to the fourth); a loop's last runs into its first, a clip's last holds. */
  run(frames: readonly Texture[], at: number, loop: boolean): void {
    const n = frames.length;
    const i = Math.floor(at);
    this.now.texture = frames[loop ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
    const to = loop ? (((i + 1) % n) + n) % n : i + 1;
    if (to >= n || n < 2 || !feels('smooth')) {
      this.now.alpha = 1;
      this.next.visible = false;
      return;
    }
    const mix = blend(at - i);
    this.now.alpha = mix.now;
    this.next.texture = frames[to];
    this.next.alpha = mix.next;
    this.next.visible = mix.next > 0.01;
  }
}
