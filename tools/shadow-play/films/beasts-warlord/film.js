// BEASTS-WARLORD: "The Thundering Herd". It opens at a run and hardly stops: the packs over the harvest fields, the grass lying flat behind them in a
// line that points at the keep. They pour over a hill with a ruin on it. The hill opens an eye: it was his back, the ruin his crown.

import { play } from '/kit/engine.js';
import { RIGS, grass, run, hill, king, before } from './cast.js';

play({ length: 15, rigs: RIGS, before, words: { col: '#fff0cf' }, captions: [[['The grass lies flat.'], 0.8, 2.9, 3.3], [['It points at the keep.'], 3.7, 5.8, 6.2]],
  names: [{ name: 'Boar King', under: 'King of the Thundering Herd', t0: 12.2, t1: 14.6, t2: 15.2, y: 1176, px: 74, col: '#ffd27a' }], scenes: [[0, 6.4, run], [6.4, 10.7, hill], [10.7, 99, king]] });
