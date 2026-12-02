// KING-FIRST 8: every ruler's head (its face cut from its painting by tools/king-first/ruler_heads.py), for the camp's king badge and the King page's
// plate. Bundled into game.js, so they play offline.

import type { RulerId } from './rulerRules';
import ironStag from './art/rulers/iron_stag-head.webp';
import ashEmpress from './art/rulers/ash_empress-head.webp';
import sunViper from './art/rulers/sun_viper-head.webp';
import frostWitch from './art/rulers/frost_witch-head.webp';
import roseDuchess from './art/rulers/rose_duchess-head.webp';
import stormCorsair from './art/rulers/storm_corsair-head.webp';
import gildedNecromancer from './art/rulers/gilded_necromancer-head.webp';
import moonOracle from './art/rulers/moon_oracle-head.webp';
import emberSovereign from './art/rulers/ember_sovereign-head.webp';
import starlitEmpress from './art/rulers/starlit_empress-head.webp';

export const RULER_HEADS: Readonly<Record<RulerId, string>> = {
  iron_stag: ironStag, ash_empress: ashEmpress, sun_viper: sunViper, frost_witch: frostWitch, rose_duchess: roseDuchess,
  storm_corsair: stormCorsair, gilded_necromancer: gildedNecromancer, moon_oracle: moonOracle, ember_sovereign: emberSovereign,
  starlit_empress: starlitEmpress,
};
