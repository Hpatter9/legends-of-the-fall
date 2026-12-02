// ART-WIRE-SMALL (docs/notes/art-wire-small.md): the painted strips `wiredStripRules.ts` describes, loaded once (bundled, so they play
// offline) and cut into frames. Until a strip has loaded its frames are empty and the caller keeps its old look.

import { Rectangle, Texture } from 'pixi.js';
import groundFireUrl from '../art/fx/ground-fire.webp';
import guardianUrl from '../art/fx/ilyra-guardian.webp';
import { loadImage } from './loadImage';
import { GROUND_FIRE, GUARDIAN } from './wiredStripRules';

const STRIPS = new Map<string, Texture[]>();
let loading: Promise<void> | null = null;

const SOURCES: Record<string, { url: string; w: number; h: number; n: number }> = {
  groundFire: { url: groundFireUrl, ...GROUND_FIRE },
  guardian: { url: guardianUrl, ...GUARDIAN },
};

/** A strip's frames: `groundFire` or `guardian` (empty before it has loaded, or if it failed). */
export const wiredFrames = (key: 'groundFire' | 'guardian'): Texture[] => STRIPS.get(key) ?? [];

/** Load the strips once; one that fails is left out. */
export function loadWiredStrips(): Promise<void> {
  loading ??= Promise.all(
    Object.entries(SOURCES).map(async ([key, s]) => {
      try {
        const img = await loadImage(s.url);
        const base = Texture.from(img);
        base.source.style.scaleMode = 'linear';
        STRIPS.set(key, Array.from({ length: s.n }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * s.w, 0, s.w, s.h) })));
      } catch (err) {
        console.warn(`strip ${key} did not load`, err);
      }
    }),
  ).then(() => undefined);
  return loading;
}
