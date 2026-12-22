// LABYRINTH-WARLORD: "The Labyrinth". The maze cut through like a doll's house: a knight runs its passages with a torch while the walls move about him,
// and something keeps pace on the floor below. Then every stone of it slides into one place, and the maze has a face.

import { play } from '/kit/engine.js';
import { RIGS, maze, face, champion, before } from './cast.js';

play({ length: 15, rigs: RIGS, before, words: { col: '#ffeccb' }, captions: [[['The walls move.'], 0.7, 2.9, 3.3], [['“No one leaves the maze.', 'No one.”'], 6.9, 9.3, 9.55]],
  names: [{ name: 'Minotaur Champion', under: 'Champion of the Labyrinth', t0: 12.2, t1: 14.6, t2: 15.2, y: 1176, px: 52, col: '#ffcf85' }], scenes: [[0, 6.45, maze], [6.45, 9.85, face], [9.85, 99, champion]] });
