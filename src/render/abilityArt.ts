// Each named skill/spell gets its own painted source cell. Prepare small reusable surfaces, then release the decoded atlases.
import { Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import { materialFrames } from './cinematicArt';
import { cleanAtlasCell } from './atlasCell';
import { ABILITY_ART } from './abilityLooks';
import type { Family } from './fxRules';
import a0 from '../art/fx/abilities/atlas-0.png';
import a1 from '../art/fx/abilities/atlas-1.png';
import a2 from '../art/fx/abilities/atlas-2.png';
import a3 from '../art/fx/abilities/atlas-3.png';
import a4 from '../art/fx/abilities/atlas-4.png';
import a5 from '../art/fx/abilities/atlas-5.png';
import a6 from '../art/fx/abilities/atlas-6.png';
import a7 from '../art/fx/abilities/atlas-7.png';
import a8 from '../art/fx/abilities/atlas-8.png';
// (KING-SPELLS batch 5: the schools' fourteen spells' own emblems, `tools/king-spells/icons.py`)
import a9 from '../art/fx/abilities/atlas-9.png';
// (the nine heroes joined from the twenty: their skill 1 and ultimate paintings, `tools/heroes-20/import-ability-icons.py`)
import a10 from '../art/fx/abilities/atlas-10.png';
// (the five Mythics: their skill 1 and ultimate leads, cut from the painted spell sheets by `tools/mythics/ability-art.py`)
import a11 from '../art/fx/abilities/atlas-11.png';
// (the other eleven of the twenty: their skill 1 and ultimate leads, `tools/heroes-20/import-ability-icons-2.py`; six share atlas-11)
import a12 from '../art/fx/abilities/atlas-12.png';
// (the five Mythics' skills 2 and 3, layered from the painted spell sheets by `tools/mythics/finish-art.py`)
import a13 from '../art/fx/abilities/atlas-13.png';
// (KING-FIRST: the 45 new king's spells, from their own Blender renders, `tools/king-first/ability_art.py`)
import a14 from '../art/fx/abilities/atlas-14.png';
import a15 from '../art/fx/abilities/atlas-15.png';
import a16 from '../art/fx/abilities/atlas-16.png';

const bases = new Map<string, Texture>();
const frames = new Map<string, Texture[]>();
let loading: Promise<void> | undefined;

/** FIX-SPEED (docs/notes/fix-speed.md): the atlases once loaded, kept until every cutout has been made from them. */
let atlases: HTMLImageElement[] | undefined;
const ROWS = new Map(ABILITY_ART.map((row) => [row.id, row]));

/** One ability's cutout, made from its atlas the first time it is asked for (or in an idle moment before that) and kept. */
function baseOf(id: string): Texture | undefined {
  const had = bases.get(id);
  if (had || !atlases) return had;
  const row = ROWS.get(id);
  if (!row) return undefined;
  const image = atlases[row.atlas];
  const columns = row.atlas === 8 ? 1 : 4;
  const cell = image.width / columns;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.drawImage(image, (row.cell % columns) * cell, Math.floor(row.cell / columns) * cell, cell, cell, 4, 4, 120, 120);
  const pixels = g.getImageData(0, 0, 128, 128);
  cleanAtlasCell(pixels.data, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const x = (i / 4) % 128, y = Math.floor(i / 4 / 128);
    const edge = Math.max(0, Math.min(1, Math.min(x, y, 127 - x, 127 - y) / 12));
    pixels.data[i + 3] *= edge * edge * (3 - 2 * edge);
  }
  g.putImageData(pixels, 0, 0);
  const base = Texture.from(canvas);
  base.source.style.scaleMode = 'linear';
  bases.set(id, base);
  return base;
}

/** The cutouts not asked for yet are made a few at a time while the page is idle, so a fight rarely makes one; once all are made the
 *  atlases are let go. */
function makeWhenIdle(): void {
  const left = ABILITY_ART.filter((row) => !bases.has(row.id));
  if (!left.length) return void (atlases = undefined);
  const idle = (f: (d?: IdleDeadline) => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 250));
  idle((d) => {
    let n = 0;
    for (const row of left) {
      baseOf(row.id);
      // (at least one a turn, then as many as the idle moment has room for)
      if (++n >= 12 || (d && d.timeRemaining() < 4) || !d) break;
    }
    makeWhenIdle();
  });
}

/** The abilities' atlases, loaded. (FIX-SPEED: every cutout was once cleaned, pixel by pixel, before the loading card went: most of a
 *  second of a phone's start. Each is now made when first asked for, or in an idle moment after the start: `baseOf`.) */
export function loadAbilityArt(): Promise<void> {
  return loading ??= (async () => {
    atlases = await Promise.all([a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11,a12,a13,a14,a15,a16].map(loadImage));
    makeWhenIdle();
  })();
}

export function abilityFrames(id: string, family: Family = 'hit'): Texture[] | undefined {
  const key = `${id}/${family}`;
  const existing = frames.get(key);
  if (existing) return existing;
  const base = baseOf(id);
  if (!base) return undefined;
  const strip = materialFrames(base, family);
  frames.set(key, strip);
  return strip;
}

// A showcase moves the original cutout on its own clock, without the ordinary skill's material pass.
export const abilityPicture = (id: string) => baseOf(id);
