// KING-FIRST 6 (docs/notes/king-first-6.md): for a case of `test/nemesis-regression.test.ts` (army, seed, tier, waves), the waves its greedy
// player wins at each level from the one given up, played exactly as that test plays them (the switches off, the balance tools' player),
// so a case lost at its first wave can be redrawn at the lowest level that plays all its waves.
//
//   node tools/king-first/nem-levels.mjs <army> <from level> <seed> <tier> <waves> [to level]
import { fight, playOut } from '../../src/sim/battle';
import { armyRun, finish, noteFight, startStage } from '../../src/sim/run';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { maybeSpells, savedAt } from '../autoplay';
import { FIELD_HAZARDS } from '../../src/sim/fieldTraps';
import { LAND_TERRAIN } from '../../src/sim/landTerrain';
import { LAND_SENSE, ROAD_SENSE } from '../../src/sim/landSense';
import { TRAIT_PERKS } from '../../src/sim/traits';
import { ARMY_WEAKNESS } from '../../src/sim/armyWeakness';

FIELD_HAZARDS.on = false;
LAND_TERRAIN.on = false;
LAND_SENSE.on = false;
ROAD_SENSE.on = false;
TRAIT_PERKS.on = false;
ARMY_WEAKNESS.on = false;
const party = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const [army, from, seed, tier, waves, to] = [process.argv[2], ...process.argv.slice(3).map(Number)];
for (let level = from; level <= (to || from + 20); level++) {
  const meta = savedAt(level, party, seed);
  const run = armyRun(seed, army, party, undefined, tier);
  let won = 0;
  while (!run.over && won < waves) {
    autoRound(run, meta, false);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    fight(b);
    maybeSpells(b, meta);
    playOut(b);
    noteFight(run, b);
    finish(run, b.phase === 'won');
    if (b.phase !== 'won') break;
    won++;
  }
  console.log(`${army} L${level} seed ${seed} tier ${tier}: ${won}/${waves} waves won`);
  if (won === waves) break;
}
