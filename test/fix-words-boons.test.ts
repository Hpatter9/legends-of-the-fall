// FIX-WORDS (the Boons' area): the words a player reads about the run's Boons, the king's kept relics, the runes, the old gear's abilities
// that the awakenings and runes still switch on, the twists, the cart's potions, the remedies and the Rookery's rule, held to the numbers
// the sim runs on, so a balance pass cannot leave a description behind. Pure modules only; the pages' own lines are read as source text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { effectsOf, FOLDED_BOONS, GREAT_RELIC_IDS, PHOENIX_RISES, RELICS, relicEffects, relicText } from '../src/sim/relics';
import { ECHO_FILL, ECHO_RIDER, SETS, SET_RELICS, setBonus } from '../src/sim/relicSets';
import { BOON_PICKS, BOON_STAGE, ROAD_BOON_IDS } from '../src/sim/roadBoons';
import { prizeWords, ROAD_PRIZES } from '../src/sim/roadPrizes';
import { LEGEND_LIST } from '../src/sim/legendBases';
import { KEPT, KEPT_IDS, keptRule, rankValue, SOCKETS as KEPT_SOCKETS } from '../src/sim/keptRelics';
import { EMBER_START, HOURGLASS_MS, LANTERN_LIVES, SHADE_UNDEAD, WOVEN_MAX, WOVEN_MS } from '../src/sim/keptFight';
import { LIVES, REVIVE_HP, REVIVE_MS } from '../src/sim/lives';
import { WEAK_MULT } from '../src/sim/armyWeakness';
import { ARMIES } from '../src/sim/armies';
import { BAG_MAX, canMerge, FLOURISH_S, RETIRED_KINDS, RUNE_EVERY, RUNE_FLOURISH, RUNE_KINDS, RUNE_LEVEL, RUNE_SIGNATURE, RUNE_STATS, runeText, newRunes, slotsOf, waveGivesRune, type Rune } from '../src/sim/runes';
import { ABILITIES } from '../src/sim/equipBases';
import { describeAbility, nth } from '../src/sim/equipment';
import { LOW_SHARE } from '../src/sim/equipFx';
import { BANNER_MULT, GUARD_SHARE } from '../src/sim/abilities';
import { TWISTS } from '../src/sim/twists';
import { POTIONS } from '../src/sim/market';
import { CURSE_FOES, SHRINE_ATK, SHRINE_HP, TRAIN_ATK, TRAIN_HP } from '../src/sim/events';
import { ELIXIR_MAX, REMEDY_LIST, SATCHEL_MAX } from '../src/sim/remedies';
import { CONTENT_KINDS, contentCountWord } from '../src/sim/unlockRules';
import { CONTENT_HEROES } from '../src/sim/contentHeroes';
import { CROSS_TUNE } from '../src/sim/books';
import { TOME_DROPS } from '../src/sim/tomes';

/** A share as the words give it: 0.06 is "6%". */
const P = (x: number): string => `${Math.round(x * 1000) / 10}%`;
const has = (id: string, text: string, ...parts: string[]): void => {
  for (const p of parts) assert.ok(text.includes(p), `${id}: "${text}" should say "${p}"`);
};

test('every Boon of the keep says the numbers its effects carry', () => {
  const r = RELICS;
  const fx = (id: string) => r[id].effects;
  const h = (id: string) => r[id].effects.hooks!;
  const words = (id: string) => relicText(id);
  has('banner', words('banner'), `+${P(fx('banner').hp! - 1)} hp`, `+${P(h('banner').unbroken!)} attack`);
  const scroll = r.scholarScroll.grow!;
  has('scholarScroll', words('scholarScroll'), `+${P(fx('scholarScroll').atk! - 1)} attack`, `charge ${P(scroll.base)} faster`, `${P(scroll.per)} more`, `(to ${P(scroll.max)})`);
  assert.equal(scroll.mark, 'won');
  has('holyChalice', words('holyChalice'), `+${P(fx('holyChalice').hp! - 1)} hp`, `with ${h('holyChalice').startMana} mana`, `fills ${P(fx('holyChalice').mana! - 1)} faster`);
  has('saintMedal', words('saintMedal'), `heals ${P(h('saintMedal').lastStand!.heal)}`, `takes ${P(h('saintMedal').lastStand!.guard)} less`);
  has('ironShield', words('ironShield'), `take ${P(fx('ironShield').guard!)} less`, `${P(1 - fx('ironShield').speed!)} slower`);
  has('hourglass', words('hourglass'), `${P(fx('hourglass').speed! - 1)} faster`, `fills ${P(fx('hourglass').mana! - 1)} faster`, `first ${h('hourglass').earlyMana! / 1000} seconds`);
  has('frostSapphire', words('frostSapphire'), `deals ${P(h('frostSapphire').fullAtk!)} more`, `skills ${P(h('frostSapphire').fullCharge!)} faster`);
  // (the back row's is the two together: the Cloak's own hp, then the back row's share on top)
  has('winterCloak', words('winterCloak'), `+${P(fx('winterCloak').hp! - 1)} hp`, `+${Math.round((fx('winterCloak').hp! * (1 + h('winterCloak').backHp!) - 1) * 100)}% for heroes on the back row`);
  has('phoenix', words('phoenix'), `after ${PHOENIX_RISES} rises`, `+${P(effectsOf('phoenix', { marks: { rises: PHOENIX_RISES } })!.atk! - 1)} attack`, 'a third of its health');
  assert.equal(Math.round(fx('warDrum').first! / 100), 3, 'the Siege Drum: "a third of a second"');
  has('warDrum', words('warDrum'), 'a third of a second', `deal ${P(h('warDrum').earlyAtk!.v)} more`, `first ${h('warDrum').earlyAtk!.ms / 1000} seconds`);
  has('emberRuby', words('emberRuby'), `+${P(fx('emberRuby').atk! - 1)} attack`, `${P(h('emberRuby').startHp!)} of their health down`);
  has('bellows', words('bellows'), `+${P(fx('bellows').atk! - 1)} attack`, `charge ${P(fx('bellows').charge! - 1)} faster`);
  has('fireBucket', words('fireBucket'), `take ${P(h('fireBucket').fullGuard!)} less`);
  has('dragonScale', words('dragonScale'), `take ${P(fx('dragonScale').guard!)} less damage`, `${Math.round((1 - (1 - fx('dragonScale').guard!) * (1 - h('dragonScale').bossGuard!)) * 100)}% less from bosses`);
  const charm = h('featherCharm').earlyDodge!;
  has('featherCharm', words('featherCharm'), `slip ${P(fx('featherCharm').dodge!)} of blows`, `${P(fx('featherCharm').dodge! + charm.v)} in`, `first ${charm.ms / 1000} seconds`);
  const hawk = r.hawkEye.grow!;
  has('hawkEye', words('hawkEye'), `+${P(fx('hawkEye').atk! - 1)} attack`, `+${P(hawk.base)} crit chance`, `${P(hawk.per)} more`, `(to ${P(hawk.max)})`);
  assert.equal(hawk.mark, 'elites');
  has('shadowCloak', words('shadowCloak'), `slip ${P(fx('shadowCloak').dodge!)} of blows`, `take ${P(-fx('shadowCloak').guard!)} more`);
  has('viperFang', words('viperFang'), `+${P(fx('viperFang').atk! - 1)} attack`, `+${P(fx('viperFang').crit!)} crit chance`, `deal ${P(h('viperFang').execCrit!)} more`);
  const whet = r.whetstone.grow!;
  has('whetstone', words('whetstone'), `+${P(whet.base)} attack`, `${P(whet.per)} more`, `(to ${P(whet.max)})`);
  has('swiftBoots', words('swiftBoots'), `${P(fx('swiftBoots').speed! - 1)} faster`, `${P(1 - fx('swiftBoots').hp!)} less hp`);
  has('wolfFang', words('wolfFang'), `+${P(fx('wolfFang').atk! - 1)} attack`, `${P(h('wolfFang').beast!)} more against beasts`);
  const grief = h('beastHarness').grief!;
  has('beastHarness', words('beastHarness'), `act ${P(grief.speed)} faster`, `for ${grief.ms / 1000} seconds`, 'up to three at once');
  assert.equal(grief.max, 3);
  // (the Crown-Piece: its 8, one more for every 50 gold held, to 16)
  has('luckyCoin', words('luckyCoin'), `+${fx('luckyCoin').gold} gold`, 'every 50 gold', `(to +${effectsOf('luckyCoin', { gold: 1e6 })!.gold})`);
  assert.equal(effectsOf('luckyCoin', { gold: 49 })!.gold, fx('luckyCoin').gold);
  assert.equal(effectsOf('luckyCoin', { gold: 50 })!.gold, fx('luckyCoin').gold! + 1);
  has('gildedIngot', words('gildedIngot'), `+${fx('gildedIngot').gold} gold`, `${P(fx('gildedIngot').price! - 1)} higher`);
  has('jewelCrown', words('jewelCrown'), `+${P(fx('jewelCrown').hp! - 1)} hp`, `+${P(fx('jewelCrown').atk! - 1)} attack`, `costs ${-fx('jewelCrown').gold!} gold`);
  has('spyglass', words('spyglass'), `deal ${P(h('spyglass').shotAtk!)} more`, `${Math.round(((1 + h('spyglass').shotAtk!) * (1 + h('spyglass').highShot!) - 1) * 100)}% from above`);
  has('sunCrown', words('sunCrown'), `+${P(fx('sunCrown').atk! - 1)} attack`, `+${P(fx('sunCrown').hp! - 1)} hp`, `${P(h('sunCrown').champion!)} more hp and attack`);
  has('dragonHeart', words('dragonHeart'), `+${P(fx('dragonHeart').hp! - 1)} hp`, `take ${P(fx('dragonHeart').guard!)} less`, `${P(h('dragonHeart').bossAtk!)} more attack`);
  has('stormRing', words('stormRing'), `${P(fx('stormRing').speed! - 1)} faster`, `+${P(fx('stormRing').crit!)} crit chance`, `${P(h('stormRing').struck!)} of its health down`);
  assert.equal(fx('voidLens').charge, fx('voidLens').mana, "the Void's Eye: one number for the skills and the mana");
  has('voidLens', words('voidLens'), `+${P(fx('voidLens').atk! - 1)} attack`, `${P(fx('voidLens').charge! - 1)} faster`, `${P(h('voidLens').foeHp!)} more hp`);
  const names = r.bookOfNames.grow!;
  has('bookOfNames', words('bookOfNames'), `+${P(names.per)} attack`, `(to ${P(names.max)})`);
  assert.equal(names.mark, 'fallen');
});

test("every Boon of the Eidolons' hoards says the numbers its effects carry", () => {
  const fx = (id: string) => SET_RELICS[id].effects;
  const h = (id: string) => SET_RELICS[id].effects.hooks!;
  const words = (id: string) => relicText(id);
  has('cinderCollar', words('cinderCollar'), `+${P(fx('cinderCollar').atk! - 1)} attack`, `heal ${P(h('cinderCollar').healLess!)} less`);
  has('ashTooth', words('ashTooth'), `+${P(h('ashTooth').killAtk!.v)} attack`, `(to +${P(h('ashTooth').killAtk!.max)})`);
  has('emberBrand', words('emberBrand'), `+${P(fx('emberBrand').crit!)} crit chance`);
  has('rimePearl', words('rimePearl'), `slowed ${P(h('rimePearl').foeSlow!.v)}`, `for ${h('rimePearl').foeSlow!.ms / 1000} seconds`);
  has('wyrmVial', words('wyrmVial'), `charge ${P(fx('wyrmVial').charge! - 1)} faster`, 'for a second');
  assert.equal(h('wyrmVial').firstFreeze, 1000);
  has('glacierStep', words('glacierStep'), `slip ${P(fx('glacierStep').dodge!)} of blows`, `${P(fx('glacierStep').dodge! + h('glacierStep').stillDodge!)} while they stand still`);
  has('maneThread', words('maneThread'), `+${P(fx('maneThread').hp! - 1)} hp`, 'under a quarter health', `heals ${P(h('maneThread').rescue!.heal)}`);
  assert.equal(h('maneThread').rescue!.under, 0.25);
  has('dawnChart', words('dawnChart'), `fills ${P(fx('dawnChart').mana! - 1)} faster`);
  has('oathRing', words('oathRing'), `heal ${P(h('oathRing').killHeal!)} of their health`);
  has('thunderHorn', words('thunderHorn'), `${P(fx('thunderHorn').speed! - 1)} faster`);
  has('copperTorc', words('copperTorc'), `charge ${P(fx('copperTorc').charge! - 1)} faster`, `${P(1 - fx('copperTorc').hp!)} less hp`);
  has('tempestRing', words('tempestRing'), `+${P(fx('tempestRing').crit!)} crit chance`, 'every sixth blow');
  assert.equal(h('tempestRing').echoEvery, 6);
  has('graniteHeart', words('graniteHeart'), `+${P(fx('graniteHeart').hp! - 1)} hp`, `${P(1 - fx('graniteHeart').speed!)} slower`);
  has('quarryGauntlet', words('quarryGauntlet'), `take ${P(fx('quarryGauntlet').guard!)} less damage`, `${Math.round((1 - (1 - fx('quarryGauntlet').guard!) * (1 - h('quarryGauntlet').stillGuard!)) * 100)}% for heroes who have not moved`);
  has('mossBell', words('mossBell'), `heal ${P(h('mossBell').regen!)} of their health a second`);
  has('voidShard', words('voidShard'), `+${P(fx('voidShard').atk! - 1)} attack`);
  has('dragonSigil', words('dragonSigil'), `skills charge ${P(fx('dragonSigil').charge! - 1)} faster`, `ultimates charge ${P(h('dragonSigil').ultPace!)} faster`);
  has('doomHelm', words('doomHelm'), `take ${P(fx('doomHelm').guard!)} less damage`, 'half a second');
  assert.equal(fx('doomHelm').first, 500);
});

test('the chapters and hoards say what two and three of them give, the three adding to the two', () => {
  const s = SETS;
  has('holy', s.holy.two.text, `+${P(s.holy.two.fx!.hp! - 1)} hp`);
  has('holy', s.holy.three.text, `${P(s.holy.three.hooks!.regen!)} of their hp a second`);
  has('frost', s.frost.two.text, `${P(s.frost.two.fx!.guard!)} less damage`);
  has('fire', s.fire.two.text, `+${P(s.fire.two.fx!.crit!)} crit chance`);
  has('shadow', s.shadow.two.text, `slip ${P(s.shadow.two.fx!.dodge!)} of blows`);
  has('shadow', s.shadow.three.text, `+${P(s.shadow.three.fx!.crit!)} crit chance`);
  has('beast', s.beast.two.text, `${P(s.beast.two.fx!.speed! - 1)} faster`);
  has('beast', s.beast.three.text, `+${P(s.beast.three.fx!.atk! - 1)} attack`, `${P(s.beast.three.fx!.speed! - 1)} faster still`);
  has('fortune', s.fortune.two.text, `+${s.fortune.two.fx!.gold} gold`);
  // (three of the Treasury pay the two's gold and the three's: the words say "more")
  has('fortune', s.fortune.three.text, `+${s.fortune.three.fx!.gold} gold more`, `+${P(s.fortune.three.fx!.hp! - 1)} hp`);
  assert.equal(setBonus(['luckyCoin', 'gildedIngot', 'jewelCrown']).fx.gold, s.fortune.two.fx!.gold! + s.fortune.three.fx!.gold!);
  has('askel', s.askel.two.text, `+${P(s.askel.two.fx!.atk! - 1)} attack`);
  has('nivra', s.nivra.two.text, `${P(s.nivra.two.fx!.guard!)} less damage`);
  has('aurelan', s.aurelan.two.text, `+${P(s.aurelan.two.fx!.hp! - 1)} hp`);
  has('voltara', s.voltara.two.text, `${P(s.voltara.two.fx!.speed! - 1)} faster`);
  has('gorm', s.gorm.two.text, `+${P(s.gorm.two.fx!.hp! - 1)} hp`);
  assert.equal(Math.round(s.vaelkhar.two.fx!.first! / 100), 3, "Vaelkhar's Hoard: a third of a second");
  for (const id of ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar']) has(id, s[id].three.text, `fills ${P(ECHO_FILL - 1)} faster`, 'half as long again');
  assert.equal(ECHO_RIDER, 1.5);
});

test("the Long Road's Boons: three offered after the mid-boss, the hoards and the Storied ones, and the folded three never", () => {
  assert.equal(BOON_PICKS, 3);
  assert.equal(BOON_STAGE, 5);
  assert.equal(ROAD_BOON_IDS.length, Object.keys(SET_RELICS).length + GREAT_RELIC_IDS.length);
  for (const id of FOLDED_BOONS) assert.ok(!ROAD_BOON_IDS.includes(id), id);
  // (every Boon the road can offer has a line to read, with no word of the gone "relic" in it)
  for (const id of ROAD_BOON_IDS) {
    assert.ok(relicText(id).length > 8, id);
    assert.doesNotMatch(`${relicText(id)} ${RELICS[id].lore ?? ''}`, /\brelics?\b/i, id);
  }
  const view = readFileSync('src/roadBoonsView.ts', 'utf8');
  assert.match(view, /Choose one Boon for the rest of this run/);
  // (the satchel's empty line names where Boons come from now, the events being off)
  assert.doesNotMatch(readFileSync('src/events.ts', 'utf8'), /events, chests and merchants have them/);
});

test("the waystones' prizes: a legend is called a legend, and each legend's written source is its waystone", () => {
  assert.equal(prizeWords({ kind: 'legend', id: 'helmSevenWinters' }), 'Helm of Seven Winters (legend)');
  assert.equal(prizeWords({ kind: 'relic', id: 'gravesong' }), 'Gravesong (Unique relic)');
  for (const [n, prizes] of Object.entries(ROAD_PRIZES))
    for (const p of prizes) {
      const legend = LEGEND_LIST.find((l) => l.id === p.id)?.legend;
      if (!legend) continue;
      assert.ok(legend.source.includes(`(stage ${Number(n) * 10})`), `${p.id}: "${legend.source}" should name stage ${Number(n) * 10}`);
    }
});

test("the king's kept relics: each rule's fixed numbers are the fight's own", () => {
  assert.equal(KEPT_IDS.length, 21);
  assert.equal(KEPT_SOCKETS, 3);
  for (const rank of [1, 3, 5]) {
    has('mourningBell', keptRule('mourningBell', rank), `(not ${REVIVE_HP * 100}%)`, `${Math.round(rankValue('mourningBell', 'hp', rank) * 100)}% health`);
    has('lastLantern', keptRule('lastLantern', rank), `With ${LANTERN_LIVES} lives or fewer left`);
    has('spellCrown', keptRule('spellCrown', rank), `for ${WOVEN_MS / 1000} s`, `stacking ${WOVEN_MAX} times`);
    has('weakCodex', keptRule('weakCodex', rank), `(not ×${WEAK_MULT})`, `×${rankValue('weakCodex', 'weak', rank)}`);
    has('marrowChalice', keptRule('marrowChalice', rank), `${LIVES + rankValue('marrowChalice', 'lives', rank)} lives (not ${LIVES})`, `(not ${REVIVE_MS / 1000} s)`);
    has('greatEmber', keptRule('greatEmber', rank), `at ${EMBER_START * 100}% health`);
  }
  // (the Codex ignores the resistances from rank III, and the Cord counts two traits from rank IV: `keptDamage`, `kinTraits`)
  assert.doesNotMatch(keptRule('weakCodex', 2), /resistances/);
  assert.match(keptRule('weakCodex', 3), /resistances are ignored/);
  assert.match(keptRule('kinshipCord', 3), /strongest trait counts one hero more/);
  assert.match(keptRule('kinshipCord', 4), /two strongest traits each count one hero more/);
  has('karnokHourglass', keptRule('karnokHourglass'), `turns back ${HOURGLASS_MS / 1000} seconds`);
  assert.equal(rankValue('karnokHourglass', 'ms', 1), HOURGLASS_MS);
  has('lichPhylactery', keptRule('lichPhylactery'), `for ${rankValue('lichPhylactery', 'ms', 1) / 1000} s`, `strikes at ${rankValue('lichPhylactery', 'atk', 1) * 100}%`, `With Undead ${SHADE_UNDEAD}`);
  // (the feats, as their cards word them)
  assert.equal(ARMIES.length, 9);
  assert.match(KEPT.firstCrown.feat!, /all nine armies/);
  assert.ok(ROAD_PRIZES[6].some((p) => p.id === 'gravesong') && KEPT.gravesong.feat!.includes('sixth waystone (stage 60)'));
  assert.ok(ROAD_PRIZES[10].some((p) => p.id === 'karnokHourglass') && KEPT.karnokHourglass.feat!.includes('tenth waystone (stage 100)'));
});

test('runes: six kinds, a bag of six, one a hero, one every eighth wave, and only twins merge', () => {
  assert.equal(RUNE_KINDS.length, 6);
  assert.equal(BAG_MAX, 6);
  assert.equal(slotsOf(newRunes()), 1);
  assert.equal(RUNE_EVERY, 8);
  assert.ok(waveGivesRune(1, 20) && waveGivesRune(8, 20) && waveGivesRune(20, 20) && !waveGivesRune(4, 20));
  for (const k of Object.keys(RETIRED_KINDS)) assert.ok(!(RUNE_KINDS as readonly string[]).includes(k), k);
  const rune = (id: number, kind: Rune['kind'], lv: Rune['lv']): Rune => ({ id, kind, lv });
  assert.equal(canMerge(rune(1, 'ember', 1), rune(2, 'ember', 1)), true);
  assert.equal(canMerge(rune(1, 'ember', 1), rune(2, 'gale', 1)), false);
  assert.equal(canMerge(rune(1, 'ember', 1), rune(2, 'ember', 2)), false);
  // (so the rune's card may not say any rune of its level merges with it, nor that the result takes the other's kind)
  const page = readFileSync('src/runeFloat.ts', 'utf8');
  assert.doesNotMatch(page, /Drag any rune of level/);
  assert.match(page, /only two runes of one colour and level merge/);
  // (a rune's line reads its numbers from the table, at its level)
  assert.ok(runeText({ kind: 'ember', lv: 1 }).includes(`+${P(RUNE_STATS.ember.atk!)} attack`));
  assert.ok(runeText({ kind: 'ember', lv: 2 }).includes(`+${P(RUNE_STATS.ember.atk! * RUNE_LEVEL[2])} attack`));
});

test("runes: each signature's and flourish's words are the ability it switches on", () => {
  const a = (id: string) => ABILITIES[id];
  for (const k of RUNE_KINDS) {
    assert.ok(a(RUNE_SIGNATURE[k]!.id), `${k}: its signature is a known ability`);
    assert.ok(a(RUNE_FLOURISH[k]!.id), `${k}: its flourish is a known ability`);
  }
  assert.deepEqual([a('emberBurst').trig, a('emberBurst').kind], ['kill', 'burst']);
  assert.match(RUNE_SIGNATURE.bulwark!.text, /every fourth blow taken/);
  assert.deepEqual([a('parryBlow').trig, a('parryBlow').n, a('parryBlow').kind], ['struck', 4, 'guard']);
  assert.match(RUNE_SIGNATURE.arcana!.text, /every fifth blow gathers skill charge/);
  assert.deepEqual([a('inkWell').trig, a('inkWell').n, a('inkWell').kind], ['nth', 5, 'charge']);
  assert.deepEqual([a('quickWind').trig, a('quickWind').kind], ['kill', 'haste']);
  assert.deepEqual([a('keenEye').trig, a('keenEye').kind], ['crit', 'bleed']);
  assert.deepEqual([a('mendingKnot').trig, a('mendingKnot').kind], ['low', 'heal']);
  // (Ember V: not every blow burns; the share is the ability's chance at the flourish's strength)
  assert.equal(Math.round(Math.min(0.9, a('dragonfire').p! * FLOURISH_S) * 10), 3);
  assert.match(RUNE_FLOURISH.ember!.name, /three blows in ten burn/);
  assert.deepEqual([a('scaledWard').trig, a('scaledWard').kind], ['start', 'shield']);
  assert.deepEqual([a('meditation').trig, a('meditation').n, a('meditation').kind], ['tick', 1, 'charge']);
  assert.deepEqual([a('sprint').trig, a('sprint').kind], ['start', 'haste']);
  assert.deepEqual([a('luckyStrike').trig, a('luckyStrike').kind], ['crit', 'charge']);
  assert.deepEqual([a('verdantMending').trig, a('verdantMending').n, a('verdantMending').kind], ['tick', 1, 'regen']);
});

test("the old gear's abilities in words: a count's ending, the low mark, the guard's half and the banner's share", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 7, 11, 12, 13, 21, 22, 23].map(nth), ['1st', '2nd', '3rd', '4th', '5th', '7th', '11th', '12th', '13th', '21st', '22nd', '23rd']);
  assert.match(describeAbility(ABILITIES.flurry), /^Every 3rd blow: /);
  assert.match(describeAbility(ABILITIES.boltVolley), /^Every 3rd blow: /);
  assert.match(describeAbility(ABILITIES.steelResolve), /^Every 7th blow taken: /);
  for (const ab of Object.values(ABILITIES)) assert.doesNotMatch(describeAbility(ab), /\b[123]th\b/, ab.id);
  assert.ok(describeAbility(ABILITIES.secondWind).startsWith(`Once, below ${LOW_SHARE * 100}% hp`));
  assert.equal(GUARD_SHARE, 0.5, '"takes half damage"');
  assert.ok(describeAbility(ABILITIES.warCry).includes(`(+${Math.round((BANNER_MULT - 1) * 100)}%)`));
  assert.ok(describeAbility(ABILITIES.bannerPlates).includes(`(+${Math.round((BANNER_MULT - 1) * 100)}%)`));
  // (the numbers of a few, at full strength)
  assert.equal(describeAbility(ABILITIES.dragonfire), `${ABILITIES.dragonfire.p! * 100}% of blows: sets the foe alight (${ABILITIES.dragonfire.v! * 100}% of attack a second)`);
  assert.equal(describeAbility(ABILITIES.rebirth), `Once, when it would fall: rises at ${ABILITIES.rebirth.v! * 100}% hp`);
});

test('the twists say the numbers they lay on a fight, in British spelling', () => {
  const t = TWISTS;
  has('fog', t.fog.text, `loses ${t.fog.fx.fog} range`);
  has('holy', t.holy.text, `${P(t.holy.fx.heal! - 1)} stronger`);
  has('lava', t.lava.text, `${t.lava.fx.lava} tiles`);
  has('gale', t.gale.text, `jumps ${t.gale.fx.jump} higher`);
  has('bloodmoon', t.bloodmoon.text, `${P(t.bloodmoon.fx.foeAtk! - 1)} harder`);
  has('haste', t.haste.text, `${P(t.haste.fx.pace! - 1)} faster`);
  has('frost', t.frost.text, `${P(1 - t.frost.fx.chill!)} slower`);
  has('mana', t.mana.text, `${P(t.mana.fx.mana! - 1)} faster`);
  has('cursed', t.cursed.text, `${P(t.cursed.fx.wound!)} down`);
  has('glory', t.glory.text, `${P(t.glory.fx.heroAtk! - 1)} harder`);
  has('fortified', t.fortified.text, `+${P(t.fortified.fx.foeHp! - 1)} hp`);
  has('rollingGales', t.rollingGales.text, `by ${t.rollingGales.fx.gales} tile`);
  has('hotCoals', t.hotCoals.text, `${t.hotCoals.fx.coals} tiles`, 'smoulder');
  for (const x of Object.values(t)) assert.doesNotMatch(x.text, /smolder|color|armor|center\b|gray/i, x.id);
});

test("the cart's potions, the shrine, the training and the remedies say their own numbers", () => {
  const potion = (id: string) => POTIONS.find((p) => p.id === id)!;
  has('iron', potion('iron').text, `+${P((potion('iron').buff as { hp: number }).hp - 1)} hp`);
  has('fire', potion('fire').text, `+${P((potion('fire').buff as { atk: number }).atk - 1)} attack`);
  has('quick', potion('quick').text, `${P((potion('quick').buff as { speed: number }).speed - 1)} faster`);
  // (the events' lines are built from these: whole numbers of percent)
  for (const v of [SHRINE_HP, SHRINE_ATK, CURSE_FOES, TRAIN_HP, TRAIN_ATK]) assert.match(String(v * 100), /^\d+$/, String(v));
  for (const r of REMEDY_LIST) {
    if (r.heal >= 1) assert.match(r.text, /to full$/, r.id);
    else has(r.id, r.text, `+${P(r.heal)} hp`);
    assert.equal(/every hero/.test(r.text), r.all, r.id);
  }
  assert.equal(SATCHEL_MAX, 5);
  assert.equal(ELIXIR_MAX, 1);
  // (the Supplies tab left the War Council with PARTY-LINE 2: a run carries the best remedies owned)
  assert.doesNotMatch(readFileSync('src/runeTray.ts', 'utf8'), /Supplies tab/);
});

test('the Rookery counts the heroes who never come by raven from the list itself', () => {
  assert.equal(CONTENT_KINDS.length, CONTENT_HEROES.length);
  assert.equal(CONTENT_KINDS.length, 15);
  assert.equal(contentCountWord(), 'Fifteen');
  const page = readFileSync('src/gacha.ts', 'utf8');
  assert.match(page, /\$\{contentCountWord\(\)\} heroes answer only when word of your deeds reaches them/);
  assert.doesNotMatch(page, /Ten heroes answer/);
});

test("the pages' fixed words that lean on a constant: the Scriptorium's three quarters, the chest shop's tomes", () => {
  assert.equal(CROSS_TUNE, 0.75);
  assert.match(readFileSync('src/skillBookView.ts', 'utf8'), /at three quarters of its strength, one such book a hero/);
  const shop = readFileSync('src/shopView.ts', 'utf8');
  // (bronze: one small, sometimes two; silver: two small, perhaps a medium; gold: a medium and two small, perhaps a large)
  assert.match(shop, /bronze: 'A small XP tome, sometimes two'/);
  assert.deepEqual([TOME_DROPS.bronze.small.n, TOME_DROPS.bronze.small.extra > 0, TOME_DROPS.bronze.medium.n + TOME_DROPS.bronze.medium.extra + TOME_DROPS.bronze.large.n + TOME_DROPS.bronze.large.extra], [1, true, 0]);
  assert.match(shop, /silver: 'Two small XP tomes, and perhaps a medium'/);
  assert.deepEqual([TOME_DROPS.silver.small.n, TOME_DROPS.silver.small.extra, TOME_DROPS.silver.medium.n, TOME_DROPS.silver.medium.extra > 0, TOME_DROPS.silver.large.n + TOME_DROPS.silver.large.extra], [2, 0, 0, true, 0]);
  assert.match(shop, /gold: 'A medium and two small XP tomes, and perhaps a large'/);
  assert.deepEqual([TOME_DROPS.gold.small.n, TOME_DROPS.gold.medium.n, TOME_DROPS.gold.large.n, TOME_DROPS.gold.large.extra > 0], [2, 1, 0, true]);
  // (a sum of the relics' numbers still folds as the words promise: two relics' shares add)
  assert.equal(relicEffects(['ironShield', 'dragonScale']).guard, RELICS.ironShield.effects.guard! + RELICS.dragonScale.effects.guard!);
});
