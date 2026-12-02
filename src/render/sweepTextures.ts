// ART-SWEEP (docs/notes/art-sweep.md): the owner's painted small icons as Pixi textures, for the marks the board draws (the high-ground
// arrow beside a number, the picked hero's chevron, a nemesis's skull and scars). Asked for once and kept; until a picture has loaded,
// `sweepTexture` gives null and the caller draws its old shape (or `sweepSprite` stays empty), so nothing waits on a file.

import { Sprite, Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import { sweepUrl, type SweepIcon } from '../sweepIconRules';

const ready = new Map<SweepIcon, Texture>();
const loading = new Map<SweepIcon, Promise<Texture | null>>();

/** The picture's texture, loading it if it has not been asked for (null when it will not load; it is asked for again next time). */
function load(name: SweepIcon): Promise<Texture | null> {
  let p = loading.get(name);
  if (!p) {
    p = loadImage(sweepUrl(name))
      .then((img) => {
        const t = Texture.from(img);
        t.source.scaleMode = 'linear';
        ready.set(name, t);
        return t;
      })
      .catch(() => {
        loading.delete(name);
        return null;
      });
    loading.set(name, p);
  }
  return p;
}

/** Start loading these pictures (the fight's effects ask for the board's marks as they are made). */
export function warmSweep(...names: SweepIcon[]): void {
  for (const name of names) void load(name);
}

/** The picture's texture once loaded, else null (and it is asked for). */
export function sweepTexture(name: SweepIcon): Texture | null {
  const t = ready.get(name);
  if (!t) void load(name);
  return t ?? null;
}

/** A sprite of a painted icon `size` world pixels square, its picture laid in as soon as it has loaded (empty until then). */
export function sweepSprite(name: SweepIcon, size: number): Sprite {
  const sp = new Sprite();
  const dress = (t: Texture | null): void => {
    if (!t || sp.destroyed) return;
    sp.texture = t;
    sp.width = sp.height = size;
  };
  const t = sweepTexture(name);
  if (t) dress(t);
  else void load(name).then(dress);
  return sp;
}
