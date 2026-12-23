// CALL-DUCHESS, the whole call (`scenes.js` says what is seen).
import { play } from '/kit/engine.js';
import { before, hill, run, RUN } from '/kit/films/call-duchess/scenes.js';

play({ length: 8.8, fps: 24, rigs: {}, before, names: [{ name: 'Duchess', under: 'the Burden-Bearer', t0: 3.75, t1: 5.1, t2: 5.4, y: 1180, px: 74, col: '#ffe3b0', sub: '#c9b7a0' }], scenes: [[0, RUN, hill], [RUN, 99, run]] });
