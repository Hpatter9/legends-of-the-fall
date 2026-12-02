// The Nemesis War (`docs/notes/nemesis-1.md`) adds hooks to the fight (`Unit.nem`, the damage-taken step, the ailments' immunities) and a
// nemesis may take a foe's place in an army's wave. A fight with no nemesis in it must play out exactly as it did before: these twelve army
// waves were played on the code as it stood before the War's hooks landed (main 0.376.0), and their outcomes are pinned here, as
// `stand-regression.test.ts` pins the ordinary fights for the Last Stand. (BATTLE-FEEL, docs/notes/battle-feel.md, re-pinned three of the eight from
// the test's own output: a melee hero now walks for the foe it can strike soonest, and changes places with a still shooter of its own in a gap.) (HEROES-JOIN 2, docs/notes/heroes-join-2.md, re-pinned them again from the test's own
// output: eleven more heroes in the roster move the pools and means the fights are sized against.) (HEROES-JOIN, docs/notes/heroes-join.md, re-pinned them from the test's
// own output: nine more heroes in the roster move every hero's pools, which the fights are sized against.)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight, playOut } from '../src/sim/battle';
import { armyRun, finish, noteFight, startStage } from '../src/sim/run';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { maybeSpells, savedAt } from '../tools/autoplay';
import { FIELD_HAZARDS } from '../src/sim/fieldTraps';
import { LAND_TERRAIN } from '../src/sim/landTerrain';
import { TRAIT_PERKS } from '../src/sim/traits';
import { ARMY_WEAKNESS } from '../src/sim/armyWeakness';

// (LIVING-FIELDS: these fights were recorded before the land's traps and hazards, `fieldTraps.ts`; the set's one switch is off here, so every
// fight is laid as it was and plays as recorded)
FIELD_HAZARDS.on = false;
// (LAND-IDENTITY: nor had the lands' own terrain been laid thicker, `landTerrain.ts`: the mire's pools are off here for the same reason.
//  What the two switches do to a fight is held by their own tests, `living-fields-traps` and `land-terrain`.)
LAND_TERRAIN.on = false;
// (TRAIT-PERKS: nor had the traits their perks, `traitPerks.ts`: with the switch off they are the old small bonuses, so every fight plays as
//  recorded. What the perks do is held by their own tests, `trait-perks` and `traits`.)
TRAIT_PERKS.on = false;
// (ARMY-WEAKNESS: nor had the armies their weaknesses and resistances, `armyWeakness.ts`: off here, so every army fight plays as recorded.
//  What the rule does is held by its own test, `army-weakness`.)
ARMY_WEAKNESS.on = false;

const party = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];

/** An army run's first `waves` waves as the greedy player plays them: each wave's outcome, time, the standing on each side and the stream. */
function signature(army: string, level: number, seed: number, tier: number, waves: number): string[] {
  const meta = savedAt(level, party, seed);
  const run = armyRun(seed, army, party, undefined, tier);
  const out: string[] = [];
  while (!run.over && out.length < waves) {
    autoRound(run, meta, false);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    fight(b);
    maybeSpells(b, meta);
    playOut(b);
    const alive = (side: string) => b.units.filter((x) => x.alive && x.side === side).length;
    out.push(`${run.stage}:${b.phase} ${b.t} ${alive('hero')}/${alive('foe')} ${b.rng}`);
    noteFight(run, b);
    finish(run, b.phase === 'won');
  }
  return out;
}

const CASES: [string, number, number, number, number][] = [
  ['orcs', 4, 1, 0, 9],
  ['orcs', 14, 2, 0, 9],
  ['undead', 16, 3, 0, 9],
  ['undead', 30, 4, 1, 9],
  ['beasts', 24, 5, 0, 9],
  ['wildwood', 32, 6, 0, 6],
  ['labyrinth', 45, 7, 0, 9],
  ['ogres', 55, 8, 0, 9],
];

test('army waves with no nemesis play out as they did before the Nemesis War', () => {
  const got = CASES.map(([army, level, seed, tier, waves]) => signature(army, level, seed, tier, waves).join(' | '));
  assert.deepEqual(got, PINNED);
});

// (KING-FIRST 1, docs/notes/king-first-1.md, re-pinned every case: the balance tools' player casts the Iron Stag's school, whose spells are
// now Shield Bash, Shield, Rally... and which the Mage Tower teaches by its new rows. No nemesis rule moved: the same waves are won.)
const PINNED: string[] = [
  '1:won 18200 2/0 1430750612 | 2:won 12200 2/0 594009586 | 3:won 23000 3/0 1738812575 | 4:won 12300 4/0 1383354076 | 5:won 24700 4/0 292021205 | 6:won 26300 3/0 1657656875 | 7:won 27500 4/0 2148648969 | 8:won 32500 4/0 671095204 | 9:won 28000 4/0 390996535',
  '1:won 16900 2/0 2042701538 | 2:won 8600 2/0 2682078866 | 3:won 13800 3/0 186424687 | 4:won 12000 3/0 2906731354 | 5:won 16300 4/0 633440743 | 6:won 26000 4/0 58886988 | 7:won 22500 4/0 33299809 | 8:won 21500 4/0 63872140 | 9:won 19200 4/0 608179092',
  '1:won 60900 1/0 4129022881 | 2:won 42800 1/0 1584689788 | 3:won 23500 2/0 4270365292 | 4:won 26300 3/0 1867263680 | 5:won 19700 4/0 2221450614 | 6:won 34300 4/0 4111114271 | 7:won 25600 4/0 688639297 | 8:won 52600 4/0 3323996736 | 9:won 27200 4/0 3691419861',
  '1:won 17800 2/0 1229364258 | 2:won 10600 2/0 3705349462 | 3:won 16200 2/0 3045806980 | 4:won 16100 2/0 1094275656 | 5:won 12500 2/0 2855541775 | 6:won 19600 3/0 34612779 | 7:won 23700 4/0 691613444 | 8:won 19400 5/0 1527401454 | 9:won 16500 5/0 3651850312',
  '1:won 15300 2/0 2331290625 | 2:won 16800 2/0 962889324 | 3:won 22100 3/0 3425116269 | 4:won 14600 3/0 3450213179 | 5:won 14000 3/0 1654293997 | 6:won 20200 4/0 3513778706 | 7:won 17900 5/0 3033077322 | 8:won 35700 4/0 2152464424 | 9:won 19900 5/0 3075588877',
  '1:won 16300 2/0 2942339999 | 2:won 16800 2/0 1509873831 | 3:won 16000 2/0 356956432 | 4:won 21400 2/0 3483883396 | 5:won 29100 3/0 1295313036 | 6:won 14400 4/0 2890827364',
  '1:won 36200 2/0 3960910808 | 2:won 42300 2/0 3806787673 | 3:won 36300 3/0 2793549849 | 4:won 30500 4/0 79457627 | 5:won 33900 5/0 2756121200 | 6:won 17900 5/0 1317766712 | 7:won 25900 5/0 1785737931 | 8:won 47700 4/0 1527103096 | 9:won 28800 5/0 1747583541',
  '1:lost 17200 0/3 1121564517',
];
