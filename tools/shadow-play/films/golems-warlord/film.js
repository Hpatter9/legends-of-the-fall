// GOLEMS-WARLORD: "The Golem Forge". It opens in the dark, and the only light is what a hammer strikes from an anvil. Then the channels run, the wheels
// turn, and he is put together before us, piece by piece, by nobody: legs, breast, heart, arms, helm. He breaks the chains that built him.

import { play } from '/kit/engine.js';
import { RIGS, forge, before } from './cast.js';

play({ length: 14, rigs: RIGS, before, words: { col: '#ffe9c8', y: 1168 }, captions: [[['Deep under the forge,', 'the stone remembers.'], 0.9, 3.75, 4.1]],
  names: [{ name: 'Forge Titan', under: 'Master of the Eternal Forge', t0: 11.4, t1: 13.6, t2: 14.2, y: 1200, px: 70, col: '#ffcf7d' }], scenes: [[0, 99, forge]] });
