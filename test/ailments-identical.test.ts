// STATUS-FX step one: moving the old effects (damage over time, holds, slows, curses, cleanses) into the one ailment model changed
// nothing. With the new ailments switched off, seeded fights of every mode play out exactly as they did on main before the change:
// the same events, tick by tick, and the same health at the end (`tools/status-fx/logs.ts`; the fixture was recorded on main's code).
// (TIER-PROMISES re-recorded three of its scenarios, `army`, `daily` and `tower`, whose merged heroes' tier skills now do what their words say: the
// owner's ask, `docs/notes/tier-promises.md`. Only those three moved; the proof stands for every other mode.)
// (RPG-SPELLS batch 2, docs/notes/spells-b2.md, re-recorded field30, bosses, armyFoes, spells, lands and army: each has the Cleric, High Priestess,
// Wanderer or Druid at level 10 or more, whose kits the owner approved reworking (the revive, Spirit Guardians, Healing Mist...). Only those moved.)
// (RPG-SPELLS batch 3, docs/notes/spells-b3.md, re-recorded field1, field30, bosses, armyFoes, spells, lands and army: each has one of the
// tanks and supports the owner approved reworking (Shield Rush, Divine Smite, Seismic Slam, Tunnel Strike, Bane...). Only those moved.)
// (RPG-SPELLS batch 4, docs/notes/spells-b4.md, re-recorded field30, bosses, armyFoes, spells and lands: each has one of the melee heroes at
// level 10 or more, whose kits the owner approved reworking (Cavalry Charge, Lightning Storm, Berserker Leap, Dragon Dive...). Only those moved.)
// (RPG-SPELLS batch 5, docs/notes/spells-b5.md, re-recorded field1, field30, bosses, armyFoes and spells: each has one of the ranged heroes or
// summoners the owner approved reworking (Bombard's and the Orbital Strike's throws, the Powder Keg, the leaping wolves, the Reaper's drag...).
// Only those moved.)
// (RPG-SPELLS batch 6, docs/notes/spells-b6.md, re-recorded field1, field30, bosses, armyFoes, spells, lands and army: each has one of the
// casters the owner approved reworking (the Wall of Fire, Eldritch Blast, Call Lightning, the Circle of Death...). Only those moved.)
// (RPG-SPELLS batch 7, docs/notes/spells-b7.md, re-recorded field1, field30, bosses, armyFoes, spells, lands and army: each has one of the
// monster heroes the owner approved reworking (Mass Polymorph, Swoop, Gust of Wind, Pounce, Contagion, Tidal Wave...). Only those moved.)
// (SUMMON-TIMERS, the owner's ask for summons and shapeshifts on a timer, docs/notes/summon-timers.md, re-recorded field30, bosses, armyFoes and
// spells: each has the Druid, Beastmaster, Reaper, Samurai Commander, Werewolf, Kitsune or Demon Swordsman at level 10 or more, whose wraith,
// standard and shapes now last longer. Only those moved.)
// (STATS batch 6, docs/notes/stats-6.md, re-recorded every scenario: the pools, cooldowns and ultimate fill by score, the quick heroes' flank
// and kite and the weakest-save picks move every fight with a hero. The new hashes: field1 0fbf64a7, field30 e9196ebf, bosses 85bc0f6e,
// armyFoes 29d733d0, spells b4a3a947, lands 0a1bce75, army d7da8ae8, daily be916c2e, tower 7874beb1, calamity 8638915a.)
// (HEROES-JOIN, the owner's ask that nine of the twenty new heroes join the roster, docs/notes/heroes-join.md, re-recorded every scenario from the
// tests' own output: the roster's pool means move every hero's pools, and the new heroes join the pool the fights draw on.)
// (HEROES-JOIN 2, docs/notes/heroes-join-2.md, re-recorded every scenario again from the tests' own output: eleven more heroes in the roster move the
// pool means, and the new heroes join the pool the fights draw on; the Knight's, Wanderer's, Priestess's and Tyrant's ultimates and the Mummy's skill 1 were retuned.)
// (TRAIT-PERKS, docs/notes/trait-perks.md, re-recorded field1, field30, bosses, armyFoes and spells: the Mummy's base health went from 299 to
// 315, the director's retune to keep it within the hero table's band once the traits' old flat bonuses were gone. These are the scenarios
// with the Mummy in them; the traits themselves play here with their switch off, as before, and every other scenario keeps its hash.)
// (KING-FIRST 6, hand casting, docs/notes/king-first-6.md, re-recorded `daily` alone: the armies'
// strengths (the daily fights an army's foes at its strength), constants retuned for the good hand-casting player, as KING-SPELLS batch 6 did.
// No other scenario moved.)
// (FIX-LATE-GAME, the owner's yes, docs/notes/fix-late-game.md, re-recorded from the tests' own output the three scenarios with a demon in them left out over
// ground nobody stands on: it flies back in (`walksOf`), where it stood still to the end of the fight. Every other scenario keeps its hash.)
// (VOICE, the owner's ask for graver words, docs/design/voice.md, re-recorded `army` and `daily`: the bosses' cries at their second forms are in
// the fight's log, and their words changed (`bossPhases.ts`); with the old words put back, both keep their old hashes, so no fight moved)
import { ARCANA_SHARE } from '../src/sim/abilities';
import { BLOW_EVEN, MOVE_EVEN } from '../src/sim/battle';
import { test, before, after } from 'node:test';
// (FIX-RULES, docs/notes/fix-rules.md, re-recorded from the tests' own output every scenario with the Gorgon, the Falconer or the Shambler in it:
// the Gorgon's base health went from 205 to 226, the Falconer's from 174 to 168 and the Shambler's ultimate fills at 0.97 for 1.04, to keep
// the roster within its band once the Yokai's slip and a weakening's end were put right. Every scenario passed before those three numbers moved.)
import assert from 'node:assert/strict';
import { scenarioHashes } from '../tools/status-fx/logs';
import { AILMENT_SWITCH } from '../src/sim/ailments';
import recorded from './fixtures/ailment-logs.json';
import { ARMIES } from '../src/sim/armies';
import { DAILY_ANSWER } from '../src/sim/modes';
import { KITS } from '../src/sim/abilities';
import { BOSS_BIG } from '../src/sim/bossAttacks';
import { WEAK } from '../src/sim/weakness';
import { FEEL } from '../src/sim/feel';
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
//  runes make its later waves other fights (`army`, `daily`, `tower` and `calamity` move with it on). The floor is held by `rune-floor`.)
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

// (MERGE-TWO, the owner's change to merging, re-recorded the three scenarios that hire and merge: `army`, `daily` and `tower` (two of a kind merge,
// by the greedy player's Auto merge, and the spire's foes grow faster); every other scenario's hash is the one recorded on main)
// (MID-EVENTS, the owner's ask for more events between waves, re-recorded `daily`: its gaps can bring the road's cards, whose hazards the greedy
// player must answer (a card with no way off); `army` and every other scenario keep their hashes)
// (ONE-OF-EACH, the owner's rule of one unit of a hero on the field, docs/notes/one-of-each.md, re-recorded `army` and `daily`: the greedy player
// fields one of each kind, where it fielded two of a kind before; `daily` again for its foes' new start, `DAILY_START` 0.565; every other
// scenario keeps its hash)
// (RELICS-2, the owner's approved relic redesign, docs/notes/relics-2.md, re-recorded `army` and `daily`: the greedy player finds and
// buys relics on the way, and the relics' rules and draws are new; every other scenario keeps its hash)
// (SPELLS-RETUNE, the owner's call to tune the game for a player whose Auto casts the king's spells, docs/notes/spells-retune.md, re-recorded
// `daily` alone: the daily's foes start stronger (`DAILY_START` 0.565 to 0.76). The armies' and the Calamity's raised strengths are put back for this proof, and its greedy players cast no spells; every other
// scenario keeps its hash)
// (BOSS-BIG, the owner's ask for bosses with huge attacks, docs/notes/boss-big-attacks.md: the bosses' signature attacks are switched off for
// this proof, as the ailments are; with them off every scenario plays as recorded)
// (the balance pass that followed, step two, moved a few foe strengths and the Shambler's Plague Tide to answer the ailments: they are put back to
// main's for this proof)
// (XP-SPLIT, the owner's ask for a fight's kill XP to be shared, docs/notes/xp-split.md, re-recorded `daily`: its greedy player levels its
// heroes from the XP of each fight as it goes, and the split moves which hero levels when, so its later fights move; every other scenario
// keeps its hash, the fights themselves are unchanged; then `tower` too, when the spire and the Calamity took the same split: its heroes level
// from their own run XP fight by fight. `calamity` did not move)
// (SKILLS-1, the skills overhaul's batch 2, docs/notes/skills-1.md, re-recorded every scenario: field1, field30, bosses, armyFoes, spells, lands,
// army, daily, tower and calamity. Every hero's skills now cost and cool by their class, so every fight with a hero moves; batch 1 moved none.)
// (SKILLS-1 batch 3, docs/notes/skills-1.md, re-recorded army, daily and tower, the scenarios with merged heroes, whose tier skills went; the rest kept
// their hashes)
// (SKILLS-4, the skills overhaul's batch 4, docs/notes/skills-4.md: every hero's skill 3, open from level 20, re-recorded field30, bosses, armyFoes,
// spells and army, the scenarios with heroes at level 20 or more; field1, lands, daily, tower and calamity kept their hashes)
// (STATS-2, the D&D stats design's batch 2, docs/notes/stats-2.md: the scores move every scenario with a hero above level 1, rank 1 or grade 1.
// Re-recorded field30, bosses, armyFoes, spells, lands, army, daily and tower, by the test's own hashes; field1 and calamity kept theirs)
// (STATS batch 4, "AC and the blow", docs/notes/stats-4.md, re-recorded every scenario: the blows' d20 against Armour Class, initiative, and
// the dodges and tall grass as Armour Class move every fight. The new hashes: field1 750d7f85, field30 9985c20a, bosses ed8d0233, armyFoes
// e78dd722, spells 8d8d569b, lands 2ee6e036, army 2758d962, daily b2d1b62a, tower 8b2517af, calamity 0a98c5c7.)
// (STATS batch 5, "Saves", docs/notes/stats-5.md, re-recorded every scenario: a saving throw rolls in every fight with an ailment, a shove
// or a blast, and the Warlock's, Time Witch's and Minotaur's ultimates moved. The new hashes: field1 d3c4a58e, field30 b602c463, bosses cc0df714,
// armyFoes dc4bde6a, spells 34781325, lands 501d74f0, army 039c4f4d, daily eb58f864, tower efc7f9d0, calamity ab3d95f4.)
// (the joint rebalance, docs/notes/joint-rebalance.md, re-recorded every scenario: the foes at their tier's or depth's proficiency, the bosses'
// blocks and saves, the families and the saves shown, the pools, cooldowns and fill from +0, the modes retuned and seventeen heroes' kits. The
// new hashes:
// field1 4c43d569, field30 79b0a95f, bosses c0166803, armyFoes 3be4bc73, spells c281071e, lands 776aabc7, army 74abcbbd, daily fc542939, tower
// 7f01a490, calamity 6d82a760.)
// (SEVEN-SLOT GEAR, docs/notes/gear-build.md, re-recorded `calamity` alone (314e1578): its heroes start bare and wear the run's finds, and a
// find from the old trinkets now goes to its own slot of the seven, so a hero can wear more of them; every other scenario keeps its hash)
// (SEVEN-SLOT GEAR batch 4 re-recorded `calamity`, `daily` and `tower` (calamity 9ccdc275, daily bb34c5b1, tower bac9f09c): a run started now finds runes, not pieces, and a won
// wave adds a rune of its own; the fights' own streams draw as before, but the heroes fight in other kit. Every other scenario keeps its hash)
// (the tactics, docs/notes/tactics.md, re-recorded every scenario: Advance together, the default, holds the strikers and the back line until
// the front line meets the foe, the foes of every band strike 2% harder in answer, and the Werewolf's Hunter, the Karasu's Pounce, the Siege
// Bot's Bombard, the Knight's Hold Fast, the Shambler's ultimate and the War Banner were retuned for parity. The new hashes: field1 508646cc,
// field30 2d8389e4, bosses d137df9b, armyFoes 38dfab07, spells 7c55b72f, lands 5c0935af, army e2b79f62, daily 4c6a7269, tower af158bbc, calamity 5270a261.)
// (SEVEN-SLOT GEAR batches 4 and 6, merged over the tactics, re-recorded `calamity`, `daily` and `tower` (calamity 244264f2, daily 3e144113,
// tower e5d59809): a run started now finds runes, a won wave adds one, and its fallen stand again at half; every other scenario keeps its hash)
// (SEVEN-SLOT GEAR batch 8, the balance, re-recorded `daily` alone (93752413): DAILY_START 0.785 to 0.77 and runes at 0.7; every other scenario keeps its hash)
// (KING-SPELLS batch 1, the owner-approved spell revamp, docs/notes/king-spells-b1.md, re-recorded `spells` alone, now c143562c: its damage spells grow
// with the foes' health boost (`kingMight`). No other scenario casts a spell, and none moved.)
// (the tactics' batch 6, docs/notes/tactics.md, re-recorded field1, field30, bosses and spells: Charge's edge, and the Kitsune's Alter Self (6 s, its
// attack at most a tenth more) and the Werewolf's Shapechange (25 s) and Pounce trimmed for level-10 parity. The new hashes: field1 8b5d4e62,
// field30 576b61cc, bosses 996d175f, spells bfa78cb6; every other scenario keeps its hash)
// (the tactics' batch 6 merged over FOE-STYLES, with the Great Sage's Arcane Surge filling faster for level-30 parity, re-recorded field1
// d706885f, field30 3ca649c3, bosses 3c2dc6fd, armyFoes bacacdac and spells 79e8a713; every other scenario keeps main's hash)
// (SEVEN-SLOT GEAR, docs/notes/gear-build.md, re-recorded `calamity` alone (314e1578): its heroes start bare and wear the run's finds, and a
// find from the old trinkets now goes to its own slot of the seven, so a hero can wear more of them; every other scenario keeps its hash)
// (KING-SPELLS batch 4, docs/notes/king-spells-b4.md, re-recorded `spells` alone again, now 81e830d7: it casts each king's spell once, and the
// schools added fourteen. No other scenario moved.)
// (KING-SPELLS batch 6, docs/notes/king-spells-b6.md, re-recorded `daily` (915214bc on main 0.347.0's code) alone: `DAILY_START` 0.785 to
// 0.83, constants retuned for the default ruler's player; every other scenario keeps its hash.)
// (FOE-STYLES, the owner's ask that every foe fight its own way, docs/notes/foe-styles.md, re-recorded every scenario on main 0.345.0, and
// `daily`, `tower` and `calamity` again on 0.349.0 (its runes and remedies): every scenario meets foes, and every foe now has a passive and a
// way of moving, the common ones retuned, the armies' starts, the daily's knobs with them; by the tests' own computation
// (`node tools/joint/run.mjs record --write`, and `army` and `bosses` from the test itself, whose put-back strengths that tool does not know
// since main 0.339). The new hashes: field1 c7059b92, field30 04a6615a, bosses ecd833c5, armyFoes 5f7e4a12, spells 3dfbca82, lands 46c9f749,
// army 48ac2569, daily df7c9e8e, tower d64144f0, calamity e6d12f8d)
// (TEN-LIVES, the owner's ask for ten lives in place of the two hearts, docs/notes/ten-lives.md, re-recorded `daily` alone (f2a38efe): it is the
// one scenario played with the hearts, which are the run's lives now, spent inside the fight; every other scenario keeps its hash)
// (FEWER-RUNES, the owner's ask for fewer, far stronger runes, docs/notes/fewer-runes.md, re-recorded `daily` (fbabd44e) and `calamity` (e45bb273)
// alone: they are the scenarios whose heroes wear runes, which now come less often and give more; every other scenario keeps its hash)
// (RUNE-WAVE-ONE, the owner's yes to a rune for the first wave, docs/notes/rune-wave-one.md, re-recorded `daily` (43fa1cd4) alone: its heroes
// wear a rune from wave 2; every other scenario keeps its hash)
// (RUNE-FLOAT, the owner's six rune kinds, half the drops and a bag of six, docs/notes/rune-float.md, re-recorded `daily` (a7a9402c), `tower`
// (c9fcc4c5) and `calamity` (a1a393b2) alone: the scenarios whose heroes wear runes; every other scenario keeps its hash)
// (CALAMITY-GONE, the Calamity removed from the game: its scenario, `calamity`, and the old spire's, `tower`, which ran on the Calamity's
// map engine, went with it; every other scenario keeps its hash. The `armyFoes` band still meets the Calamity's fifth boss, laid back for that
// scenario alone, `tools/status-fx/recordedFoes.ts`. The notes above name the two scenarios as they were.)
// (TRUE-SPEED, the owner's yes, docs/notes/fix-paid-moves.md, re-recorded field1, field30, armyFoes, spells, lands, daily:
// speed bonuses give their full amount now, which moved none of these, but with it the Fire Wizard's base attack went from 33 to 35 and the
// Tyrant's base health from 262 to 248, and these are the scenarios that field one or the other; bosses and army kept their hashes)
// (PARTY-FOUR, the owner's ask for a party of four, docs/notes/party-four.md, re-recorded `daily` alone: its four start the day a hero short and
// stronger; with the size and the lift put back every other scenario keeps its hash)
test('with the new ailments off, every mode plays as it did before the ailment model', () => {
  const was = AILMENT_SWITCH.on;
  const infernal = ARMIES.find((a) => a.id === 'infernal') as unknown as { start: number };
  // (LATE-RETUNE made the Yokai and the Golem Forge tougher on Normal, `docs/notes/late-retune.md`: put back to the strengths recorded)
  type Strength = { start: number; mid?: { hp: number; atk: number }; last?: { hp: number; atk: number } };
  const yokai = ARMIES.find((a) => a.id === 'yokai') as unknown as Strength;
  const golems = ARMIES.find((a) => a.id === 'golems') as unknown as Strength;
  const undead = ARMIES.find((a) => a.id === 'undead') as unknown as { start: number };
  const late = { yokai: { ...yokai }, golems: golems.start, undead: undead.start };
  const plague = KITS.shambler.ultimate!.tuned!;
  const tuned = { start: infernal.start, ult: DAILY_ANSWER.ult, plague: plague.power };
  AILMENT_SWITCH.on = false;
  infernal.start = 10;
  Object.assign(yokai, { start: 12.5, mid: { hp: 2200, atk: 52 }, last: { hp: 2500, atk: 50 } });
  golems.start = 12.7;
  // (SPELLS-RETUNE raised the Undead Legion's start, docs/notes/spells-retune.md: put back to the strength recorded)
  undead.start = 1.48;
  DAILY_ANSWER.ult = 0.17;
  plague.power = 0.99;
  BOSS_BIG.on = false;
  // (DEPTH-BUILD: and the bosses' weaknesses, which came after these were recorded, `weakness.ts`)
  WEAK.on = false;
  // (BATTLE-FEEL: and the fight's feel rules, the walk, the swap and the skill floor, docs/notes/battle-feel.md)
  FEEL.on = false;
  try {
    assert.deepEqual(scenarioHashes(), recorded);
  } finally {
    FEEL.on = true;
    BOSS_BIG.on = true;
    WEAK.on = true;
    AILMENT_SWITCH.on = was;
    infernal.start = tuned.start;
    Object.assign(yokai, late.yokai);
    golems.start = late.golems;
    undead.start = late.undead;
    DAILY_ANSWER.ult = tuned.ult;
    plague.power = tuned.plague;
  }
});
