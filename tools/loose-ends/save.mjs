// LOOSE-ENDS: the save walked (copied from NEW-PLAYER-REVIEW 2's walk, tools/new-player-2/save.mjs on its branch): a few hours in.
import { midSave } from '../hero-field/lib.mjs';
// (a few hours in: the first three armies beaten, the Orc Warband on Hard too, the fourth begun: 17 stars, so the Castle (6), the Last
//  Stand (12) and the Calamity (16) are open, as a player's would be by then)
const base = midSave();
export const SAVE = { ...base, crowns: 12000, stones: 40, bestStage: 40, armies: {
  orcs: { waves: 15, best: 15, won: 15, clears: 2, stars: {}, met: { 0: 7, 1: 7 }, hard: { 1: { won: 15, clears: 1 } } },
  undead: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7, 1: 3 }, hard: { 1: { won: 9, clears: 0 } } },
  beasts: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } },
  wildwood: { waves: 15, best: 8, won: 7, clears: 0, stars: {}, met: { 0: 1 } },
}, armySeen: ['orcs', 'undead', 'beasts', 'wildwood'], opened: ['undead', 'beasts', 'wildwood'], king: { xp: 2600, told: 99 } };
// (DEALER=1: the Gloaming Dealer stands at Hester's stall, as after a Calamity guardian falls: the only way he comes, so with the Calamity
//  hidden the walk has to set it to see him)
if (process.env.DEALER) SAVE.stall = { day: 0, sold: {}, spent: 0, dealerDue: true };
