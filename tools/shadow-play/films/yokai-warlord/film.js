// YOKAI-WARLORD: "The Yokai Night Parade". A fan snaps open in the dark, and the parade walks across it under the moon, sideways, as on a picture
// scroll; where it has passed the cherry is bare. The fan snaps shut. It was in the Oni King's hand.

import { play } from '/kit/engine.js';
import { RIGS, parade, king, before } from './cast.js';

play({ length: 14, rigs: RIGS, before, words: { col: '#ffe6e6' }, captions: [[['Where the parade walks,', 'the blossom dies.'], 1.7, 5.0, 5.5]],
  names: [{ name: 'Oni King', under: 'Lord of the Night Parade', t0: 11.3, t1: 13.6, t2: 14.2, y: 1176, px: 78, col: '#ffb08a' }], scenes: [[0, 6.75, parade], [6.75, 99, king]] });
