// OGRES-WARLORD: "The Ogre Clans". The watch's supper hangs over its fire below a wall of boulders. The ground knows him first: the broth jumps at each
// footfall. A hand comes down out of the snow and takes the pot; he drinks it; and then he goes on through the wall, which is the window itself.

import { play } from '/kit/engine.js';
import { RIGS, supper, drinks, through, before } from './cast.js';

play({ length: 14, rigs: RIGS, before, words: { col: '#eef2fb' }, captions: [[['The ground knows him first.'], 0.9, 3.7, 4.2], [['“Mountains do not step aside.', 'Neither do I.”'], 6.95, 8.75, 9.05]],
  names: [{ name: 'Horned Ogre', under: 'The Mountain That Walks', t0: 11.3, t1: 13.6, t2: 14.2, y: 1176, px: 68, col: '#ffd9a0' }], scenes: [[0, 5.3, supper], [5.3, 8.95, drinks], [8.95, 99, through]] });
