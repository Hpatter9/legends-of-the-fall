// FIX-WORDS (traits and the fight's rules in words): the descriptions a player reads are held to the sim's own constants, so a balance
// pass that moves a number cannot leave the words behind again. Words only: no fight is played here (`trait-perks.test.ts` plays them).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARGE_MAX } from '../src/sim/abilities';
import { AIL } from '../src/sim/ailments';
import { RESIST_MULT, WEAK_MULT } from '../src/sim/armyWeakness';
import { HEIGHT_BLOW } from '../src/sim/battle';
import { LAVA_BURN, LAVA_STAND, SHRINE_HEAL } from '../src/sim/board';
import { RITES, VIGILS } from '../src/sim/chapelRooms';
import { EFFECT, EIDOLONS, STRIKE } from '../src/sim/eidolons';
import { TRIALS } from '../src/sim/eidolonTrials';
import { classPlural, RESTED_RUNS, RESTED_XP, setTitle } from '../src/sim/hall';
import { LIVES, REVIVE_MS } from '../src/sim/lives';
import { startedMeta } from '../src/sim/meta';
import { figureWhy } from '../src/sim/statLines';
import { BASE_CRIT, PER_POINT, derivedOf, profileOf } from '../src/sim/stats';
import { TERRAIN_INFO } from '../src/sim/terrainInfo';
import { TIERS } from '../src/sim/tiers';
import { PERK } from '../src/sim/traitPerks';
import { TRAITS } from '../src/sim/traits';
import { HASTE_MULT, SLOW_MULT } from '../src/sim/spells';
import { MATCH_WORDS, RESIST_WORDS, WEAK_WORDS } from '../src/armyWeaknessRules';
import { TUTORIALS } from '../src/tutorialRules';
import { statRows } from '../src/hallRules';
import { heartsLabel } from '../src/heartRowsRules';
import { AILMENT_WORDS } from '../src/heroLiveRules';

/** A share as the game's words write it: "15%", or one of the fractions the rules use. */
const pct = (share: number): string => `${Math.round(share * 1000) / 10}%`;
const FRACTION: Readonly<Record<string, string>> = { '0.1': 'a tenth', '0.2': 'a fifth', '0.25': 'a quarter', '0.5': 'half' };
const frac = (share: number): string => FRACTION[String(Math.round(share * 100) / 100)] ?? pct(share);
const secs = (ms: number): string => String(ms / 1000);
/** A trait's tier: its badge line and its whole rule. */
const tier = (id: string, i: number): { text: string; rule: string } => TRAITS[id].tiers[i];
const has = (s: string, part: string, what: string): void => assert.ok(s.includes(part), `${what}: "${s}" should say "${part}"`);

test('every trait has three tiers at 2, 3 and 4 heroes, each with a name, a badge line and a rule that ends as a sentence', () => {
  for (const t of Object.values(TRAITS)) {
    assert.deepEqual(t.tiers.map((x) => x.need), [2, 3, 4], t.id);
    for (const x of t.tiers) {
      assert.ok(x.name && x.text && x.rule, `${t.id} ${x.name}`);
      assert.match(x.rule, /[.)]$/, `${t.id} ${x.name}: the rule ends as a sentence`);
      assert.doesNotMatch(x.rule + x.text, /\b(\w+) \1\b/i, `${t.id} ${x.name}: no doubled word`);
      assert.doesNotMatch(x.rule + x.text, /heart|rarity|Tavern|gear/i, `${t.id} ${x.name}: nothing gone`);
    }
  }
});

test('the origins\' rules say the perks\' own numbers', () => {
  // Undead
  has(tier('undead', 0).rule, `for a second`, "Death's Door");
  assert.equal(PERK.DOOR_SAFE_MS, 1000);
  has(tier('undead', 1).rule, `within ${PERK.ROT_REACH} tiles`, 'Grave Rot');
  // Samurai
  has(tier('samurai', 0).rule, `${pct(PERK.IAI_CRIT - 1)} more`, 'Iaijutsu');
  assert.equal(PERK.DUEL_HASTE_MS, 1000, 'Way of the Duel: a second of haste');
  assert.equal(PERK.POEM_MS, 2500, 'Death Poem: two and a half seconds');
  has(tier('samurai', 2).rule, 'two and a half seconds', 'Death Poem');
  has(tier('samurai', 2).rule, `${pct(PERK.POEM_DEALT - 1)} more`, 'Death Poem');
  has(tier('samurai', 2).rule, `above ${frac(PERK.POEM_LIVES)} of its health`, 'Death Poem');
  // Mystic
  has(tier('mystic', 0).rule, `${frac(1 - PERK.LEY_COST)} less`, 'Ley Lines');
  has(tier('mystic', 1).rule, `${secs(PERK.ECHO_MS)} seconds later`, 'Echo');
  has(tier('mystic', 1).rule, `at ${pct(PERK.ECHO_SHARE)}`, 'Echo');
  has(tier('mystic', 1).text, pct(PERK.ECHO_SHARE), 'Echo');
  assert.equal(PERK.CONFLUX_EVERY, 4, 'Conflux: every fourth spell');
  // Yokai
  has(tier('yokai', 0).rule, `${pct(TRAITS.yokai.tiers[0].effects.dodge ?? 0)} of blows`, "Will-o'-Wisps");
  has(tier('yokai', 1).rule, `below ${pct(PERK.TWIN_AT)} health`, 'Foxfire Twin');
  has(tier('yokai', 1).rule, `${frac(PERK.TWIN_HP)} of its health`, 'Foxfire Twin');
  has(tier('yokai', 1).rule, `${frac(PERK.TWIN_ATK)} its attack`, 'Foxfire Twin');
  has(tier('yokai', 1).rule, `for ${secs(PERK.TWIN_MS)} seconds`, 'Foxfire Twin');
  has(tier('yokai', 2).rule, `for ${secs(PERK.DUSK_MS)} seconds`, 'Night Parade');
  has(tier('yokai', 2).rule, `${pct(1 - PERK.DUSK_SLOW)} slower`, 'Night Parade');
  // Knightly
  has(tier('knightly', 0).rule, `${pct(1 - PERK.WALL_TAKEN)} less damage`, 'Shield Wall');
  has(tier('knightly', 0).text, `${pct(1 - PERK.WALL_TAKEN)} less`, 'Shield Wall');
  has(tier('knightly', 1).rule, `below ${pct(PERK.OATH_AT)} health`, 'Oath of Protection');
  has(tier('knightly', 1).rule, `within ${PERK.OATH_REACH} tiles`, 'Oath of Protection');
  has(tier('knightly', 1).rule, `every ${secs(PERK.OATH_EVERY)} seconds`, 'Oath of Protection');
  has(tier('knightly', 2).rule, `within ${PERK.ORDER_REACH} tiles`, "The Order's Standard");
  has(tier('knightly', 2).rule, `deal ${pct(PERK.ORDER_DEALT - 1)} more`, "The Order's Standard");
  has(tier('knightly', 2).rule, `take ${pct(1 - PERK.ORDER_TAKEN)} less`, "The Order's Standard");
  has(tier('knightly', 2).rule, `mend ${pct(PERK.ORDER_HEAL)} of their health a second`, "The Order's Standard");
  has(tier('knightly', 2).text, `${pct(PERK.ORDER_DEALT - 1)} more dealt, ${pct(1 - PERK.ORDER_TAKEN)} less taken`, "The Order's Standard");
  // Holy
  has(tier('holy', 0).rule, `${pct(PERK.BLESS - 1)} stronger`, 'Blessing');
  has(tier('holy', 1).rule, `mends ${pct(PERK.HALLOW_HEAL)} of its health a second`, 'Consecrated Ground');
  has(tier('holy', 2).rule, `${frac(PERK.RISE_HP)} of its health`, 'Resurrection');
  // Wild
  has(tier('wild', 0).rule, `${pct(PERK.SCENT - 1)} more`, 'Bloodscent');
  has(tier('wild', 1).rule, `${pct(PERK.FRENZY_PER)} faster`, 'Frenzy');
  has(tier('wild', 1).rule, `up to ${pct(PERK.FRENZY_PER * PERK.FRENZY_MAX)}`, 'Frenzy');
  has(tier('wild', 2).rule, `${secs(PERK.STAMPEDE_FIRST)} seconds into each wave`, 'Stampede');
  has(tier('wild', 2).rule, `every ${secs(PERK.STAMPEDE_EVERY)} seconds after`, 'Stampede');
  assert.ok(PERK.STAMPEDE_MIGHT > 1, "Stampede: more than the party's might");
  // Arcane
  has(tier('arcane', 0).rule, `${pct(PERK.FLUX / CHARGE_MAX)} of a pool`, 'Flux');
  has(tier('arcane', 0).text, pct(PERK.FLUX / CHARGE_MAX), 'Flux');
  has(tier('arcane', 1).rule, `within ${secs(PERK.WEAVE_MS)} seconds`, 'Spell Weave');
  assert.equal(PERK.WEAVE_MIGHT, 1.5, 'Spell Weave: one and a half times');
  has(tier('arcane', 2).rule, `${pct(PERK.OVERLOAD_START / CHARGE_MAX)} fuller`, 'Overload');
  has(tier('arcane', 2).rule, `${frac(PERK.OVERLOAD_BACK)} of the meter back`, 'Overload');
  // Frontier
  has(tier('frontier', 0).rule, `${pct(PERK.TRAIL_SPEED - 1)} faster`, 'Trailblazers');
  assert.equal(PERK.SNARES, 3, 'Ambush: three snares');
  has(tier('frontier', 2).rule, `${pct(PERK.WANTED - 1)} more`, 'Wanted');
  has(tier('frontier', 2).text, `${pct(PERK.WANTED - 1)} more`, 'Wanted');
  has(tier('frontier', 2).rule, `${secs(PERK.WANTED_HASTE_MS)} seconds of haste`, 'Wanted');
  has(tier('frontier', 2).rule, `mends ${pct(PERK.WANTED_HEAL)}`, 'Wanted');
  // Machine
  has(tier('machine', 0).rule, `${frac(PERK.PLATING)} of its health`, 'Plating');
  assert.equal(PERK.BOOM, 1.5, 'Self-Destruct: half as much again');
  assert.equal(PERK.SENTRIES, 2, 'Sentry Network: two turrets');
  has(tier('machine', 2).rule, `${frac(PERK.SENTRY_ATK)} of the party's might`, 'Sentry Network');
  // Royal
  has(tier('royal', 0).rule, `${pct(PERK.CROWN - 1)} more attack and health`, 'The Crown');
  has(tier('royal', 1).rule, `${pct(PERK.TRIBUTE)} of its health`, 'Tribute');
  assert.equal(PERK.REGICIDE_STUN_MS, 1500, "Regicide's Price: a second and a half");
  // Pirate
  assert.equal(PERK.PLUNDER, 1, 'Plunder: a gold piece');
  has(tier('pirate', 1).rule, `${pct(1 - PERK.SEA_TAKEN)} less`, 'Sea Legs');
  assert.equal(PERK.TIDE_TILES, 3, 'Sea Legs: three tiles');
  has(tier('pirate', 2).rule, `${secs(PERK.BROADSIDE_FIRST)} seconds into each wave`, 'Broadside');
  has(tier('pirate', 2).rule, `every ${secs(PERK.BROADSIDE_EVERY)} seconds after`, 'Broadside');
  has(tier('pirate', 2).text, `Every ${secs(PERK.BROADSIDE_EVERY)} s`, 'Broadside');
  assert.equal(1 + 2 * PERK.BROADSIDE_WIDE, 3, 'Broadside: three files');
  assert.equal(PERK.BROADSIDE_MIGHT, 2, "Broadside: twice the party's might");
  // Vampire
  has(tier('vampire', 0).rule, pct(PERK.THIRST), 'Thirst');
  has(tier('vampire', 0).text, pct(PERK.THIRST), 'Thirst');
  assert.doesNotMatch(tier('vampire', 1).rule, /mend/, 'Swarm: it slips away and mends nothing');
  assert.equal(PERK.THRALLS, 1, 'Blood Thralls: the first');
  has(tier('vampire', 2).rule, 'The first foe slain each wave rises as a blood thrall', 'Blood Thralls');
  has(tier('vampire', 2).rule, `${frac(PERK.THRALL_HP)} of its health`, 'Blood Thralls');
  has(tier('vampire', 2).rule, `${pct(PERK.THRALL_ATK)} of its bite`, 'Blood Thralls');
});

test('the classes\' rules say the perks\' own numbers', () => {
  // Guardian
  has(tier('guardian', 0).rule, `${pct(1 - PERK.CHALLENGE_TAKEN)} less damage`, 'Challenge');
  has(tier('guardian', 2).rule, `${pct(PERK.BASTION_BACK)} of each blow`, 'Bastion');
  // Blade
  assert.equal(PERK.BLEED, 1 / 3, 'Bleeding Edge: a third of the blow');
  has(tier('blade', 1).rule, `${pct(PERK.RIPOSTE)} of its attack`, 'Riposte');
  assert.equal(PERK.RIPOSTE_EVERY, 1000, 'Riposte: once a second');
  assert.equal(PERK.CUTS_EVERY, 5, 'Thousand Cuts: every fifth blow');
  // Marksman
  assert.equal(TRAITS.marksman.tiers[0].effects.reach, 0.5, 'High Ground: half a tile a step');
  has(tier('marksman', 0).rule, `${pct(PERK.HIGH_PER)} more for each step`, 'High Ground');
  assert.equal(PERK.PIN_EVERY, 4, 'Pinning Shot: every fourth shot');
  assert.equal(PERK.PIN_MS, 1000, 'Pinning Shot: a second');
  has(tier('marksman', 2).rule, `Every ${secs(PERK.VOLLEY_EVERY)} seconds`, 'Volley');
  has(tier('marksman', 2).text, `Every ${secs(PERK.VOLLEY_EVERY)} s`, 'Volley');
  // Caster
  has(tier('caster', 0).rule, `${pct(PERK.SURGE / CHARGE_MAX)} of its pool`, 'Surge');
  assert.equal(PERK.LINGER_TILES, 2, 'Lingering Magic: two of the foes');
  has(tier('caster', 1).rule, `for ${secs(PERK.LINGER_MS)} seconds`, 'Lingering Magic');
  assert.equal(PERK.OVERCAST_EVERY, 5, 'Overcast: every fifth skill');
  // Warden
  has(tier('warden', 0).rule, `${pct(1 - PERK.WATCH_TAKEN)} less damage`, 'Watchful');
  has(tier('warden', 0).text, `${pct(1 - PERK.WATCH_TAKEN)} less`, 'Watchful');
  has(tier('warden', 1).rule, `${pct(1 - PERK.SANCTUARY)} less damage`, 'Sanctuary');
  has(tier('warden', 1).rule, `within ${PERK.SANCTUARY_REACH} tiles`, 'Sanctuary');
  assert.equal(PERK.CIRCLE_AT, 0.5, 'Warding Circle: below half');
  has(tier('warden', 2).rule, `for ${secs(PERK.CIRCLE_MS)} seconds`, 'Warding Circle');
  has(tier('warden', 2).rule, `${frac(PERK.CIRCLE_GUARD)} less damage`, 'Warding Circle');
  // Trickster
  has(tier('trickster', 2).rule, `for ${secs(PERK.IMAGE_MS)} seconds`, 'Hall of Mirrors');
  has(tier('trickster', 2).rule, `${frac(PERK.IMAGE_HP)} of its health`, 'Hall of Mirrors');
  has(tier('trickster', 2).rule, `${frac(PERK.IMAGE_ATK)} its attack`, 'Hall of Mirrors');
  assert.equal(PERK.DAZE_MS, 1000, 'Hall of Mirrors: dazed for a second');
  assert.equal(PERK.IMAGES, 1, 'Hall of Mirrors: a mirror image each');
  // Beast
  has(tier('beast', 0).rule, `${pct(PERK.PACK_PER)} more for each friend within ${PERK.PACK_REACH} tiles, up to ${pct(PERK.PACK_MAX)}`, 'Pack Instinct');
  has(tier('beast', 1).rule, `within ${PERK.ROAR_REACH} tiles flee for ${secs(PERK.ROAR_MS)} seconds`, 'Primal Roar');
  has(tier('beast', 2).rule, `for ${secs(PERK.APEX_MS)} seconds`, 'Apex');
  has(tier('beast', 2).rule, `${pct(PERK.APEX_SPEED - 1)} faster`, 'Apex');
  has(tier('beast', 2).rule, `${pct(PERK.APEX_HEAL)} of its health`, 'Apex');
  // Gunner
  has(tier('gunner', 0).rule, `${frac(PERK.POWDER)} of its damage`, 'Powder');
  assert.equal(PERK.KEGS, 3, 'Powder Kegs: three kegs');
  has(tier('gunner', 1).rule, `after ${secs(PERK.KEG_MS)} seconds`, 'Powder Kegs');
  has(tier('gunner', 2).rule, `Every ${secs(PERK.BOMB_EVERY)} seconds`, 'Bombardment');
  has(tier('gunner', 2).text, `Every ${secs(PERK.BOMB_EVERY)} s`, 'Bombardment');
  assert.equal(PERK.BOMB_SHELLS, 4, 'Bombardment: four shells');
  assert.ok(PERK.BOMB_MIGHT > 0.5 && PERK.BOMB_MIGHT < 1, "Bombardment: most of the party's might");
  // Assassin
  has(tier('assassin', 0).rule, `${pct(PERK.BACKSTAB - 1)} more`, 'Backstab');
  has(tier('assassin', 0).text, `${pct(PERK.BACKSTAB - 1)} more`, 'Backstab');
  has(tier('assassin', 1).rule, `below ${pct(PERK.EXECUTE)} of its health (a boss below ${pct(PERK.EXECUTE_BOSS)})`, 'Execute');
  has(tier('assassin', 1).text, `below ${pct(PERK.EXECUTE)}`, 'Execute');
  has(tier('assassin', 2).rule, `within ${PERK.STEP_REACH} tiles`, 'Shadow Step');
  // Support
  has(tier('support', 0).rule, `Every ${secs(PERK.MEDIC_EVERY)} seconds`, 'Field Medic');
  has(tier('support', 0).rule, `mends ${pct(PERK.MEDIC)} of its health`, 'Field Medic');
  has(tier('support', 1).rule, `Every ${secs(PERK.HYMN_EVERY)} seconds`, 'Battle Hymn');
  has(tier('support', 1).text, `Every ${secs(PERK.HYMN_EVERY)} s`, 'Battle Hymn');
  has(tier('support', 1).rule, `for ${secs(PERK.HYMN_MS)} seconds`, 'Battle Hymn');
  has(tier('support', 1).rule, `${pct(1 - PERK.HYMN_GUARD)} less damage`, 'Battle Hymn');
  has(tier('support', 1).rule, `${frac(PERK.HYMN_MIGHT - 1)} more`, 'Battle Hymn');
  has(tier('support', 2).rule, `mends ${pct(PERK.RALLY_HEAL)}`, 'Rallying Cry');
  has(tier('support', 2).rule, `${secs(PERK.RALLY_HASTE_MS)} seconds of haste`, 'Rallying Cry');
  has(tier('support', 2).rule, `after ${secs(PERK.RALLY_REVIVE_MS)} seconds instead of ${secs(REVIVE_MS)}`, 'Rallying Cry');
  has(tier('support', 2).text, `in ${secs(PERK.RALLY_REVIVE_MS)} s`, 'Rallying Cry');
  // Vanguard
  has(tier('vanguard', 0).rule, `${pct(PERK.SPEARHEAD - 1)} faster for the first ${secs(PERK.SPEARHEAD_MS)} seconds`, 'Spearhead');
  assert.ok(PERK.STAGGER_MS >= 500 && PERK.STAGGER_MS < 1000, 'Breakthrough: most of a second');
  has(tier('vanguard', 2).rule, `${secs(PERK.ONSLAUGHT_AT)} seconds into each wave`, 'Onslaught');
  assert.ok(PERK.ONSLAUGHT > 0.5 && PERK.ONSLAUGHT < 1, 'Onslaught: most of its attack');
  // Arcanist
  has(tier('arcanist', 0).rule, `${pct(PERK.RUNIC - 1)} harder`, 'Runic Study');
  has(tier('arcanist', 0).text, `${pct(PERK.RUNIC - 1)} stronger`, 'Runic Study');
  has(tier('arcanist', 1).rule, `gains ${pct(PERK.SLING / CHARGE_MAX)}`, 'Spell Sling');
  has(tier('arcanist', 2).rule, `below ${frac(PERK.ANCHOR_AT)}`, 'Chronal Anchor');
  has(tier('arcanist', 2).rule, `${secs(PERK.ANCHOR_MS)} seconds`, 'Chronal Anchor');
  has(tier('arcanist', 2).text, `${secs(PERK.ANCHOR_MS)} s`, 'Chronal Anchor');
  has(tier('arcanist', 2).rule, `${frac(PERK.ANCHOR_CAP)} of its health at most`, 'Chronal Anchor');
  // Bulwark
  assert.equal(PERK.STEADY_STUN_MS, 1000, 'Steadfast: no stun longer than a second');
  has(tier('bulwark', 1).rule, `for ${secs(PERK.EARTH_MS)} seconds`, 'Earthworks');
  has(tier('bulwark', 2).rule, `for ${secs(PERK.FIRM_MS)} seconds`, 'Immovable');
  has(tier('bulwark', 2).rule, `takes ${pct(1 - PERK.FIRM_TAKEN)} less damage`, 'Immovable');
  has(tier('bulwark', 2).rule, `takes ${pct(1 - PERK.FIRM_NEAR)} less`, 'Immovable');
});

test('each Eidolon\'s line says what its effect does', () => {
  const rider = (id: string): string => EIDOLONS.find((e) => e.id === id)!.rider;
  const s = (ms: number): string => `${ms / 1000}s`;
  has(rider('askel'), `burns for ${s(EFFECT.BURN_MS)}`, 'Askel');
  has(rider('askel'), `${pct(1 - EFFECT.WEAK_MULT)} less attack, for ${s(EFFECT.WEAK_MS)}`, 'Askel');
  has(rider('nivra'), `frozen for ${s(EFFECT.FREEZE_MS)}`, 'Nivra');
  has(rider('aurelan'), `blinded for ${s(EFFECT.BLIND_MS)}`, 'Aurelan');
  assert.equal(EFFECT.BLIND_EVERY, 1, 'Aurelan: its attacks missing, every one');
  assert.equal(EFFECT.HEAL, 0.5, 'Aurelan: healed half its health');
  has(rider('voltara'), `stunned for ${s(EFFECT.STUN_MS)}, then slowed for ${s(EFFECT.SLOW_MS)}`, 'Voltara');
  has(rider('gorm'), `${pct(EFFECT.GUARD)} less damage for ${s(EFFECT.GUARD_MS)}`, 'Gorm');
  has(rider('gorm'), `shield of ${pct(EFFECT.SHIELD)} of their health`, 'Gorm');
  assert.equal(EFFECT.MIGHT, 1.2, 'Vaelkhar: a fifth harder');
  has(rider('vaelkhar'), 'a fifth harder', 'Vaelkhar');
  // (the strike's shares, as the notes and the horn's words give them)
  assert.deepEqual([STRIKE.FIELD, STRIKE.ELITE, STRIKE.BOSS, STRIKE.BEING], [1, 0.65, 0.45, 0.25]);
});

test('an Eidolon\'s trial: its summoning says how many it calls, and its hide what it turns', () => {
  const WORD: Readonly<Record<number, string>> = { 2: 'Two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' };
  for (const t of TRIALS) {
    const k = t.kit.skill;
    assert.ok(k.text.startsWith(WORD[k.n]), `${t.id}: ${k.text}`);
    has(k.text, `(${WORD[k.most]} at most, ${WORD[k.limit]} in a fight)`, t.id);
  }
});

test('the lives: ten, a rise after five seconds, in every place that says so', () => {
  assert.equal(LIVES, 10);
  assert.equal(REVIVE_MS, 5000);
  const told = TUTORIALS.find((t) => t.id === 'lives')!;
  has(told.title, 'Ten lives', 'the tutorial');
  has(told.lines.join(' '), 'ten lives', 'the tutorial');
  has(told.lines.join(' '), 'after five seconds', 'the tutorial');
  has(heartsLabel(7, LIVES, REVIVE_MS / 1000), `7 of ${LIVES} lives left. A fallen hero rises after ${REVIVE_MS / 1000} seconds`, 'the hearts');
  // (the tip is in a module of the page: its words are read from the file)
  const tips = readFileSync('src/tips.ts', 'utf8');
  has(tips, `the party shares ten, and a fallen hero rises after ${REVIVE_MS / 1000} seconds for one`, 'the tip');
  const road = readFileSync('src/roadRules.ts', 'utf8');
  // (FIX-RULES: built from the run's real all, `livesMax`: "ten", or the Marrow Chalice's more; `fix-rules-traits.test.ts` reads both)
  has(road, "Your lives are refilled to ${lives === 10 ? 'ten' : lives}.", 'the waystone');
  // (the Vigil's gifts to a hero a life raises)
  has(VIGILS.shielded.line, `shield of ${pct(RITES.SHIELD)} of its health`, 'the Vigil');
  has(VIGILS.swift.line, `hasted for ${RITES.HASTE_MS / 1000} s`, 'the Vigil');
  // (no page speaks of the old two hearts)
  for (const f of ['src/tips.ts', 'src/firstStepsRules.ts', 'src/tutorialRules.ts', 'src/heartRowsRules.ts']) assert.doesNotMatch(readFileSync(f, 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /two hearts|a heart is|second heart/i, f);
});

test('army weakness, the tiers and the Hall in words', () => {
  for (const w of [WEAK_WORDS, MATCH_WORDS]) has(w, `${pct(WEAK_MULT - 1)} more harm`, 'weak to');
  for (const w of [RESIST_WORDS, MATCH_WORDS]) has(w, `${pct(1 - RESIST_MULT)} less`, 'resists');
  // (the tutorial: "Three stars on an army open its Hard tier; more stars open Elite, Legendary and Mythic.")
  assert.deepEqual(TIERS.map((t) => t.name), ['Normal', 'Hard', 'Elite', 'Legendary', 'Mythic']);
  assert.equal(TIERS[1].need, 3);
  has(readFileSync('src/tutorialRules.ts', 'utf8'), 'Three stars on an army open its Hard tier', 'the tutorial');
  // (the War Room's line for a harder tier gives no hp or attack multiple: a tier's `hp` and `atk` are only part of what its foes get,
  // beside the army's own `tierLift` and the tier's `answer`, so "×1.75 hp" was never what a fight had)
  assert.doesNotMatch(readFileSync('src/armiesView.ts', 'utf8'), /Foes ×\$\{t\.hp\} hp/);
  // (the Hall: a class named for more than one of it)
  assert.equal(classPlural('Marksman'), 'Marksmen');
  assert.equal(classPlural('Blade'), 'Blades');
  assert.equal(setTitle(TRAITS.marksman), 'Master of the Marksmen');
  assert.equal(setTitle(TRAITS.undead), 'Keeper of the Undead');
  for (const t of Object.values(TRAITS)) assert.doesNotMatch(setTitle(t), /mans$/, t.id);
  const meta = startedMeta(5);
  assert.ok(statRows(meta).some((r) => r.classes.includes('Marksmen')));
  assert.ok(statRows(meta).every((r) => !/mans\b/.test(r.classes)));
  // (the tutorial: "A hero who sits out three army runs comes back Rested, with half again the XP.")
  assert.equal(RESTED_RUNS, 3);
  assert.equal(RESTED_XP, 0.5);
  has(readFileSync('src/tutorialRules.ts', 'utf8'), 'sits out three army runs comes back Rested, with half again the XP', 'the tutorial');
});

test('the ailments\' and the buffs\' words', () => {
  assert.equal(AIL.BURN_EVERY, 500);
  has(AILMENT_WORDS.burn.text, 'every half second', 'Burning');
  assert.equal(AIL.POISON_EVERY, 1000);
  has(AILMENT_WORDS.poison.text, 'each second', 'Poisoned');
  assert.ok(AIL.POISON_HEAL_CUT > 0 && AIL.POISON_MAX > 1);
  assert.equal(SLOW_MULT, 0.5);
  has(AILMENT_WORDS.chill.text, 'half speed', 'Chilled');
  assert.equal(AIL.FROST_STACK, 3);
  has(AILMENT_WORDS.chill.text, 'three frost chills', 'Chilled');
  // (a shock does not hurt the one who carries it: its spark hurts and shocks a friend near it, `spark`)
  assert.equal(AIL.SHOCK_EVERY, 1000);
  has(AILMENT_WORDS.shock.text, 'Each second a spark leaps from it to a friend', 'Shocked');
  assert.ok(AIL.CURSE_HARM > 0 && AIL.CURSE_HARM < 1, 'Cursed: healing turns partly to harm');
  const live = readFileSync('src/heroLiveRules.ts', 'utf8');
  assert.equal(HASTE_MULT, 1.5);
  has(live, "'Hasted', 'Moves and strikes half as fast again.'", 'Hasted');
  has(live, '`Opens at level ${ULT_LEVEL}`', 'the ultimate');
  assert.doesNotMatch(live, /Opens at level 30/);
});

test('the terrain\'s and the stats\' words', () => {
  const tip = (id: string): string => TERRAIN_INFO.find((t) => t.id === id)!.tip;
  // (a step onto lava sears half of `LAVA_BURN` since the ailments, and sets the walker burning)
  has(tip('lava'), `for ${pct(LAVA_BURN / 2)} of their health and sets them burning`, 'lava');
  has(tip('lava'), `${pct(LAVA_STAND)} a second`, 'lava');
  has(tip('shrine'), `${pct(SHRINE_HEAL)} of their health a second and is cleansed`, 'a shrine');
  has(tip('ice'), 'stands still on it is chilled', 'ice');
  assert.equal(HEIGHT_BLOW, 0.15);
  // (the figures' lines)
  const d = derivedOf(profileOf('knight')!, { level: 10, rank: 1, grade: 1 });
  has(figureWhy('crit', d), `(${pct(BASE_CRIT)})`, 'crit');
  has(figureWhy('crit', d), `adds ${pct(PER_POINT.CRIT)} more`, 'crit');
  has(figureWhy('pool', d), `${PER_POINT.STAM_TOP} SP or ${PER_POINT.MANA_TOP} MP and ${pct(PER_POINT.REFILL)} a point`, 'the pool');
  has(figureWhy('ult', d), `${pct(PER_POINT.ULT_FILL)} faster a point of CHA`, 'the ultimate');
  // (the pools, cooldowns and the ultimate's fill count from a modifier of +0 since the joint rebalance, not the roster's mean)
  for (const k of ['pool', 'ult'] as const) assert.doesNotMatch(figureWhy(k, d), /average/);
});
