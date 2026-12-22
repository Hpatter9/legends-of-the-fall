// Small battle effects and status icons, backed by the same painted materials as skills and spells.
// Logical 32px frames preserve the callers' sizes while the artwork is smoothly sampled at higher resolution.

import type { Texture } from 'pixi.js';
import { lazyStrips, loadPaintedArt, paintedStrip } from './cinematicArt';
import { VFX_LOOKS } from './cinematicRules';

export type VfxKey = keyof typeof VFX_LOOKS;

/** Each sheet's frames, by key (empty until `loadVfxArt` has run). */
export const VFX = {} as Record<VfxKey, Texture[]>;

export async function loadVfxArt(): Promise<void> {
  await loadPaintedArt();
  // (FIX-SPEED: each strip made when first read, or in an idle moment: `lazyStrips`)
  lazyStrips(VFX, Object.fromEntries(Object.entries(VFX_LOOKS).map(([key, [element, family, form]]) => [key, () => paintedStrip(element, family, form)])) as Record<VfxKey, () => Texture[]>);
}
