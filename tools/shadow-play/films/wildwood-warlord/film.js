// WILDWOOD-WARLORD: "The Wildwood". It opens under the ground: a ranger walks above, and each step rings along the roots, which lean to hear it. They
// take him. Then the whole picture is turned over, and what hung down as roots stands up as antlers, with a lord beneath them.

import { play } from '/kit/engine.js';
import { RIGS, under, lord, before } from './cast.js';

play({ length: 14.5, rigs: RIGS, before, words: { col: '#eff7cf' }, captions: [[['The roots are listening.'], 1.2, 4.1, 4.6], [['The old grove has waited', 'long for this spear.'], 8.0, 10.5, 10.9]],
  names: [{ name: 'Grove Spearlord', under: 'Spear of the Old Grove', t0: 11.9, t1: 14.1, t2: 14.7, y: 1176, px: 60, col: '#e6f08a' }], scenes: [[0, 6.1, under], [6.1, 99, lord]] });
