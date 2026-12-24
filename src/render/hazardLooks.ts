// What the living land's hazards look like (WORLD-ROAD, `sim/hazards.ts`), as plain data: the colour of the tiles' warning, the word
// shown once as it is told, and the painted clips played when it goes off (BATTLE-FX). Pure: no Pixi, no DOM.

import type { HazardKind } from '../sim/board';
import type { GroundBrush } from './brushFxRules';

export interface HazardLook {
  colour: number;
  /** Shown once over its tiles when it is told (none for the river's current, which is always in sight). */
  word: string;
  /** The clips played on each tile when it goes off, and how big. */
  go: GroundBrush[];
}

export const HAZARD_LOOKS: Record<HazardKind, HazardLook> = {
  flare: { colour: 0xff7a2a, word: 'Lava flares', go: [{ clip: 'fire', size: 0.72 }] },
  rockfall: { colour: 0xd8b078, word: 'Rockfall', go: [{ clip: 'rock', size: 0.68 }] },
  geyser: { colour: 0xd8f4ff, word: 'Steam vents', go: [{ clip: 'geyser', size: 0.7 }] },
  spikes: { colour: 0xe0c890, word: 'Spike traps', go: [{ clip: 'spikes', size: 0.8 }] },
  grasp: { colour: 0xa98aff, word: 'The dead stir', go: [{ clip: 'grasp', size: 0.72 }] },
  stampede: { colour: 0xe8b860, word: 'Stampede!', go: [{ clip: 'dust', size: 1.1 }] },
  spring: { colour: 0x7dff8a, word: 'Healing spring', go: [{ clip: 'heal', size: 0.8 }] },
  // (LIVING-FIELDS)
  blades: { colour: 0xd8dce8, word: 'Swinging blades', go: [{ clip: 'crit', size: 0.75, lift: 20 }] },
  lightning: { colour: 0xfff0a0, word: 'Lightning!', go: [{ clip: 'strike', size: 0.9 }] },
  current: { colour: 0x9fd8ff, word: '', go: [{ clip: 'splash', size: 0.45 }] },
};
