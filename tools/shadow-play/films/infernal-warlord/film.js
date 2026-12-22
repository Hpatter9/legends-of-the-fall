// INFERNAL-WARLORD: "The Infernal Host". It opens on a blank skin of parchment: an imp's quill writes the host's name on it, and a line to sign on. The
// signature takes fire, and the page, which was the picture, burns away; what is behind it was waiting. He folds back his wings, and holds the paper.

import { play } from '/kit/engine.js';
import { RIGS, deed, host, before } from './cast.js';

play({ length: 14, rigs: RIGS, before, words: { col: '#ffe7b8' }, captions: [[['“My imps are hungry, little king.', 'Feed them.”'], 8.1, 10.3, 10.65]],
  names: [{ name: 'Demon Lord', under: 'Master of the Imp Hordes', t0: 11.4, t1: 13.6, t2: 14.2, y: 1196, px: 70, col: '#ffc463' }], scenes: [[0, 4.3, deed], [4.3, 99, host]] });
