// FIX-WORDS, the king and his spells: every number a spell's line, its Enhancement, its passives, a Decree or the king's tree states is
// held here to the sim's own constant, so the words cannot drift from the rules again. A description is parsed for its number (or asked to
// hold the constant's own text) and compared with the table the fight reads: `spells.ts`, `spellShapes.ts`, `spellPassiveFx.ts` (`PV`),
// `kingTree.ts`, `decrees.ts`. Pure modules only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/sim/battle';
import {
  ARMY_WRAITHS, BASH_STUN_MS, BASIC_MANA, BLINK_HIDE_MS, BULWARK_MS, BULWARK_SHARE, CHAIN_JUMPS, CHARM_MS, CLEANSE_HEAL, DAWN_SHARE, DECOYS,
  DEEPFREEZE_MS, ECLIPSE_MS, EYE_COUNT, FORESIGHT_MS, FREEZE_MS, FROST_ARMOUR_SHARE, GALE_TILES, HASTE_MS, HASTE_MULT, HAZE_MS, HEAL_SHARE,
  HEARTH_SHARE, HEX_MS, HEX_MULT, INFERNO_POWER, IRON_SKIN_MS, MANTLE_SHARE, MEND_SHARE, METEOR_POWER, PHOENIX_SHARE, PHOENIX_SHIELD, PIKE_MS,
  POISON_DMG, POISON_MS, RADIANCE_MS, RADIANCE_SHARE, RAISE_COUNT, RALLY_MS, RALLY_MULT, RENEWAL_MS, RENEWAL_SHARE, RESURRECT_SHARE, RIDERS,
  ROSE_SHARE, SHATTER_BRITTLE, SHATTER_POWER, SHIELD_MS, SHIELD_SHARE, SHOWER_SPOTS, SLIP_CHARGE, SLIP_COOL_MS, SLOW_MULT, SNARE_MS, SPELL_IDS,
  SPELLS, SPRAY_HASTE_MS, SPRAY_SHARE, SQUALL_MS, SQUALL_SHARE, STAR_POWER, THUNDER_STUN_MS, TREE_COOL, TREE_POWER, UNBROKEN_MS, VENOM_STACKS,
  VIPER_STACKS, WALLS, WALL_HALF, WARCRY_CHARGE, WELL_REACH, WOLVES, ZERO_MS, type SpellId,
} from '../src/sim/spells';
import { BRITTLE_MULT, GUARD_SHARE } from '../src/sim/abilities';
import { REACH, REACH_TILES, REACH_WORDS, reachOf, reachScale, inReach } from '../src/sim/spellShapes';
import { reachLine, spellCard } from '../src/sim/spellStats';
import { SPELL_PASSIVES } from '../src/sim/spellPassives';
import { PV } from '../src/sim/spellPassiveFx';
import { KEY_NEED, KEYS, MOD_STEP, PASSIVE_NEED, PASSIVES, passiveWords, kingFxOf, FREE_RESPEC_BELOW } from '../src/sim/kingTree';
import { CLOCK_MS, DECREES, NOON_HEAL, STAND_FAST_MS, STAND_FAST_SHARE, TOLL_HEAL, TOLL_RISE, WINTER_MS } from '../src/sim/decrees';
import { noMods } from '../src/sim/spells';
import { UNITS } from '../src/sim/units';
import { AIL } from '../src/sim/ailments';

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const text = (id: SpellId) => SPELLS[id].text;
const pc = (share: number) => `${Math.round(share * 1000) / 10}%`;
const secs = (ms: number) => `${Math.round(ms / 100) / 10}s`;
/** The line says this share ("40%"), this time ("6s") or this count (a digit or its word). */
const says = (line: string, what: string, why: string) => assert.ok(line.includes(what), `${why}: "${line}" should say ${what}`);
const saysCount = (line: string, n: number, why: string) => {
  const word = Object.keys(WORDS).find((w) => WORDS[w] === n)!;
  assert.ok(new RegExp(`\\b(${n}|${word})\\b`, 'i').test(line), `${why}: "${line}" should say ${n}`);
};
const passive = (id: SpellId, n: 1 | 2 | 3) => SPELL_PASSIVES[id]![n - 1][1];

test('every spell has its line, its Enhancement and three passives, none of them naming a thing that is gone', () => {
  const gone = /\b(auto spell|auto-cast|weekly trial|calamity|last stand\b(?! rally)|assault|drill yard|smithy|tavern|rarity|two hearts|landscape|sideways|dire wol)/i;
  for (const id of SPELL_IDS) {
    assert.ok(text(id).length > 10, id);
    assert.ok(RIDERS[id]?.length > 5, `${id} has an Enhancement line`);
    assert.ok(SPELL_PASSIVES[id]?.length === 3, `${id} has three passives`);
    for (const line of [text(id), RIDERS[id], ...SPELL_PASSIVES[id]!.map((p) => p[1])]) {
      assert.ok(!gone.test(line), `${id}: "${line}"`);
      assert.ok(!/\s{2,}|\b(\w+) \1\b/.test(line), `${id}: a doubled word or space in "${line}"`);
      assert.ok(!/\b(color|armor(?!y)|defense|center|gray)\b/i.test(line), `${id}: British spelling in "${line}"`);
    }
  }
});

test('a Basic says it is free and what mana it gives back', () => {
  for (const id of SPELL_IDS) {
    const basic = !!SPELLS[id].basic;
    assert.equal(text(id).includes(`Free, and gives ${BASIC_MANA} mana back`), basic, id);
    if (basic) assert.equal(SPELLS[id].cost, 0, id);
  }
});

test('the spells\' lines say the shares, times and counts the casts use', () => {
  const shares: [SpellId, number][] = [
    ['heal', HEAL_SHARE], ['shield', SHIELD_SHARE], ['bulwark', BULWARK_SHARE], ['cleanse', CLEANSE_HEAL], ['renewal', RENEWAL_SHARE],
    ['hearthfire', HEARTH_SHARE], ['phoenix', PHOENIX_SHARE], ['phoenix', PHOENIX_SHIELD], ['radiance', RADIANCE_SHARE], ['dawn', DAWN_SHARE],
    ['frostArmour', FROST_ARMOUR_SHARE], ['mendingFrost', MEND_SHARE], ['rosewater', ROSE_SHARE], ['thornMantle', MANTLE_SHARE],
    ['seaSpray', SPRAY_SHARE], ['haste', HASTE_MULT - 1], ['rally', RALLY_MULT - 1], ['hex', 1 - HEX_MULT], ['eclipse', 1 - HEX_MULT],
    ['deepfreeze', BRITTLE_MULT - 1], ['squall', SQUALL_SHARE * reachScale('squall')],
  ];
  for (const [id, share] of shares) says(text(id), pc(share), id);
  const times: [SpellId, number][] = [
    ['haste', HASTE_MS], ['shield', SHIELD_MS], ['poison', POISON_MS], ['frost', FREEZE_MS], ['rally', RALLY_MS], ['blink', BLINK_HIDE_MS],
    ['hex', HEX_MS], ['renewal', RENEWAL_MS], ['deepfreeze', DEEPFREEZE_MS], ['bulwark', BULWARK_MS], ['firewall', WALLS.firewall.ms],
    ['icewall', WALLS.icewall.ms], ['bonewall', WALLS.bonewall.ms], ['pikeWall', WALLS.pikeWall.ms], ['pikeWall', PIKE_MS],
    ['thunderclap', THUNDER_STUN_MS], ['snare', SNARE_MS * reachScale('snare')], ['charm', CHARM_MS], ['foresight', FORESIGHT_MS],
    ['shieldBash', BASH_STUN_MS], ['ironSkin', IRON_SKIN_MS], ['unbroken', UNBROKEN_MS], ['heatHaze', HAZE_MS], ['radiance', RADIANCE_MS],
    ['frostArmour', SHIELD_MS], ['thornMantle', SHIELD_MS], ['absoluteZero', ZERO_MS], ['squall', SQUALL_MS], ['seaSpray', SPRAY_HASTE_MS],
    ['timeSlip', SLIP_COOL_MS], ['eclipse', ECLIPSE_MS],
  ];
  for (const [id, ms] of times) says(text(id), secs(ms), id);
  const counts: [SpellId, number][] = [
    ['chain', CHAIN_JUMPS], ['wolves', WOLVES], ['starfall', SHOWER_SPOTS.length], ['venom', VENOM_STACKS], ['mirage', DECOYS],
    ['raisedead', RAISE_COUNT], ['armyOfDead', ARMY_WRAITHS], ['eyeOfStorm', EYE_COUNT], ['gale', GALE_TILES], ['gravityWell', WELL_REACH],
    ['firewall', 1 + 2 * WALL_HALF], ['icewall', 1 + 2 * WALL_HALF], ['bonewall', 1 + 2 * WALL_HALF], ['pikeWall', 1 + 2 * WALL_HALF],
    ['warcry', WARCRY_CHARGE], ['timeSlip', SLIP_CHARGE],
  ];
  for (const [id, n] of counts) saysCount(text(id), n, id);
  // (the words for a multiple: half, twice, three times)
  assert.equal(GUARD_SHARE, 0.5, 'Iron Skin and Heat Haze say "half damage"');
  for (const id of ['ironSkin', 'heatHaze'] as const) says(text(id), 'half damage', id);
  assert.equal(RESURRECT_SHARE, 0.5);
  says(text('resurrect'), 'half its health', 'resurrect');
  assert.equal(SLOW_MULT, 0.5, 'a slowed fighter is at half speed');
  for (const id of ['frost', 'eclipse'] as const) says(text(id), 'half speed', id);
  assert.equal(SHATTER_BRITTLE, 2);
  says(text('shatter'), 'twice as heavy', 'shatter');
  assert.equal(VIPER_STACKS, 2);
  says(text('viperStrike'), 'twice', 'viperStrike');
  // (Call the Wolves raises the unit the game calls a Wolf)
  assert.equal(UNITS.wolf.name, 'Wolf');
  assert.ok(/\bwolves\b/.test(text('wolves')) && !/dire/i.test(text('wolves')));
  // (a cleanse lifts every ailment, and says so)
  says(text('cleanse'), 'every ailment', 'cleanse');
});

test('a spell\'s line names the shape it reaches', () => {
  const named: Record<string, RegExp> = {
    square5: /5x5/, diamond: /diamond five tiles across/, ring: /\bring\b/, cone: /\bcone\b/, cross: /cross of five tiles/, bigCross: /cross five tiles across/,
    lance: /four tiles up the board/, tile: /tapped tile/, column: /column/, row: /\brow\b/,
  };
  for (const id of Object.keys(REACH) as SpellId[]) assert.ok(named[reachOf(id)].test(text(id)), `${id} (${reachOf(id)}): "${text(id)}"`);
  // (the 3x3 is said by the spells that work on it; a spell over the whole field, a wall or a leap says none)
  for (const id of SPELL_IDS) if (/3x3/.test(text(id))) assert.equal(reachOf(id), 'square3', `${id} says a 3x3`);
  // (the shapes' own words match their tile counts)
  const at = { u: 10, v: 10 };
  const count = (r: keyof typeof REACH_TILES) => {
    let n = 0;
    for (let u = 5; u <= 15; u++) for (let v = 5; v <= 15; v++) if (inReach(r, { u, v }, at.u, at.v)) n++;
    return n;
  };
  for (const r of ['square3', 'square5', 'tile', 'cross', 'bigCross', 'diamond', 'ring', 'cone', 'lance'] as const) assert.equal(count(r), REACH_TILES[r], r);
  assert.match(REACH_WORDS.cross, /five tiles/);
  assert.match(REACH_WORDS.ring, /eight tiles/);
  assert.match(REACH_WORDS.cone, /nine tiles/);
  assert.match(REACH_WORDS.lance, /four tiles/);
  // (a diamond and a big cross are five tiles from tip to tip)
  assert.ok(inReach('diamond', { u: 12, v: 10 }, 10, 10) && !inReach('diamond', { u: 13, v: 10 }, 10, 10));
  assert.ok(inReach('bigCross', { u: 12, v: 10 }, 10, 10) && !inReach('bigCross', { u: 13, v: 10 }, 10, 10));
  // (the Gravity Well pulls the foes within two steps: a diamond, never the corners of a 5x5)
  assert.equal(reachLine('gravityWell'), `Within ${['zero', 'one', 'two', 'three'][WELL_REACH]} tiles`);
  says(text('gravityWell'), `within ${['zero', 'one', 'two', 'three'][WELL_REACH]} tiles`, 'gravityWell');
});

test('the Enhancements say what the cast does at its top', () => {
  // (a shield, a cloud or a wall half as long again)
  for (const id of ['shield', 'bulwark', 'frostArmour', 'thornMantle'] as const) says(RIDERS[id], secs(SHIELD_MS * 1.5), id);
  says(RIDERS.poison, secs(POISON_MS + 3000), 'poison');
  // (Thorn Snare: its hold grows from 2s to 3s before the lance's share, so the Enhancement is half as long again as the spell's own line)
  const snareTop = 3000 * reachScale('snare');
  says(RIDERS.snare, secs(snareTop), 'snare');
  assert.ok(snareTop > SNARE_MS * reachScale('snare'), 'the Enhancement holds longer than the spell');
  assert.notEqual(RIDERS.snare.match(/[\d.]+s/)![0], text('snare').match(/[\d.]+s/)![0], 'and does not say the same time as the spell');
  // (one more of a thing)
  saysCount(RIDERS.wolves, WOLVES + 1, 'wolves');
  saysCount(RIDERS.mirage, DECOYS + 1, 'mirage');
  saysCount(RIDERS.raisedead, RAISE_COUNT + 1, 'raisedead');
  saysCount(RIDERS.starfall, SHOWER_SPOTS.length + 2, 'starfall');
  for (const id of ['firewall', 'icewall', 'bonewall', 'pikeWall'] as const) saysCount(RIDERS[id], 5, id);
  saysCount(RIDERS.gale, GALE_TILES + 1, 'gale');
  assert.ok(Number(RIDERS.warcry.match(/\d+/)![0]) > WARCRY_CHARGE && Number(RIDERS.timeSlip.match(/\d+/)![0]) > SLIP_CHARGE);
  assert.ok(Number(RIDERS.venom.match(/five|\d+/) ? 5 : 0) <= AIL.POISON_MAX, 'no more poison than a fighter can carry');
});

test('the spell card reads the fight\'s own numbers', () => {
  const k = { ranks: {}, enh: {}, mods: noMods() };
  const line = (id: SpellId, label: string) => spellCard(k, id).lines.find((l) => l.label === label)!;
  assert.equal(line('heal', 'Heal').now, pc(HEAL_SHARE));
  assert.equal(line('meteor', 'Blow').value, Math.round(METEOR_POWER * reachScale('meteor')));
  assert.equal(line('snare', 'Hold').now, secs(SNARE_MS * reachScale('snare')));
  assert.equal(line('poison', 'Bite').value, Math.round(POISON_DMG * reachScale('poison')));
  assert.equal(line('ironSkin', 'Harm taken').now, '-50%');
  assert.equal(line('ember', 'Mana').now, `free, +${BASIC_MANA} back`);
  // (a rank is 12% more strength and 6% off the cooldown, to rank 5)
  assert.deepEqual([...TREE_POWER], [1, 1, 1.12, 1.24, 1.36, 1.48]);
  assert.deepEqual([...TREE_COOL], [1, 1, 0.94, 0.88, 0.82, 0.76]);
  assert.equal(line('heal', 'Heal').next, pc(HEAL_SHARE * TREE_POWER[2]));
});

test('the passives that compare themselves with the spell hold to the spell as it is cast now', () => {
  // (Split Meteor: "about half strength" of the meteor's own blow)
  const split = (METEOR_POWER * PV.split) / (METEOR_POWER * reachScale('meteor'));
  assert.ok(split > 0.45 && split < 0.6, `Split Meteor lands ${split} of a meteor`);
  says(passive('meteor', 1), 'about half strength', 'Split Meteor');
  // (Pillar of Fire: "about six times" the eruption's own blow)
  const pillar = (INFERNO_POWER * PV.pillar) / (INFERNO_POWER * reachScale('inferno'));
  saysCount(passive('inferno', 1), Math.round(pillar), 'Pillar of Fire');
  // (Concentrate: "about eight times" the cloud's own bite)
  saysCount(passive('poison', 3), Math.round(5 / reachScale('poison')), 'Concentrate');
  // (Homing Star: "half again" the star's own blow)
  const homing = (STAR_POWER * PV.homing) / (STAR_POWER * reachScale('fallingStar'));
  assert.ok(Math.abs(homing - 1.5) < 0.1, `Homing Star lands ${homing} of a star`);
  says(passive('fallingStar', 2), 'half again as heavy', 'Homing Star');
  // (Shatter Field: the raw blow, lighter than the cross's and never doubled)
  assert.ok(SHATTER_POWER < SHATTER_POWER * reachScale('shatter'));
  says(passive('shatter', 3), 'lighter', 'Shatter Field');
  // (Molten Crater: a lighter blast)
  assert.ok(PV.molten < reachScale('meteor'));
});

test('the passives\' numbers are the numbers their code runs on', () => {
  const p = passive;
  const table: [string, string][] = [
    [p('shieldBash', 1), `${PV.chargeBack === 2 ? 'two' : PV.chargeBack} tiles`],
    [p('rally', 1), pc(PV.rallyToMe - 1)],
    [p('rally', 2), pc(PV.lastStand - 1)], [p('rally', 2), pc(PV.lastStandEach)],
    [p('rally', 3), pc(PV.rolling - 1)], [p('rally', 3), secs(PV.rollingMs)],
    [p('warcry', 2), pc(1 - PV.fear)], [p('warcry', 2), secs(PV.fearMs)],
    [p('pikeWall', 2), secs(PV.ringMs)],
    [p('bulwark', 1), pc(PV.formationEach)], [p('bulwark', 2), secs(PV.reflexMs)], [p('bulwark', 3), pc(PV.rearguard)],
    [p('quake', 1), secs(PV.crackMs)],
    [p('ironSkin', 1), secs(PV.statueMs)], [p('ironSkin', 3), secs(PV.flowMs)],
    [p('unbroken', 1), secs(PV.burdenMs)], [p('unbroken', 2), secs(PV.windMs)], [p('unbroken', 3), secs(PV.defyMs)],
    [p('ember', 1), secs(PV.emberLeapMs)], [p('ember', 3), pc(PV.kindled - 1)],
    [p('hearthfire', 1), pc(PV.ringHeal)], [p('hearthfire', 2), pc(PV.cauterise)], [p('hearthfire', 2), secs(PV.cauterMs)], [p('hearthfire', 3), pc(PV.gift)],
    [p('meteor', 2), secs(PV.crater)], [p('meteor', 3), secs(PV.boulderMs)],
    [p('cinders', 1), secs(PV.driftMs)], [p('cinders', 2), secs(PV.smokeMs)],
    [p('firewall', 1), secs(PV.followMs)], [p('flameLeap', 2), secs(PV.trailMs)],
    [p('phoenix', 1), secs(PV.phoenixBondMs)], [p('phoenix', 2), pc(PV.phoenixBurst)], [p('phoenix', 3), pc(PV.ash)],
    [p('heatHaze', 1), secs(PV.hazeMs)], [p('heatHaze', 3), secs(PV.hazeMs)],
    [p('heal', 1), pc(PV.overflowCap)], [p('heal', 2), pc(PV.slowMend * 6)], [p('heal', 2), pc(HEAL_SHARE)], [p('heal', 3), pc(PV.lifeline)], [p('heal', 3), secs(PV.linkMs)],
    [p('viperStrike', 2), pc(PV.openWound - 1)], [p('viperStrike', 2), secs(PV.woundMs)],
    [p('cleanse', 2), secs(PV.wardMs)],
    [p('radiance', 1), pc(PV.nova)], [p('radiance', 2), pc(PV.aura)], [p('radiance', 2), secs(PV.auraMs)], [p('radiance', 3), secs(PV.blindMs)],
    [p('smite', 3), pc(PV.martyr)], [p('sunbeam', 2), pc(PV.shelter)], [p('sunbeam', 3), secs(PV.noonMs)],
    [p('dawn', 1), pc(PV.firstLight)], [p('dawn', 2), pc(PV.morning)], [p('dawn', 2), secs(PV.wardMs)], [p('dawn', 3), pc(PV.slowDawn)],
    [p('frostArmour', 2), pc(PV.shell)], [p('frost', 1), secs(PV.coldMs)], [p('frost', 1), pc(PV.cold - 1)], [p('frost', 3), secs(PV.frozenMs)],
    [p('hail', 3), pc(PV.hailShield)], [p('icewall', 3), secs(PV.meltMs)], [p('icewall', 3), secs(PV.waterMs)],
    [p('mendingFrost', 1), pc(PV.cryo)], [p('mendingFrost', 1), secs(PV.cryoMs)], [p('mendingFrost', 2), pc(PV.comfort)], [p('mendingFrost', 2), secs(PV.handMs)],
    [p('deepfreeze', 1), secs(PV.tombMs)], [p('deepfreeze', 2), secs(PV.coreMs)], [p('deepfreeze', 3), secs(PV.deepMs)],
    [p('glacier', 3), secs(PV.riverMs)], [p('absoluteZero', 1), secs(PV.zeroMs)],
    [p('squall', 3), pc(PV.downpour)], [p('gale', 3), secs(PV.breakerMs)],
    [p('haste', 1), secs(PV.overMs)], [p('haste', 1), secs(PV.tireMs)], [p('haste', 3), secs(PV.marchMs)],
    [p('moonbeam', 1), pc(PV.crescent)], [p('moonbeam', 2), secs(PV.paleMs)], [p('moonbeam', 3), secs(PV.tidalMs)],
    [p('renewal', 1), pc(PV.phase1)], [p('renewal', 1), pc(PV.phase2)], [p('renewal', 1), pc(PV.phase3)], [p('renewal', 2), pc(PV.wide)], [p('renewal', 2), secs(PV.wideMs)],
    [p('mirage', 1), secs(PV.mirrorMs)], [p('mirage', 2), secs(PV.popMs)], [p('mirage', 3), secs(PV.misdirectMs)],
    [p('fallingStar', 3), String(PV.stardust)], [p('blink', 3), secs(PV.fadeMs)],
    [p('foresight', 1), secs(PV.premonitionMs)], [p('foresight', 2), secs(PV.keenMs)], [p('foresight', 3), secs(PV.sharedMs)],
    [p('comet', 1), secs(PV.tailMs)], [p('comet', 2), pc(PV.twin)], [p('comet', 3), secs(PV.cometStun)],
    [p('timeSlip', 1), secs(PV.rewindMs)], [p('timeSlip', 3), String(PV.borrowed)], [p('timeSlip', 3), secs(SLIP_COOL_MS)],
    [p('eclipse', 1), secs(PV.darkMs)], [p('eclipse', 2), pc(1 - HEX_MULT)], [p('eclipse', 2), secs(ECLIPSE_MS)], [p('eclipse', 3), secs(PV.shadowMs)], [p('eclipse', 3), pc(1 - PV.shadow)],
    [p('graveBolt', 1), secs(PV.echoMs)], [p('graveBolt', 1), secs(PV.echoLife)], [p('graveBolt', 3), secs(PV.rattleMs)],
    [p('drain', 2), secs(PV.leechMs)], [p('drain', 3), pc(PV.bloodPrice)],
    [p('bonewall', 1), secs(PV.cageMs)], [p('bonewall', 2), secs(PV.ossuaryMs)], [p('bonewall', 3), secs(PV.graspMs)],
    [p('boneSpear', 3), pc(PV.spearBack)], [p('wolves', 2), secs(PV.packMs)],
    [p('deathMark', 1), secs(PV.markMs)], [p('deathMark', 3), secs(PV.doomMs)],
    [p('resurrect', 1), pc(PV.undying)], [p('resurrect', 1), secs(PV.undyingMs)], [p('resurrect', 2), secs(PV.ritesMs)],
    [p('corpseBurst', 3), pc(PV.feast)],
    [p('raisedead', 1), secs(PV.championMs)], [p('raisedead', 2), secs(PV.hauntMs)], [p('raisedead', 3), secs(PV.pillarMs)], [p('raisedead', 3), secs(PV.pillarHold)],
    [p('armyOfDead', 1), secs(PV.legionMs)], [p('armyOfDead', 2), secs(PV.knightMs)],
  ];
  for (const [line, what] of table) says(line, what, 'passive');
  // (the counts and multiples said in words)
  saysCount(p('inferno', 1), 6, 'Pillar of Fire');
  saysCount(p('armyOfDead', 1), PV.legion, 'Legion');
  assert.equal(PV.kindledSpark, 2);
  says(p('sunspark', 2), 'twice as heavy', 'Kindled Spark');
  assert.equal(PV.focusedLance, 3);
  says(p('lance', 2), 'three times as heavy', 'Focused Lance');
  assert.equal(PV.many, 1 / 3);
  says(p('smite', 2), 'a third as heavy', 'Smite the Many');
  assert.equal(PV.trailCut, 0.75);
  says(p('heatHaze', 2), 'a quarter less harm', 'Haze Trail');
  assert.equal(PV.rainPow, 0.5);
  says(p('starfall', 3), 'half as heavy', 'Long Rain');
  assert.equal(PV.leech, 0.1);
  says(p('eclipse', 2), 'a tenth', 'Blood Moon');
  assert.equal(PV.leechShare, 1 / 3);
  says(p('drain', 2), 'a third', 'Leech Link');
  assert.equal(PV.marrow, 0.2);
  says(p('boneSpear', 2), 'A fifth of a mana', 'Marrow');
  assert.equal(PV.alpha, 2);
  says(p('wolves', 1), 'twice as strong', 'Alpha');
  assert.equal(PV.marked, 2);
  says(p('deathMark', 1), 'twice the harm', 'Marked for Death');
  assert.equal(PV.doom, 3);
  says(p('deathMark', 3), 'three times as heavy', 'Doom');
  assert.equal(PV.champion, 0.75);
  says(p('raisedead', 1), 'three-quarters', 'Champion');
  assert.equal(PV.mirrorHp, 0.5);
  assert.equal(PV.mirrorAtk, 0.25);
  says(p('mirage', 1), 'half its health, striking a quarter as hard', 'Mirror Image');
  assert.equal(PV.blinkStrike, 2);
  says(p('blink', 2), 'twice as hard', 'Blink Strike');
  assert.equal(PV.fearCharge * 2, WARCRY_CHARGE, 'Fearsome Cry: half the meter');
  assert.equal(PV.borrowed, 60);
  // (Legion's wraiths are half the Army's own)
  assert.ok(Math.abs(PV.legionBoost.hp / 1.3 - 0.5) < 0.01 && Math.abs(PV.legionBoost.atk / 1.1 - 0.5) < 0.01);
  says(p('armyOfDead', 1), 'half as strong', 'Legion');
  // (Iron Formation: a hero has four tiles right beside it, so four heroes at most count, under the rule's own cap)
  assert.ok(4 * PV.formationEach <= PV.formationMax);
  says(p('bulwark', 1), 'four at most', 'Iron Formation');
  // (Shed Skin: one mana more than a Basic's own)
  assert.equal(PV.chargeBack - 1 + BASIC_MANA, 2);
  says(p('viperStrike', 3), 'two mana back instead of one', 'Shed Skin');
});

test('the king\'s tree says what its passives and keys add', () => {
  const pass = (kind: string) => passiveWords(Object.values(PASSIVES).flat().find((x) => x!.kind === kind)!);
  says(pass('harm'), pc(MOD_STEP.harm), 'harm');
  says(pass('ward'), pc(MOD_STEP.ward), 'ward');
  says(pass('cool'), pc(MOD_STEP.cool), 'cool');
  says(pass('basicCool'), `${MOD_STEP.basicCool}s`, 'basicCool');
  says(pass('basicMana'), String(MOD_STEP.basicMana), 'basicMana');
  assert.equal(MOD_STEP.start, 0.5);
  says(pass('start'), 'half a mana', 'start');
  assert.deepEqual([...PASSIVE_NEED], [0, 0, 6, 6, 14, 14]);
  assert.equal(KEY_NEED, 24);
  assert.equal(FREE_RESPEC_BELOW, 10);
  // (each school's two keys: every third paid spell free, or a fifth more strength to its harm or its help)
  for (const [school, keys] of Object.entries(KEYS)) {
    assert.equal(keys!.length, 2, school);
    for (const key of keys!) {
      if (key.mods.thirdFree) assert.match(key.text, /Every third spell you pay for costs no mana/, key.name);
      else {
        const n = key.mods.harm ?? key.mods.ward ?? 0;
        says(key.text, pc(n), key.name);
        assert.match(key.text, key.mods.harm ? /strikes? \d+% harder/ : /\d+% stronger/, key.name);
      }
    }
  }
  // (and the fight takes them as said)
  const m = { king: { xp: 0, trees: { iron_stag: { nodes: {}, passives: { 'iron_stag:ward': 3 }, slots: [], key: 'iron_stag:oldGuard' } } } };
  const fx = kingFxOf(m as never, 'iron_stag');
  assert.ok(Math.abs(fx.mods.ward - (3 * MOD_STEP.ward + 0.2)) < 1e-9);
});

test('the Decrees say what they do', () => {
  says(DECREES.standFast.text, pc(STAND_FAST_SHARE), 'Stand Fast');
  says(DECREES.standFast.text, secs(STAND_FAST_MS), 'Stand Fast');
  says(DECREES.longWinter.text, secs(WINTER_MS), 'Long Winter');
  says(DECREES.stopClock.text, secs(CLOCK_MS), 'Stop the Clock');
  says(DECREES.rosePrice.text, pc(1 - HEX_MULT), "The Rose's Price");
  says(DECREES.rosePrice.text, secs(HEX_MS), "The Rose's Price");
  says(DECREES.highNoon.text, pc(NOON_HEAL), 'High Noon');
  assert.ok(!/burn/.test(DECREES.highNoon.text), 'High Noon strikes; it lays no burn');
  says(DECREES.gildedToll.text, pc(TOLL_RISE), 'The Gilded Toll');
  says(DECREES.gildedToll.text, pc(TOLL_HEAL), 'The Gilded Toll');
});
