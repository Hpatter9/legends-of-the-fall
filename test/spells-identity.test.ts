// RPG-SPELLS batches 0 and 1 (docs/notes/spells-b01.md): the fixed skill keys and the movement and battlefield toolkit change no
// fight. Seeded fights of every mode, and a fight for each hero at level 1, 10 and 30, play out exactly as on main before the
// batches: every event of every tick and every fighter's end state (`tools/spells/identity.ts`; the fixture was recorded on main's
// code). A later batch that gives a hero a toolkit move re-records the scenarios it moves, and says so here.
// Batch 2 (the healers, docs/notes/spells-b2.md) re-recorded field30, bosses, armyFoes, spells, lands, army, heroes10 and heroes30: each has the
// Cleric, High Priestess, Wanderer or Druid at level 10 or more. The `...Others` scenarios, whose teams never hold them, were recorded on main's
// code before the batch and did not move.
// Batch 3 (the tanks and supports, docs/notes/spells-b3.md) re-recorded field1, field30, bosses, armyFoes, spells, lands, army, heroes1,
// heroes10 and heroes30: each has the Knight, Paladin, Peasant, Juggernaut, Samurai Commander, Wolf Bard or Tyrant (field1 and heroes1 at level 1,
// where the Paladin's Divine Smite and the Juggernaut's Seismic Slam are skill 1). The `...Others` scenarios now leave those seven out of every team
// (recorded on main's code before the batch) and did not move; daily, tower and calamity did not move either.
// Batch 4 (the melee heroes, docs/notes/spells-b4.md) re-recorded field30, bosses, armyFoes, spells, lands, heroes10 and heroes30: each has
// one of the ten at level 10 or more (their skill 1s did not change, so the level-1 scenarios did not move). The `...Others` scenarios now leave
// the ten out of every team (recorded on main's code before the batch) and did not move; nor did field1, army, daily, tower, calamity or heroes1.
// Batch 5 (the ranged heroes and summoners, docs/notes/spells-b5.md) re-recorded field1, field30, bosses, armyFoes, spells, heroes1, heroes10 and
// heroes30: each has one of the eight (field1 and heroes1 at level 1, where the Siege Bot's Bombard, which now throws, is skill 1). The
// `...Others` scenarios now leave the eight out of every team (recorded on main's code before the batch) and did not move; nor did lands, army,
// daily, tower or calamity.
// Batch 6 (the casters, docs/notes/spells-b6.md) re-recorded field1, field30, bosses, armyFoes, spells, lands, army, heroes1, heroes10 and
// heroes30: each has one of the six (field1 and heroes1 at level 1, where the Warlock's Eldritch Blast, skill 1, now shoves). The `...Others`
// scenarios now leave the six out of every team (recorded on main's code before the batch) and did not move; nor did daily, tower or calamity.
// (The Yokai Witch, which borrowed the Warlock's Hex, keeps the old Hex.)
// Batch 7 (the monster heroes, docs/notes/spells-b7.md) re-recorded field1, field30, bosses, armyFoes, spells, lands, army, heroes1, heroes10 and
// heroes30: each has one of the ten. The `...Others` scenarios now leave the ten out of every team (recorded on main's code before the batch)
// and did not move; nor did daily, tower or calamity. (The foes that borrow their moves, the wolf packs, the maze minotaurs and gorgons,
// the grove satyrs, the yokai and the Nine-Tailed Fox, keep the old ones: `monsterKits` puts the new ones on the heroes' own kits only.)
// SUMMON-TIMERS (the owner's ask: summons and shapeshifts on a timer, kept from wave to wave; docs/notes/summon-timers.md) re-recorded field30,
// bosses, spells, heroes10 and heroes30: each has the Druid, Beastmaster, Reaper, Samurai Commander, Werewolf, Kitsune or Demon Swordsman at
// level 10 or more, whose wraith, standard and shapes now last longer. The `...Others` scenarios now leave those seven out of every team
// (recorded on main's code before this work) and did not move; nor did field1, armyFoes, lands, army, daily, tower, calamity or heroes1.
// RELICS-2 (the owner's approved relic redesign, docs/notes/relics-2.md) re-recorded army and daily: the greedy player finds and buys the
// new relics on the way. Only those moved.
// (SKILLS-1, the owner-approved skills overhaul's batch 2, docs/notes/skills-1.md, re-recorded every scenario: field1, field30, bosses, armyFoes,
// spells, lands, army, daily, tower, calamity, heroes1, heroes10, heroes30 and the five `...Others`. Every hero's skills now cost and cool by
// their class, a breath follows each cast and the AI saves for its heavier skill, so every fight with a hero in it moves; batch 1, the rules as
// data, moved none of them.)
// (SKILLS-1 batch 3, the owner's rule that a rank gives health and attack only, docs/notes/skills-1.md, re-recorded army (also for the Undead
// Legion's new start), daily, tower, heroes1,
// heroes10, heroes30 and the three `heroes...Others`: each fields merged heroes (the hero scenarios place grades 1 to 3), whose tier skills went;
// every scenario of grade-1 heroes kept its hash)
// (SKILLS-4, the skills overhaul's batch 4, docs/notes/skills-4.md: every hero's skill 3, open from level 20, re-recorded the scenarios with heroes at
// level 20 or more: field30, field30Others, heroes30, heroes30Others, bosses, armyFoes, spells (each at level 30) and army (saves at 30 to 70). field1, field1Others, heroes1, heroes1Others, heroes10, heroes10Others, lands (level 10), daily and tower (fresh saves) and
// calamity kept their hashes)
// (STATS-2, the D&D stats design's batch 2, docs/notes/stats-2.md: the scores move a fight once a hero is above level 1, rank 1 or grade 1 (health by
// CON, blows and skills by their ability, the level curve trimmed by the roster's mean, score steps from ranks, grades, talents and gear).
// Re-recorded field30, bosses, armyFoes, spells, lands, army, daily, tower, heroes1, heroes10, heroes30, field30Others, heroes1Others,
// heroes10Others and heroes30Others, each by the test's own hash (heroes1 and heroes1Others place grades 1 to 3; daily and tower merge). field1,
// field1Others and calamity, whose heroes fight at level 1, grade 1, kept their hashes.)
// (STATS batch 4, "AC and the blow", docs/notes/stats-4.md, re-recorded every scenario: every ordinary blow now rolls a d20 against Armour
// Class (hit, glance, miss, a natural 20's crit), every fighter rolls initiative, and the dodges and tall grass are Armour Class, so every
// fight moves. The new hashes: field1 f4056537, field30 7d034326, bosses 9e2b65c5, armyFoes e89121a1, spells f4717b49, lands adc0c56e, army
// 4786e20f, daily 91719bb0, tower ea2146ad, calamity c67b2edc, heroes1 3b09182f, heroes10 37137eda, heroes30 5999677b,
// field1Others 09784271, field30Others d8cc41cd, heroes1Others 0b1df526, heroes10Others 86849ad8, heroes30Others 3f22ac1d.)
// (STATS batch 5, "Saves", docs/notes/stats-5.md, re-recorded every scenario: a saving throw rolls in every fight with an ailment, a shove or
// a blast (the shoves' contest of STR too), and the Warlock's, Time Witch's and Minotaur's ultimates moved. The new hashes: field1 ef2178ff,
// field30 0e8052fa, bosses ffdc9d19, armyFoes 8a538bb0, spells fcfa8d15, lands ddce5cb5, army 4086d614, daily b6406a38, tower c73d90f1, calamity 5285c952, heroes1 2513606a, heroes10 c8342037, heroes30 d9b039e5, field1Others 90440262, field30Others dc95ac94,
// heroes1Others 032e5e9a, heroes10Others 6c1a3232, heroes30Others f444d8e4.)
// (STATS batch 6, "The rest", docs/notes/stats-6.md, re-recorded every scenario: every hero's pool now follows its CON or casting score, its
// cooldowns its INT and its ultimate's fill its CHA, the quick heroes flank and kite, and the control skills pick the weakest save, so every
// fight with a hero moves. The new hashes: field1 392597b5, field30 12598187, bosses dae9a64f, armyFoes f36c8b82, spells 0445658a, lands
// ca4f1ce0, army f76ccfc3, daily 4254748f, tower 07522e4a, calamity 3aa3b446, heroes1 923e83d2, heroes10 260564c4, heroes30
// 24a11513, field1Others 5828b6e0, field30Others c96281c2, heroes1Others 4718f845, heroes10Others 17eed86d, heroes30Others 46987872.)
// (the joint rebalance, the D&D stats design's batch 7 with the skills overhaul's batch 8, docs/notes/joint-rebalance.md, re-recorded every
// scenario: the foes fight at their tier's or depth's proficiency, the bosses with their blocks and saves, the families and the saves show,
// a hero's pool, cooldowns and fill count from +0, every mode is retuned and seventeen heroes' kits moved, so every fight moves. The new hashes:
// field1 81b0369e, field30 3f9b2a5e, bosses 11c33a36, armyFoes e3c7011a, spells 69b1d534, lands 99da4981, army d78fb13d, daily d00ddcc9, tower
// d1468e2a, calamity 18f58bc9, heroes1 58aac7f4, heroes10 9c513279, heroes30 526f4f47, field1Others f1bc7c9d, field30Others
// dd370f3f, heroes1Others d75813fa, heroes10Others c7f3b928, heroes30Others 1e0ab73b.)
// (the tactics, docs/notes/tactics.md, re-recorded every scenario: Advance together, the default, holds the strikers and the back line until the front line meets the foe, the foes of
// every band strike 2% harder in answer, and six heroes' kits were retuned for parity. The new hashes: field1 c4c76edd, field30 cf333734,
// bosses 017421d4, armyFoes 88cd9831, spells d961099b, lands aceefe84, army f4b8c46b, daily 5db72448, tower ff21fdcb, calamity 2e1e9aed, heroes1
// 63c68ffd, heroes10 04f5f766, heroes30 18918923, field1Others 0f677ef4, field30Others 6dcf91f2, heroes1Others 92b9bcd8, heroes10Others
// f0b63f3f, heroes30Others 4b47763c.)
// (the tactics' batch 6, docs/notes/tactics.md, re-recorded field1, field30, bosses, spells, heroes1, heroes10 and heroes30: Charge's edge, and
// the Kitsune's Alter Self and the Werewolf's Shapechange and Pounce trimmed for level-10 parity. The new hashes: field1 18bd549d, field30
// d624b730, bosses 1d33b673, spells 271f368b, heroes1 4034a1fa, heroes10 533e38b8, heroes30 d5449c96; every other scenario keeps its hash)
// (the tactics' batch 6 merged over FOE-STYLES, with the Great Sage's Arcane Surge filling faster for level-30 parity, re-recorded field1
// ccfaec2c, field30 a13ea4ae, bosses 1d6f9a2d, armyFoes a260d80f, spells 699db651, heroes1 5340f148, heroes10 375d0e79, heroes30 866d2923,
// field30Others 013dd38b and heroes30Others d17d85f6; every other scenario keeps main's hash)
// (KING-SPELLS batch 1, the owner-approved spell revamp, docs/notes/king-spells-b1.md, re-recorded `spells` alone: its damage spells now grow with the
// foes' health boost (`kingMight`). No other scenario casts a spell, and none moved.)
// (KING-SPELLS batch 4, docs/notes/king-spells-b4.md, re-recorded `spells` alone again: it casts each king's spell once, and the schools added
// fourteen. No other scenario moved.)
// (KING-SPELLS batch 6, docs/notes/king-spells-b6.md, re-recorded `daily` alone: `DAILY_START` 0.785 to 0.83, constants retuned for the default ruler's player. The armies' raised strengths are put back by value above, so no other scenario moved.)
// (HEROES-JOIN 2, docs/notes/heroes-join-2.md, re-recorded every scenario again from the tests' own output: eleven more heroes in the roster move the
// pool means, and the new heroes join the pool the fights draw on; the Knight's, Wanderer's, Priestess's and Tyrant's ultimates and the Mummy's skill 1 were retuned.)
// (BATTLE-FEEL, docs/notes/battle-feel.md, re-recorded every scenario but tower and calamity from the test's own output: a melee hero now walks
// for the foe it can strike soonest (`FAR_WALK`) and changes places with a still shooter of its own in a gap (`unjam`), and a skill's blow
// lands at least a third of its power through armour (`SKILL_FLOOR`). Tower and calamity kept their hashes.)
// (KING-FIRST 6, hand casting, docs/notes/king-first-6.md, re-recorded `daily` alone: the armies'
// strengths (the daily fights an army's foes at its strength), constants retuned for the good hand-casting player, as KING-SPELLS batch 6 did.
// No other scenario moved.)
// (FIX-RULES, docs/notes/fix-rules.md, re-recorded from the tests' own output every scenario with the Gorgon, the Falconer or the Shambler in it:
// the Gorgon's base health went from 205 to 226, the Falconer's from 174 to 168 and the Shambler's ultimate fills at 0.97 for 1.04, to keep
// the roster within its band once the Yokai's slip and a weakening's end were put right. Every scenario passed before those three numbers moved.)
// (FIX-LATE-GAME, the owner's yes, docs/notes/fix-late-game.md, re-recorded from the tests' own output the eleven scenarios with a demon in them left out over
// ground nobody stands on: it flies back in (`walksOf`), where it stood still to the end of the fight. Every other scenario keeps its hash.)
// (VOICE, the owner's ask for graver words, docs/design/voice.md, re-recorded `army` and `daily`: the bosses' cries at their second forms are in
// the fight's log, and their words changed (`bossPhases.ts`); with the old words put back, both keep their old hashes, so no fight moved)
import { ARCANA_SHARE } from '../src/sim/abilities';
import { BLOW_EVEN, MOVE_EVEN } from '../src/sim/battle';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { identityHashes } from '../tools/spells/identity';
import recorded from './fixtures/spells-identity.json';
import { BOSS_BIG } from '../src/sim/bossAttacks';
import { WEAK } from '../src/sim/weakness';
import { armyById } from '../src/sim/armies';
import { FIELD_HAZARDS } from '../src/sim/fieldTraps';
import { LAND_TERRAIN } from '../src/sim/landTerrain';
import { UNITS } from '../src/sim/units';
import { LAND_SENSE, ROAD_SENSE } from '../src/sim/landSense';
import { TRAIT_PERKS } from '../src/sim/traits';
import { ARMY_WEAKNESS } from '../src/sim/armyWeakness';
import { FOES_TIRE } from '../src/sim/foesTire';
import { RUNE_FLOOR } from '../src/sim/runGear';
import { ONE_RUNE } from '../src/sim/runes';
import { RUN_EVENTS } from '../src/sim/events';
import { FOUR } from '../src/sim/levels';
import { PARTY } from '../src/sim/run';

// (the events between a run's waves are off in the game (OWNER-LIST B, `RUN_EVENTS`); this file keeps their rules (and the fights recorded with them), run with them on, for their return)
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
// (RUNE-FLOOR: nor did a wave drop a rune at least and a boss two, `runGear.ts`: off here, as the greedy player wears what it finds, so more
//  runes make its later waves other fights (`army` and `calamity` move with it on). The floor is held by its own test, `rune-floor`.)
RUNE_FLOOR.on = false;
// (ONE-RUNE: the recorded fights' heroes wear three runes)
ONE_RUNE.on = false;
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

// (ONE-OF-EACH, the owner's rule of one unit of a hero on the field, docs/notes/one-of-each.md, re-recorded `army` and `daily`: the greedy player
// fields one of each kind, where it fielded two of a kind before; `daily` again for its foes' new start, `DAILY_START` 0.565; every other
// scenario keeps its hash)
// (SPELLS-RETUNE, the owner's call to tune the game for a player whose Auto casts the king's spells, docs/notes/spells-retune.md, re-recorded
// `daily` alone: the daily's foes start stronger (`DAILY_START` 0.565 to 0.76). The armies' and the Calamity's raised strengths are put back for this proof, and its greedy players cast no spells; every other
// scenario keeps its hash)
// (BOSS-BIG, the owner's ask for bosses with huge attacks, docs/notes/boss-big-attacks.md: the bosses' signature attacks, and the heroes'
// stepping out of their marks, are meant to move every fight with a boss in it. With them switched off every scenario plays as recorded;
// with them on, the scenarios with no boss (every field fight, every hero alone, the tower's and the Calamity's early floors) still do, so
// the dodge changes nothing where no boss has marked the ground. Only bosses, armyFoes, army and daily move.)
// (XP-SPLIT, the owner's ask for a fight's kill XP to be shared, docs/notes/xp-split.md, re-recorded `daily`: its greedy player levels its
// heroes from the XP of each fight as it goes, and the split moves which hero levels when, so its later fights move; every other scenario
// keeps its hash, the fights themselves are unchanged; then `tower` too, when the spire and the Calamity took the same split: its heroes level
// from their own run XP fight by fight. `calamity` did not move)
// (SPELLS-RETUNE, the owner's call to tune the armies for a player whose Auto casts the king's spells, docs/notes/spells-retune.md, raised the
// armies' Normal `start`. The `army` scenario plays the Undead Legion, the Infernal Host, the Golem Forge and the Yokai Night Parade on Normal:
// their recorded strengths are put back for this proof, as the ailments' proof does, and the Calamity's `CAL_SCALE.start` (0.435) with them. The greedy players cast no spells in
// either proof, `identityHashes`.)
// (SEVEN-SLOT GEAR, docs/notes/gear-build.md, re-recorded `calamity` alone (f3dc7098): its heroes start bare and wear the run's finds, and a
// find from the old trinkets now goes to its own slot of the seven, so a hero can wear more of them; every other scenario keeps its hash)
// (SEVEN-SLOT GEAR batch 4 re-recorded `calamity`, `daily` and `tower`, and batch 6 again over the tactics (calamity 1d879f22, daily 22ed0372, tower 2337ec08): a run started now finds runes, not pieces, and a won
// wave adds a rune of its own; the fights' own streams draw as before, but the heroes fight in other kit. Every other scenario keeps its hash)
// (SEVEN-SLOT GEAR batch 8, the balance, re-recorded `daily` alone (6992282b): DAILY_START 0.785 to 0.77 and runes at 0.7; every other scenario keeps its hash)
// (ORACLE-STILL, docs/notes/decrees-gone.md, re-recorded spells alone, the scenario that casts every spell: the first Renewal of a fight freezes every
// foe for 3 s. With that line off, every scenario keeps its hash. The new hash: spells c317ae70.)
const RECORDED_START: Record<string, number> = { undead: 1.48, infernal: 12.5, yokai: 14.2, golems: 14.6 };
function recordedStrengths<T>(fn: () => T): T {
  const was = Object.fromEntries(Object.keys(RECORDED_START).map((id) => [id, armyById(id)!.start]));
  for (const [id, v] of Object.entries(RECORDED_START)) (armyById(id) as unknown as { start: number }).start = v;
  try {
    return fn();
  } finally {
    for (const [id, v] of Object.entries(was)) (armyById(id) as unknown as { start: number }).start = v;
  }
}

// (FOE-STYLES, the owner's ask that every foe fight its own way, docs/notes/foe-styles.md, re-recorded every scenario on main 0.345.0, and
// `daily`, `tower` and `calamity` again on 0.349.0 (its runes and remedies): every scenario meets foes, and every foe now has a passive and a
// way of moving, the common ones retuned, the armies' starts, the daily's knobs with them; by the tests' own computation
// (`node tools/joint/run.mjs record --write`, and `army` and `bosses` from the test itself, whose put-back strengths that tool does not know
// since main 0.339). The new hashes: field1 e1902c7e, field30 0805df76, bosses c6f1850f, armyFoes 4098cb71, spells d89512c0, lands bae90a64,
// army fc40786d, daily 4f70a194, tower 94d881d8, calamity d9c9bc8a, heroes1 d5321e5c, heroes10 97713696, heroes30 15a1bbf5,
// field1Others 433f0011, field30Others 760831e8, heroes1Others 7941ba32, heroes10Others 563b72ce, heroes30Others fb2fb4a1)
// (HEROES-JOIN, the owner's ask that nine of the twenty new heroes join the roster, docs/notes/heroes-join.md, re-recorded every scenario from the
// tests' own output: the roster's pool means move every hero's pools, and the new heroes join the pool the fights draw on.)
// (TEN-LIVES, the owner's ask for ten lives in place of the two hearts, docs/notes/ten-lives.md, re-recorded `daily` alone (b33a60fc): it is the
// one scenario played with the hearts, which are the run's lives now, spent inside the fight; every other scenario keeps its hash)
// (FEWER-RUNES, the owner's ask for fewer, far stronger runes, docs/notes/fewer-runes.md, re-recorded `daily` (9d035692) and `calamity` (ff7af0a7)
// alone: they are the scenarios whose heroes wear runes, which now come less often and give more; every other scenario keeps its hash)
// (RUNE-WAVE-ONE, the owner's yes to a rune for the first wave, docs/notes/rune-wave-one.md, re-recorded `daily` (e42643a5) alone: its heroes
// wear a rune from wave 2; every other scenario keeps its hash)
// (RUNE-FLOAT, the owner's six rune kinds, half the drops and a bag of six, docs/notes/rune-float.md, re-recorded `daily` (5873945f), `tower`
// (f99b9287) and `calamity` (1e1d911d) alone: the scenarios whose heroes wear runes (the tower runs the Calamity's map engine); every other
// scenario keeps its hash)
// (TRAIT-PERKS, docs/notes/trait-perks.md, re-recorded field1, field30, bosses, armyFoes, spells, heroes1, heroes10, heroes30 and their
// "Others": the Mummy's base health went from 299 to 315, the director's retune to keep it within the hero table's band once the traits'
// old flat bonuses were gone. These are the scenarios with the Mummy in them; the traits play here with their switch off, as before.)
// (CALAMITY-GONE, the Calamity removed from the game: its scenario, `calamity`, and the old spire's, `tower`, which ran on the Calamity's
// map engine, went with it; every other scenario keeps its hash. The `armyFoes` band still meets the Calamity's fifth boss, laid back for that
// scenario alone, `tools/status-fx/recordedFoes.ts`. The notes above name the two scenarios as they were.)
// (TRUE-SPEED, the owner's yes, docs/notes/fix-paid-moves.md, re-recorded field1, field30, armyFoes, spells, lands, daily, heroes1, heroes10, heroes30, field1Others, field30Others, heroes1Others, heroes10Others, heroes30Others:
// speed bonuses give their full amount now, which moved none of these, but with it the Fire Wizard's base attack went from 33 to 35 and the
// Tyrant's base health from 262 to 248, and these are the scenarios that field one or the other; bosses and army kept their hashes)
// (PARTY-FOUR, the owner's ask for a party of four, docs/notes/party-four.md, re-recorded `daily` alone: its four start the day a hero short and
// stronger; with the size and the lift put back every other scenario keeps its hash)
test('every mode, and every hero at level 1, 10 and 30, plays as recorded; and with the healers left out, exactly as on main', () => {
  BOSS_BIG.on = false;
  // (DEPTH-BUILD: and the bosses' weaknesses, which came after these were recorded, `weakness.ts`)
  WEAK.on = false;
  try {
    assert.deepEqual(recordedStrengths(() => identityHashes()), recorded);
  } finally {
    BOSS_BIG.on = true;
    WEAK.on = true;
  }
});

test('with the bosses\u2019 signature attacks on, every scenario without a boss still plays as recorded', () => {
  const moved = ['bosses', 'armyFoes', 'army', 'daily'];
  const rest = Object.keys(recorded).filter((k) => !moved.includes(k));
  assert.deepEqual(recordedStrengths(() => identityHashes(rest)), Object.fromEntries(rest.map((k) => [k, (recorded as Record<string, string>)[k]])));
  const now = recordedStrengths(() => identityHashes(moved));
  for (const k of moved) assert.notEqual(now[k], (recorded as Record<string, string>)[k], `${k} has a boss whose signatures move it`);
});
