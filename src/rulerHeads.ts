// KING-FIRST 8: every ruler's head (cut from its sheet by tools/king-first/ruler_heads.py), for the camp's king badge and the King page's
// plate. Bundled into game.js (small palette pictures), so they play offline. Stand-ins until the painted faces land.

import type { RulerId } from './rulerRules';
import ironStag from './art/rulers/iron_stag-head.png';
import ashEmpress from './art/rulers/ash_empress-head.png';
import sunViper from './art/rulers/sun_viper-head.png';
import frostWitch from './art/rulers/frost_witch-head.png';
import roseDuchess from './art/rulers/rose_duchess-head.png';
import stormCorsair from './art/rulers/storm_corsair-head.png';
import gildedNecromancer from './art/rulers/gilded_necromancer-head.png';
import moonOracle from './art/rulers/moon_oracle-head.png';
import emberSovereign from './art/rulers/ember_sovereign-head.png';
import starlitEmpress from './art/rulers/starlit_empress-head.png';

export const RULER_HEADS: Readonly<Record<RulerId, string>> = {
  iron_stag: ironStag, ash_empress: ashEmpress, sun_viper: sunViper, frost_witch: frostWitch, rose_duchess: roseDuchess,
  storm_corsair: stormCorsair, gilded_necromancer: gildedNecromancer, moon_oracle: moonOracle, ember_sovereign: emberSovereign,
  starlit_empress: starlitEmpress,
};
