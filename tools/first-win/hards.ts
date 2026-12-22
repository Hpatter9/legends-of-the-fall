// SECOND-HOUR: how honest is the War Room's word on the first armies' Hards? A young party (its band of three and the first ravens' three)
// with its heroes at a level, the Mage Tower and the Reliquary standing, tries each Hard once a save. hards.mjs runs it over the cores.
import '../living-fields/switch';
import { ARMIES } from '../../src/sim/armies';
import { armyChallenge } from '../../src/sim/armyChallenge';
import { xpFor } from '../../src/sim/levels';
import { pullOnce, type Meta } from '../../src/sim/meta';
import { kindPower } from '../../src/sim/power';
import { armyRun } from '../../src/sim/run';
import { suggestParty } from '../../src/sim/suggest';
import { newSaveMeta, playWaves } from '../autoplay';
const [part, parts, SAVES, LO, HI] = process.argv.slice(2).map(Number);
const out: unknown[] = [];
let i = 0;
for (let level = LO; level <= HI; level++) for (let s = 0; s < SAVES; s++) for (const a of ARMIES.slice(0, 3)) {
  if (i++ % parts !== part) continue;
  const m = newSaveMeta(5000 + s * 7, s % 3);
  m.firstSteps = { done: [], ran: true } as Meta['firstSteps'];
  m.stones = 9;
  for (let k = 0; k < 9 && m.unlocked.length < 6; k++) pullOnce(m);
  for (const k of m.unlocked) m.xp[k] = xpFor(level);
  // (CASTLE=rich: the crowns of the second hour all spent on what makes heroes stronger; else the buildings the camp calls for, no more)
  Object.assign(m.castle, { sanctum: 1, heroHall: 1, mageTower: 1, armoury: 1 }, process.env.CASTLE === 'rich' ? { barracks: 4, armoury: 4, library: 3, mageTower: 3 } : {});
  for (const x of ARMIES.slice(0, 3)) m.armies[x.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } as Meta['armies'][string];
  m.party = suggestParty(m.unlocked, 5, (k) => kindPower(m, k));
  const { strength, target, label } = armyChallenge(m, a, 1);
  const run = armyRun(77 * s + level * 13 + 5, a.id, m.party, m.castle, 1);
  const won = playWaves(m, run, m.castle);
  out.push([a.id, level, label, +(strength / target).toFixed(3), !!run.cleared, won]);
}
console.log(JSON.stringify(out));
