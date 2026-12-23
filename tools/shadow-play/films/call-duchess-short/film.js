// CALL-DUCHESS, the short call: her head goes down with all of it hanging in her horns, and she is on us; the same scenes at their own times (`call-duchess/scenes.js`).
import { play } from '/kit/engine.js';
import { before, hill, run } from '/kit/films/call-duchess/scenes.js';

const CUT = 0.46, at = (t) => (t < CUT ? 5.78 + t : 7.2 + t);
play({ length: 1.6, fps: 24, rigs: {}, before: (t, P) => before(at(t), P), scenes: [[0, CUT, (t, G, A) => hill(at(t), G, A)], [CUT, 99, (t, G, A) => run(at(t), G, A)]] });
