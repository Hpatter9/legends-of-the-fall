// The Nemesis War (`docs/notes/nemesis-1.md`) adds hooks to the fight (`Unit.nem`, the damage-taken step, the ailments' immunities) and a
// nemesis may take a foe's place in an army's wave. A fight with no nemesis in it must play out exactly as it did before: these twelve army
// waves were played on the code as it stood before the War's hooks landed (main 0.376.0), and their outcomes are pinned here.
// (BATTLE-FEEL, docs/notes/battle-feel.md, re-pinned three of the eight from
// the test's own output: a melee hero now walks for the foe it can strike soonest, and changes places with a still shooter of its own in a gap.) (HEROES-JOIN 2, docs/notes/heroes-join-2.md, re-pinned them again from the test's own
// output: eleven more heroes in the roster move the pools and means the fights are sized against.) (HEROES-JOIN, docs/notes/heroes-join.md, re-pinned them from the test's
// own output: nine more heroes in the roster move every hero's pools, which the fights are sized against.)

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ARCANA_SHARE } from '../src/sim/abilities';
import { fight, playOut, BLOW_EVEN, MOVE_EVEN } from '../src/sim/battle';
import { FOUR } from '../src/sim/levels';
import { armyRun, finish, noteFight, PARTY, startStage } from '../src/sim/run';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { maybeSpells, savedAt } from '../tools/autoplay';
import { FIELD_HAZARDS } from '../src/sim/fieldTraps';
import { LAND_TERRAIN } from '../src/sim/landTerrain';
import { UNITS } from '../src/sim/units';
import { LAND_SENSE, ROAD_SENSE } from '../src/sim/landSense';
import { TRAIT_PERKS } from '../src/sim/traits';
import { ARMY_WEAKNESS } from '../src/sim/armyWeakness';
import { FOES_TIRE } from '../src/sim/foesTire';
import { NEMESIS } from '../src/sim/nemesis';
import { RUN_EVENTS } from '../src/sim/events';

// (the Nemesis War is off in the game (OWNER-LIST B, `NEMESIS`); this file keeps the War's own rules, run with it on, for its return)
before(() => void (NEMESIS.on = true));
after(() => void (NEMESIS.on = false));
// (and its recorded runs were played with the events between waves, also off in the game now, `RUN_EVENTS`)
before(() => void (RUN_EVENTS.on = true));
after(() => void (RUN_EVENTS.on = false));

// (LIVING-FIELDS: these fights were recorded before the land's traps and hazards, `fieldTraps.ts`; the set's one switch is off here, so every
// fight is laid as it was and plays as recorded)
FIELD_HAZARDS.on = false;
// (LAND-IDENTITY: nor had the lands' own terrain been laid thicker, `landTerrain.ts`: the mire's pools are off here for the same reason.
//  What the two switches do to a fight is held by their own tests, `living-fields-traps` and `land-terrain`.)
LAND_TERRAIN.on = false;
// (MAP-SENSE: nor was the ground put in order, `landSense.ts`, nor the Knight's health 291: the rule is off and his 300 put back, so every
//  fight plays as recorded and nothing else has moved. The rule is held by its own test, `map-sense`.)
LAND_SENSE.on = false;
ROAD_SENSE.on = false;
(UNITS.knight as { hp: number }).hp = 300;
// (TRAIT-PERKS: nor had the traits their perks, `traitPerks.ts`: with the switch off they are the old small bonuses, so every fight plays as
//  recorded. What the perks do is held by their own tests, `trait-perks` and `traits`.)
TRAIT_PERKS.on = false;
// (ARMY-WEAKNESS: nor had the armies their weaknesses and resistances, `armyWeakness.ts`: off here, so every army fight plays as recorded.
//  What the rule does is held by its own test, `army-weakness`.)
ARMY_WEAKNESS.on = false;
// (FIX-PAID 2: nor was every quickening of a hero's step counted whole, `MOVE_EVEN` in `battle.ts`: off here, so a hasted or fleet-footed
//  hero steps on the tick as it did and every fight plays as recorded. The rule is held by its own test, `fix-paid-moves`.)
MOVE_EVEN.on = false;
// (FIX-PAID 2: nor were a rune's and a Boon's faster blows counted whole (`BLOW_EVEN`), nor was an Arcana rune's skill power a true share of
//  the skill (`ARCANA_SHARE`; the greedy player of `daily` wears one): off here. Both are held by their own test, `fix-paid-relics-2`.)
BLOW_EVEN.on = false;
ARCANA_SHARE.on = false;
// (FOES-TIRE: nor did the foes' healing fade as a fight went on, `foesTire.ts`: off here, so a long fight against a foe that heals plays as
// recorded; the rule has its own tests in `foes-tire.test.ts`.)
FOES_TIRE.on = false;
// (PARTY-FOUR: nor did a run field four heroes, each a little stronger, `docs/notes/party-four.md`: the size and the lift are put back here, so
//  every fight plays as recorded. The rule is held by its own test, `party-four`.)
FOUR.lift = () => 1;
PARTY.size = 5;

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
  // (KING-FIRST 6: 16 to 20, the lowest level at which the good hand-casting player, the balance tools' player since hand casting, plays all nine
  // waves; at 16 to 19 it falls in the first, `node tools/king-first/nem-levels.mjs undead 16 3 0 9`)
  ['undead', 20, 3, 0, 9],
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
// (KING-FIRST 6, docs/notes/king-first-6.md, re-pinned every case: the balance tools' player is the good hand-casting player (1.5 s, four casts
// a wave) and a fight starts with four mana; the Orc Warband and the Undead Legion eased. No nemesis rule moved. The Undead case is redrawn
// at level 20 (above). The Labyrinth's case plays its whole run again once its first wave lost its gorgon and the army was retuned for the
// good hand-casting player (between, a bare party at any level lost that wave); the Ogres' case falls in its first wave, as it already did.
// docs/notes/king-first-6.md.)
// (KING-FIRST 7, docs/notes/king-first-7.md, re-pinned the two Orc Warband cases from the test's own output: the army's start 0.47 to 0.44 for
// the new starting groups. No nemesis rule moved: the same waves are won.)
// (DECREES-GONE, docs/notes/decrees-gone.md, re-pinned the Undead's first wave and the Labyrinth's third: the tools' player cast the Iron Stag's
// Decree in them. The build before, its Decree switched off (BOT_DECREE=0), plays these very fights. No nemesis rule moved.)
const PINNED: string[] = [
  '1:won 17400 2/0 2694421952 | 2:won 11100 2/0 3689246739 | 3:won 23300 3/0 1738812575 | 4:won 10900 4/0 3278861086 | 5:won 16800 4/0 3075128673 | 6:won 23500 4/0 457926732 | 7:won 25500 4/0 1012860023 | 8:won 32500 3/0 3766332357 | 9:won 28000 4/0 454937732',
  '1:won 15600 2/0 3306372878 | 2:won 7600 2/0 3313914536 | 3:won 13800 3/0 186424687 | 4:won 10700 3/0 507271068 | 5:won 14500 4/0 2528947753 | 6:won 19900 4/0 2082276392 | 7:won 22400 4/0 3824313829 | 8:won 19800 4/0 191754534 | 9:won 15700 4/0 1935791629',
  '1:won 54500 1/0 3689010802 | 2:won 38400 1/0 3544137995 | 3:won 22000 2/0 4270365292 | 4:won 27000 3/0 1867263680 | 5:won 19300 4/0 4116957624 | 6:won 32400 4/0 4238996665 | 7:won 22200 4/0 2016251834 | 8:won 68000 3/0 3132173145 | 9:won 22800 4/0 1291959575',
  '1:won 18300 2/0 597528588 | 2:won 9900 2/0 3705349462 | 3:won 13600 2/0 646346694 | 4:won 16300 2/0 1726111326 | 5:won 14000 2/0 1591870435 | 6:won 19000 3/0 1866178592 | 7:won 21800 4/0 755554641 | 8:won 19200 5/0 2159237124 | 9:won 16500 5/0 1188448829',
  '1:won 16100 2/0 4162856438 | 2:won 13300 2/0 2290501861 | 3:won 24100 3/0 329879116 | 4:won 11600 3/0 1114694090 | 5:won 14600 3/0 1022458327 | 6:won 20000 4/0 2250107366 | 7:won 17600 5/0 1833347179 | 8:won 34500 3/0 2848241291 | 9:won 19100 5/0 2507694404',
  '1:won 16400 2/0 3510234472 | 2:won 16800 2/0 1509873831 | 3:won 19100 2/0 3324311191 | 4:won 19500 2/0 2915988923 | 5:won 39000 3/0 1735325115 | 6:won 16500 4/0 363484684',
  '1:won 29300 2/0 1625391719 | 2:won 38100 2/0 2670998727 | 3:won 34100 2/0 4185103583 | 4:won 22600 4/0 3934412844 | 5:won 30700 5/0 988496584 | 6:won 17700 5/0 3781168195 | 7:won 23700 5/0 18113315 | 8:won 46000 3/0 2222879963 | 9:won 27700 5/0 3643090551',
  '1:lost 120000 2/1 4194072770',
];
