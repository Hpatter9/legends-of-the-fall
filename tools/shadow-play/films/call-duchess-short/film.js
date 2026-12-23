// CALL-DUCHESS, the short call: a breath of the charge from beside her, and she is on us; the same scenes at their own times (`call-duchess/scenes.js`).
import { play } from '/kit/engine.js';
import { before, SCENES } from '/kit/films/call-duchess/scenes.js';

const CUT = 0.42, at = (t) => (t < CUT ? 6.8 + t : 7.3 + t), scene = (t, G, A) => SCENES.find(([a, b]) => at(t) >= a && at(t) < b)[2](at(t), G, A);
play({ length: 1.6, fps: 24, rigs: {}, before: (t, P) => before(at(t), P), scenes: [[0, 99, scene]] });
