// MERGE-FLAIR (docs/notes/thumb-hud.md): the merge reactions' effect strips, one atlas rendered in Blender (`tools/blender-fx/merge/`):
// square cells, one row an effect, and `atlas.json` giving the cell, ms a frame, where a standard hero's feet sit in a frame (`feet`, a
// share of its height) and how tall that hero is (`hero`, a share of it), so a strip is drawn at any hero's feet, scaled to its height.
// Loaded once, cut into each strip's frames.

import { Rectangle, Texture } from 'pixi.js';
import atlasUrl from '../art/fx/merge/atlas.png';
import manifest from '../art/fx/merge/atlas.json';
import { loadImage } from './loadImage';

interface Manifest {
  cell: number;
  ms: number;
  feet: number;
  hero: number;
  strips: Record<string, number[]>;
}

export const MERGE_FX = manifest as Manifest;

const STRIPS = new Map<string, Texture[]>();
let loading: Promise<void> | null = null;

/** Load the atlas and cut its strips (once). */
export function loadMergeFlairArt(): Promise<void> {
  loading ??= loadImage(atlasUrl).then((img) => {
    const base = Texture.from(img);
    base.source.style.scaleMode = 'linear';
    const c = MERGE_FX.cell;
    for (const [key, [col, row, n]] of Object.entries(MERGE_FX.strips)) {
      const frames: Texture[] = [];
      for (let i = 0; i < n; i++) frames.push(new Texture({ source: base.source, frame: new Rectangle((col + i) * c, row * c, c, c) }));
      STRIPS.set(key, frames);
    }
  });
  return loading;
}

/** A strip's frames (empty until the atlas is loaded, or for a key it lacks). */
export const mergeFlairStrip = (key: string): readonly Texture[] => STRIPS.get(key) ?? [];
