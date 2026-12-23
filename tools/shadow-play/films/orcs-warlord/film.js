// ORCS-WARLORD: "The Red Tusk Rides". It opens inside the war-drum: its skin fills the picture, and is struck. We fall back from it, and the skin
// is the sun, the warband marching across it. The warlord comes between two fires, roars, and swings his axe at the sun: it booms.

import { play } from '/kit/engine.js';
import { RIGS, LIT, march, comes, shout, blow, before } from './cast.js';

play({ length: 15, rigs: { ...RIGS, lit: LIT }, before, words: { col: '#ffe3bd' }, captions: [[['Drums.'], 1.2, 2.9, 3.3], [['Smoke on the horizon.'], 3.9, 6.2, 6.7]],
  names: [{ over: 'The Orc Warband', name: 'The Red Tusk Rides', t0: 4.5, t1: 6.3, t2: 6.8, y: 235, px: 50, col: '#ffdca6' }, { name: 'Orc Warlord', under: 'Lord of the Red Tusk', t0: 11.75, t1: 14.6, t2: 15.2, y: 1158, px: 70, col: '#ffc06a' }],
  scenes: [[0, 6.93, march], [6.93, 8.9, comes], [8.9, 10.62, shout], [10.62, 99, blow]] });
