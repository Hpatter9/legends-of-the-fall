// UNDEAD-WARLORD: "The Graves Open". A drowned graveyard in the rain. Nothing stirs above the water; in its reflection the dead are already
// standing. Then the graves open to match it. They march; the rain turns to snow and the water to ice, and under the ice, upside down, a crown.
// He breaks through: the Lich King was the reflection all along.

import { play } from '/kit/engine.js';
import { RIGS, graves, crown, before } from './cast.js';

play({ length: 15, rigs: RIGS, before, words: { col: '#dff5e6' }, captions: [[['The graves were opened.'], 1.6, 3.7, 4.1], [['From the inside.'], 4.7, 6.7, 7.2]],
  names: [{ name: 'Lich King', under: 'The Frozen Crown', t0: 12.0, t1: 14.6, t2: 15.2, y: 1176, px: 76, col: '#cfeaff', sub: '#a9cfee' }],
  scenes: [[0, 6.4, graves], [6.4, 99, crown]] });
