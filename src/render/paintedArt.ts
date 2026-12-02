// CINE-PAINTED: the paintings the painted films are drawn from (`paintedRules.ts` says which is wanted; docs/notes/cine-painted.md).
// A land's panel is its painted backdrop where one is painted, else a stand-in made from its own parallax layers, blurred and dimmed
// (the land's colours, never its pixels). A figure is its painting: a hero's portrait cutout (or its awakened picture), a herald's
// painting, a quest giver's face, an Eidolon's figure, Duchess's face. A foe or the ruler without a painting yet is a stand-in: a
// dark shape against the light. When the paintings of `docs/notes/cine-painted-art-prompts.md` land, each goes in `src/art/cine/`
// (`land-<area>.webp`, `foe-<fighter id>.webp`, `ruler-<ruler id>.webp`, as `tools/cine-painted/audit.mjs` looks for them) and is
// imported and named in `LANDS`, `FOES` or `RULERS` below; nothing else changes.

import overlookUrl from '../art/camp/overlook.png';
import sanctumUrl from '../art/hall/sanctum.png';
import throneHallUrl from '../art/castle-remake/throne-hall.webp';
import type { SceneName } from './ambientScenes';
import { HERALD_ART } from '../heraldArt';
import { FACES } from '../questArt';
import { figureUrl } from '../eidolonCall';
import type { Area } from '../sim/board';
import { backdropFiles } from './backdrop';
import { settings } from '../settings';
import type { FigKey } from './paintedRules';

/** Each land's painted panel (an upright painting, 1024 x 1536), where one is painted. */
const LANDS: Partial<Record<Area, string>> = {
  highlands: overlookUrl,
};

/** The painted foes (an upright cutout on a clear ground, 1024 x 1536), by fighter id. None yet: the warlords and first bosses are the
 *  first prompts (`cine-painted-art-prompts.md`). */
const FOES: Readonly<Record<string, string>> = {};

/** The rulers' painted figures (an upright cutout on a clear ground, 1024 x 1536), by ruler id. None yet. */
const RULERS: Readonly<Record<string, string>> = {};

/** CINE-BACKDROPS: the painted places a film can be set in (`paintedRules.ts` `PAINTED_PLACES`), each with its own life (ALIVE). */
const PLACES: Readonly<Record<string, { url: string; life: SceneName }>> = {
  sanctum: { url: sanctumUrl, life: 'sanctum' },
  throneHall: { url: throneHallUrl, life: 'throneHall' },
};

/** A panel's ground: its painting (and the painting's life, where it has one), or a land's stand-in layers (back to front). */
export function landArt(land: string): { url: string; life?: SceneName } | { layers: string[] } {
  if (land.startsWith('place:')) {
    const p = PLACES[land.slice(6)];
    if (p) return p;
  }
  if (land === 'highlands') return { url: overlookUrl, life: 'overlook' };
  const url = LANDS[land as Area];
  if (url) return { url };
  try {
    return { layers: backdropFiles(land as Area) };
  } catch {
    return { layers: [] };
  }
}

/** How a figure's painting is cut: `cutout` (a figure on a clear ground, stood on the panel), `square` (a painted bust with its own
 *  ground, faded out at its edges), `face` (a head and shoulders, for the dialogue box). */
export type FigFit = 'cutout' | 'square';

/** A figure's painting, or null for a stand-in. */
export function figArt(key: FigKey): { url: string; fit: FigFit } | null {
  const [kind, id = ''] = key.split(':');
  switch (kind) {
    case 'hero':
      return { url: `heroes/${id}-portrait.webp`, fit: 'cutout' };
    case 'awake':
      return { url: `heroes/awakened-${id}.webp`, fit: 'cutout' };
    case 'herald':
      return HERALD_ART[id] ? { url: HERALD_ART[id], fit: 'square' } : null;
    case 'giver':
      return (FACES as Record<string, string>)[id] ? { url: (FACES as Record<string, string>)[id], fit: 'cutout' } : null;
    case 'duchess':
      return { url: FACES.duchess, fit: 'cutout' };
    case 'eidolon':
      return { url: figureUrl(id), fit: 'cutout' };
    case 'foe':
      return FOES[id] ? { url: FOES[id], fit: 'cutout' } : null;
    case 'king': {
      const url = RULERS[settings().ruler];
      return url ? { url, fit: 'cutout' } : null;
    }
    default:
      return null;
  }
}

/** Whether a figure has its painting (no stand-in): what decides whether a film plays painted (`paintedRules.ts` `playsPainted`). */
export const hasPainting = (key: FigKey): boolean => figArt(key) !== null;
