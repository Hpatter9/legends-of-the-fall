// FIX-WORDS, the foes' area: the words a player reads about a foe, an army, the daily, the Long Road and the Nemesis War, held to the
// numbers the sim runs on, so a balance pass that moves a number cannot leave its words behind. Each test parses the number out of the
// words (or asks for the constant in them) and compares it with the code's own. Pure modules only: no Pixi, no DOM.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KITS, type Passive } from '../src/sim/abilities';
import { ARMIES, armyNeed, ARMY_WAVES } from '../src/sim/armies';
import { armyRules, timeTarget } from '../src/sim/armyStars';
import type { Battle, Unit } from '../src/sim/battle';
import { FOE_ENTRIES, shownEntries, whereMet } from '../src/sim/codex';
import { FOE_LORE } from '../src/sim/codexLore';
import { TROPHIES } from '../src/sim/council';
import { DAILY_WAVES, dailyArmy } from '../src/sim/daily';
import { DAILY_THEMES, FEATURED_PLUS, SWARM_HP, themeFx, themeGoalText, traitPlural } from '../src/sim/dailyThemes';
import { DUEL_HEAL, DUEL_SHAMED, DUELLIST_MARK, duelMs, type DuelOffer } from '../src/sim/duel';
import { ELITE_FOES } from '../src/sim/eliteFoes';
import { TRIALS } from '../src/sim/eidolonTrials';
import { FEATURES } from '../src/sim/featureUnlocks';
import { CHARGE_MULT, CHARGE_RUN } from '../src/sim/foeStyles';
import { bountyOf, HUNT, HUNT_GUARD } from '../src/sim/hunt';
import { LIVES } from '../src/sim/lives';
import { MODE_NEED, opensAt, SPELLS_NEED } from '../src/sim/modeUnlock';
import { MOCKING_ATK, type NemSnap } from '../src/sim/nemesis';
import { TEMPER, TEMPER_COUNCIL, TEMPER_FIGHT, TEMPER_FLEE } from '../src/sim/nemesisTemper';
import { AVENGER_ATK, AVENGER_CHARGE, CRAVEN_AT, HUNTED_FLEE, nemHurt, nemHold, nemMove, nemSpare, nemStrike, STUDY, TRAITS as NEM_TRAITS, VAIN_DUEL, VENGEFUL, weakWords, type UnitNem } from '../src/sim/nemesisTraits';
import { PLOT } from '../src/sim/politics';
import { ROAD_NEED, STRETCH, waystoneStage, type WaystonePay } from '../src/sim/road';
import { SPARE } from '../src/sim/spare';
import { TIERS } from '../src/sim/tiers';
import { TRAITS, traitsOf } from '../src/sim/traits';
import { UNITS } from '../src/sim/units';
import { REVIVE_SHARE } from '../src/sim/wounds';
import { clockWords, duelWords } from '../src/duelRules';
import { markLine } from '../src/roadMapRules';
import { roadSub, waystoneLines } from '../src/roadRules';
import { startedMeta } from '../src/sim/meta';

// ---- the foes' passives --------------------------------------------------------------------------------------------------------

/** The ways the game's words say a share: "15%", or its fraction in words. */
const shareWords = (x: number): string[] => {
  const pct = `${Math.round(x * 100)}%`;
  const named: Record<string, string[]> = {
    '0.1': ['a tenth'],
    '0.16': ['a sixth'],
    '0.2': ['a fifth'],
    '0.25': ['a quarter'],
    '0.33': ['a third'],
    '0.5': ['half'],
  };
  return [pct, ...(named[String(x)] ?? [])];
};
const says = (text: string, x: number): boolean => shareWords(x).some((w) => text.toLowerCase().includes(w));

/** Every foe with a kit: the common foes, the armies' kinds, the bosses, the elites and the Eidolons in their trials. */
// (the mythic heroes' trial foes, `trial_...`, fight with those heroes' own kits: the heroes' words, checked with the heroes)
const FOE_KITS = Object.values(UNITS).filter((u) => u.side === 'foe' && KITS[u.id] && !u.id.startsWith('trial_'));

test('a foe\'s passive says the numbers it runs on', () => {
  assert.ok(FOE_KITS.length > 70, `only ${FOE_KITS.length} foe kits found`);
  for (const u of FOE_KITS) {
    const p: Passive = KITS[u.id].passive;
    const t = p.text;
    const at = `${u.id} (${p.name}): "${t}"`;
    for (const k of ['block', 'dodge', 'leech', 'huddle', 'gang', 'far', 'through', 'rage', 'scales', 'regen', 'aura', 'thorns'] as const) {
      const v = p[k];
      if (v !== undefined) assert.ok(says(t, v), `${at} should say its ${k} of ${v}`);
    }
    // (prey is a multiplier: x1.3 reads "30% more")
    if (p.prey) assert.ok(says(t, Math.round((p.prey - 1) * 100) / 100), `${at} should say its prey of x${p.prey}`);
    if (p.finish) {
      assert.ok(says(t, Math.round((p.finish.mult - 1) * 100) / 100), `${at} should say its finishing blow of x${p.finish.mult}`);
      assert.ok(says(t, p.finish.under), `${at} should say the health its finishing blow starts under`);
    }
    if (p.crit) {
      assert.ok(says(t, p.crit.chance), `${at} should say its crit chance`);
      assert.ok(t.includes(`x${p.crit.mult}`), `${at} should say its crit of x${p.crit.mult}`);
    }
    if (p.pierce) assert.match(t, new RegExp(`\\b${p.pierce} (of the (foe|hero)'s )?defence`), `${at} should say the defence it ignores`);
    // (a slow that names its length names the right one)
    if (p.slow && /\d(\.\d)?s\b/.test(t)) assert.ok(t.includes(`${p.slow / 1000}s`), `${at} should say its slow of ${p.slow / 1000}s`);
    if (p.frenzy) {
      assert.ok(says(t, p.frenzy.per), `${at} should say its frenzy's share`);
      assert.ok(t.includes(`${p.frenzy.ms / 1000}s`), `${at} should say its frenzy's length`);
    }
    if (p.steady) assert.match(t, /cannot be (knocked back|shoved)|will not be shoved/, `${at} should say it cannot be knocked back`);
  }
});

test('a charger says the run and the blow the fight gives it', () => {
  assert.equal(CHARGE_RUN, 3, 'the words say "three steps in a row"');
  assert.equal(CHARGE_MULT, 1.5, 'the words say "half as hard again"');
  const chargers = FOE_KITS.filter((u) => KITS[u.id].passive.move === 'charge');
  assert.ok(chargers.length >= 6);
  for (const u of chargers) assert.match(KITS[u.id].passive.text, /[Tt]hree steps in a row end in a blow half as hard again/, u.id);
});

test('a foe\'s skill speaks of heroes and of its own side rightly', () => {
  // (the Shaman King's ward is on its own side, the Fox Witch's hex on the heroes, and she is a she)
  assert.doesNotMatch(KITS.shamanKing.skill.text, /foes/);
  assert.match(KITS.shamanKing.skill.text, /friends within 2 tiles .* half damage for 3s/);
  assert.match(KITS.yokaiWitch.skill.text, /three toughest heroes .* 5s and she drinks 60%/);
  // (a skill an army's foe borrows from a hero is told from the foe's side: its prey are heroes, and it is an "it"; the key stays the hero's)
  for (const [id, from] of [['packBlack', 'Ravage'], ['groveSatyr1', 'Pipes of Pan'], ['mazeMino1', 'Gore Charge'], ['mazeGorgon1', 'Petrifying Gaze'], ['yokaiFox', 'Mirror Image'], ['yokaiCrow', 'Dive'], ['yokaiMonk', 'Wind Gust'], ['ironGolem', 'Shield Wall']] as const) {
    const sk = KITS[id].skill;
    assert.equal(sk.name, from, id);
    assert.equal(sk.key ?? sk.name, from, id);
    assert.doesNotMatch(sk.text, /\bfoes?\b|\bhim\b|\bhe\b|\bher\b|\bshe\b|\ballies\b/, `${id}: ${sk.text}`);
  }
  // (a foe that never fires shows no skill line)
  for (const id of ['orcGrunt', 'skeleton', 'wolfBlack', 'imp', 'ogre']) assert.equal(KITS[id].skill.text, '', id);
});

test('the Eidolons\' trials: each summoning says how many it calls, stand and may come', () => {
  const word = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  for (const t of TRIALS) {
    const s = t.kit.skill;
    const text = s.text.toLowerCase();
    assert.ok(text.startsWith(word[s.n]), `${t.id}: "${s.text}" should begin with ${word[s.n]}`);
    assert.ok(text.includes(`${word[s.most]} at most`), `${t.id}: ${s.most} at most`);
    assert.ok(text.includes(`${word[s.limit]} in a fight`), `${t.id}: ${s.limit} in a fight`);
  }
});

test('an elite\'s lore does not call more helpers than its skill does', () => {
  // (Vexor's Summon Imps brings two, once he has none)
  assert.match(KITS.eliteVexor.skill.text, /two imps/);
  assert.match(FOE_LORE.eliteVexor, /pair/);
  assert.doesNotMatch(FOE_LORE.eliteVexor, /dozen/);
  for (const id of Object.keys(ELITE_FOES)) assert.ok(FOE_LORE[id], id);
});

// ---- the armies ----------------------------------------------------------------------------------------------------------------

test('an army\'s star conditions say the time the run is judged by', () => {
  for (const a of ARMIES) {
    assert.equal(a.waves.length, ARMY_WAVES);
    TIERS.forEach((t, tier) => {
      const rules = armyRules(a, tier);
      assert.equal(rules.length, t.stars, `${a.id} ${t.name}`);
      if (t.stars === 1) return void assert.match(rules[0].text, /^Flawless: no hero lost in any boss fight$/);
      const m = /^Clear in (\d+):(\d\d) of battle$/.exec(rules[2].text);
      assert.ok(m, rules[2].text);
      assert.equal((Number(m![1]) * 60 + Number(m![2])) * 1000, Math.round(timeTarget(a, tier) / 1000) * 1000, `${a.id} ${t.name}`);
      assert.equal(rules[0].text, `Clear ${a.name}`);
    });
  }
  // (the first army opens at once; each after it two stars on)
  assert.deepEqual(ARMIES.map((a) => armyNeed(a.id)), ARMIES.map((_, i) => 2 * i));
});

test('an army\'s blurb names the bosses its waves bring', () => {
  const said: Record<string, RegExp> = { orcWarlord: /warlord/, lichKing: /lich/, forestBoss3: /three forest lords/, minotaurChampion: /Minotaurs/, hornedOgre: /horned giant/, shamanKing: /shaman king/, demonLord: /demon lord/, devilLeader: /devil/, nineTails: /nine-tailed fox/, oniKing: /Oni King/, sapphireColossus: /sapphire colossus/, forgeTitan: /Forge Titan/ };
  for (const a of ARMIES) for (const w of a.waves) if (w.boss && said[w.foes[0]]) assert.match(a.blurb, said[w.foes[0]], `${a.id}: ${w.foes[0]}`);
});

// ---- the codex -----------------------------------------------------------------------------------------------------------------

test('the codex says where a foe is met in the game as it is', () => {
  for (const e of FOE_ENTRIES) for (const line of whereMet(e)) assert.doesNotMatch(line, /of a run|Last Stand|Calamity|Assault|Trial\b.*Weekly|tower/i, `${e.id}: ${line}`);
  // (a foe an army fields names that army, a boss with its wave)
  for (const e of shownEntries()) {
    const lines = whereMet(e);
    assert.ok(lines.length > 0, e.id);
    for (const a of ARMIES) {
      const fields = a.waves.some((w) => w.foes.some((f) => e.defs.includes(f)));
      assert.equal(lines.some((l) => l.startsWith(a.name)), fields, `${e.id} and ${a.name}`);
    }
  }
  assert.deepEqual(whereMet(FOE_ENTRIES.find((e) => e.id === 'orcWarlord')!), ['Orc Warband (boss wave)']);
});

test('the Skeleton Spearman\'s lore gives his spear its reach', () => {
  assert.equal(UNITS.spearman.range, 2);
  assert.match(FOE_LORE.spearman, /two tiles/);
});

// ---- the daily -----------------------------------------------------------------------------------------------------------------

test('the daily says its ten waves', () => {
  assert.equal(DAILY_WAVES, 10, 'the blurb says "Ten waves"');
  assert.match(dailyArmy(20261101).blurb, /^Ten waves ending in the /);
  assert.equal(dailyArmy(20261101).waves.length, DAILY_WAVES);
});

test('a daily theme\'s idea is what the day does', () => {
  const tierAt = (trait: string, heroes: number) => TRAITS[trait].tiers.filter((t) => t.need <= heroes + FEATURED_PLUS).pop();
  for (const t of DAILY_THEMES) {
    const at = `${t.id}: "${t.idea}"`;
    // (the old featured bonus was "doubled": the trait counts one hero more now)
    assert.doesNotMatch(t.idea, /twice as fast|doubled|stand longer/, at);
    const fx = themeFx(t);
    for (const m of t.idea.matchAll(/hits? (\d+)% harder/g)) {
      const k = 1 + Number(m[1]) / 100;
      assert.ok(fx?.foeAtk === k || fx?.heroAtk === k, `${at} against its twist`);
    }
    if (/half again as strong/.test(t.idea)) assert.equal(fx?.heal, 1.5, at);
    if (/half the hp/.test(t.idea)) assert.equal(t.swarm && SWARM_HP, 0.5, at);
    if (/Mana surges/.test(t.idea)) assert.equal(fx?.mana, 1.5, at);
    if (/everyone is quicker/.test(t.idea)) assert.ok((fx?.pace ?? 1) > 1, at);
    if (/lifts every jump/.test(t.idea)) assert.equal(fx?.jump, 1, at);
    if (/dark pall/.test(t.idea)) assert.ok((fx?.wound ?? 0) > 0, at);
    // (SECOND-HOUR: "Field three Beasts, and ...": how many to put on the field, plainly; that many and the day's one more wake the tier
    //  the idea names, and the day's own heroes hold that many)
    const field = /Field (two|three) (.+?),/.exec(t.idea);
    if (field) {
      const n = field[1] === 'three' ? 3 : 2;
      assert.equal(tierAt(t.trait, n)!.need, n + FEATURED_PLUS, `${at}: ${n} wake a tier of their own`);
      assert.equal(field[2], traitPlural(t.trait), at);
      assert.ok([...t.five, ...t.more].filter((k) => traitsOf(k).includes(t.trait)).length >= n, `${at}: the day has that many`);
    }
    assert.doesNotMatch(t.idea, /one more|of them and/, at);
    assert.match(themeGoalText(t), new RegExp(`^Beat the boss with ${t.need} .+ on the field$`), at);
  }
  // (each idea's own promise, against the tier it wakes)
  const idea = (id: string) => DAILY_THEMES.find((t) => t.id === id)!;
  assert.match(tierAt('beast', 3)!.text, /frenzy/);
  assert.match(idea('beasts').idea, /frenzy/);
  assert.match(tierAt('caster', 3)!.rule, /Every fifth skill/);
  assert.match(idea('casters').idea, /every fifth Caster skill casts twice/);
  assert.match(tierAt('wild', 3)!.rule, /every 20 seconds/);
  assert.match(idea('wild').idea, /every 20 s\b/);
  assert.match(tierAt('samurai', 3)!.name, /Death Poem/);
  assert.match(tierAt('machine', 3)!.rule, /sentry turrets/);
  assert.match(tierAt('warden', 3)!.name, /Warding Circle/);
  assert.match(tierAt('yokai', 3)!.text, /spirit dusk/);
  assert.match(tierAt('frontier', 3)!.name, /Wanted/);
  assert.match(tierAt('undead', 3)!.rule, /skeletons/);
  assert.match(tierAt('arcane', 3)!.text, /Ultimates start 30% fuller/);
  // (two of the trait and the day's one more: the second tier)
  assert.match(tierAt('marksman', 2)!.name, /Pinning Shot/);
  assert.match(tierAt('pirate', 2)!.text, /walks on water/);
  assert.match(tierAt('trickster', 2)!.name, /Decoy Log/);
  assert.match(tierAt('guardian', 2)!.text, /Aegis covers each hero once a wave/);
  assert.match(tierAt('assassin', 2)!.text, /finish foes below 10%/);
  assert.match(tierAt('holy', 2)!.text, /mends friends and burns foes/);
  assert.match(tierAt('royal', 2)!.text, /crown's kills mend the party/);
  assert.equal(themeGoalText(idea('high')), 'Beat the boss with 2 Marksmen on the field');
});

// ---- the Long Road and what the stars open ----------------------------------------------------------------------------------

test('the Long Road\'s words hold to its numbers', () => {
  const m = startedMeta(1);
  assert.match(roadSub(m), new RegExp(`Every ${STRETCH}th stage is a waystone`));
  assert.equal(STRETCH, 10, 'the opening card says "Every tenth stage"');
  assert.equal(waystoneStage(1), STRETCH);
  assert.equal(LIVES, 10, 'a waystone\'s card says "refilled to ten"');
  const pay = { n: 1, paid: false, reward: { stones: 0, crowns: 0, shards: 0, tomes: 0 } } as unknown as WaystonePay;
  assert.ok(waystoneLines(pay).includes('Your lives are refilled to ten.'));
  assert.ok(waystoneLines(pay).includes(`You can start from stage ${STRETCH + 1} any time.`));
  // (a lit waystone's line names no gold: with its snapshot the run starts as it stood there)
  assert.equal(markLine({ kind: 'waystone', n: 2 }, 3, 40), `Waystone 2 · lit · start from stage ${2 * STRETCH + 1}`);
  assert.doesNotMatch(markLine({ kind: 'waystone', n: 2 }, 3, 40), /gold/);
  assert.ok(ROAD_NEED > 0);
});

test('what the stars and the armies open is told as it is', () => {
  assert.equal(opensAt(MODE_NEED.castle), `Opens at ${MODE_NEED.castle} stars`);
  assert.ok(SPELLS_NEED >= MODE_NEED.castle);
  // (RUNE-FLOAT: Auto sets the runes as it places; nothing is "socketed" on a bench any more)
  assert.doesNotMatch(FEATURES.autoRunes.line, /socket|bench/);
  assert.match(FEATURES.autoRunes.line, /^Rune Auto unlocked · /);
  assert.match(FEATURES.autoMerge.line, /^Auto merge unlocked · /);
  assert.match(FEATURES.autoPlace.line, /^Auto place unlocked · /);
});

// ---- the Nemesis War (behind its switch, its words kept true for the day it comes back) ----------------------------------------

const pct = (text: string, re: RegExp): number => Number(re.exec(text)?.[1] ?? NaN) / 100;
const fighter = (def: string, side: 'hero' | 'foe', id: number, more: Partial<Unit> = {}): Unit => ({ id, def, side, u: id, v: 0, hp: 1000, maxHp: 1000, alive: true, busyUntil: 0, ...more }) as unknown as Unit;
const nem = (traits: string[], weak: string[] = []): UnitNem => ({ id: 1, name: 'Hask', rank: 'captain', traits, weak });
const fight = (units: Unit[]): Battle => ({ t: 5000, seed: 1, units, board: { w: 8, d: 11, tiles: [] } }) as unknown as Battle;

test('a nemesis trait\'s words are the share the fight takes', () => {
  const taken = (trait: string, by: Unit, src: 'blow' | 'skill' = 'blow') => {
    const to = fighter('orcBrute', 'foe', 9, { nem: nem([trait]) });
    return nemHurt(fight([by, to]), by, to, by, 1000, src, false, []) / 1000;
  };
  const dealt = (trait: string, to: Unit, mine: Partial<Unit> = {}, others: Unit[] = []) => {
    const by = fighter('orcBrute', 'foe', 9, { nem: nem([trait]), ...mine });
    return nemHurt(fight([by, to, ...others]), by, to, by, 1000, 'blow', false, []) / 1000;
  };
  assert.ok(UNITS.archer.shot && !UNITS.knight.shot);
  assert.equal(taken('arrowCatcher', fighter('archer', 'hero', 2)), 1 - pct(NEM_TRAITS.arrowCatcher.text, /(\d+)% less from shots/));
  assert.equal(taken('scarred', fighter('knight', 'hero', 2)), 1 - pct(NEM_TRAITS.scarred.text, /(\d+)% less from blows/));
  assert.equal(taken('arrowCatcher', fighter('knight', 'hero', 2)), 1);
  // (the king's spells strike as the fighter with id 0)
  assert.equal(taken('spellScorned', fighter('knight', 'hero', 0), 'skill'), 1 - pct(NEM_TRAITS.spellScorned.text, /(\d+)% less/));
  const knight = fighter('knight', 'hero', 2);
  assert.equal(dealt('bane:martial', knight), 1 + pct(NEM_TRAITS['bane:martial'].text, /\+(\d+)% damage/));
  assert.equal(dealt('bane:arcane', knight), 1);
  const low = pct(NEM_TRAITS.executioner.text, /under (\d+)% health/);
  assert.equal(dealt('executioner', fighter('knight', 'hero', 2, { hp: 1000 * low - 1 })), 1 + pct(NEM_TRAITS.executioner.text, /\+(\d+)% damage/));
  assert.equal(dealt('executioner', fighter('knight', 'hero', 2, { hp: 1000 * low })), 1);
  assert.equal(dealt('healerHunter', fighter('cleric', 'hero', 2)), 1 + pct(NEM_TRAITS.healerHunter.text, /\+(\d+)% damage/));
  // (a Lone Wolf with no friend within 3 tiles, and with one)
  const far = Number(/within (\d+) tiles/.exec(NEM_TRAITS.loneWolf.text)![1]);
  assert.equal(dealt('loneWolf', knight, { u: 0, v: 0 }, [fighter('orcGrunt', 'foe', 5, { u: far + 1, v: 0 })]), 1 + pct(NEM_TRAITS.loneWolf.text, /\+(\d+)% attack/));
  assert.equal(dealt('loneWolf', knight, { u: 0, v: 0 }, [fighter('orcGrunt', 'foe', 5, { u: far, v: 0 })]), 1);
  // (the rest of the hooks)
  const u = (trait: string) => fighter('orcBrute', 'foe', 9, { nem: nem([trait]) });
  assert.equal(nemMove(u('elusive')), 1 + pct(NEM_TRAITS.elusive.text, /\+(\d+)% move speed/));
  assert.equal(nemHold(u('ironSkull'), 'stun', 2000), 1000, 'Stuns on it last half as long');
  assert.equal(Math.round((0.3 - nemStrike(u('hornDeaf'), 0.3)) * 100), Number(/(\d+) points less/.exec(NEM_TRAITS.hornDeaf.text)![1]));
  const s = u('survivor');
  s.hp = 0;
  assert.ok(nemSpare(s, []));
  assert.equal(s.hp / s.maxHp, pct(NEM_TRAITS.survivor.text, /again at (\d+)%/));
  assert.match(NEM_TRAITS.ambusher.text, /hasted for 4 s/);
});

test('a nemesis weakness\'s words are the share the fight takes', () => {
  const name = (k: string) => k;
  const dread = weakWords('dread:knight', name).text;
  const to = fighter('orcBrute', 'foe', 9, { nem: nem([], ['dread:knight']) });
  const by = fighter('knight', 'hero', 2);
  assert.equal(nemHurt(fight([by, to]), by, to, by, 1000, 'blow', false, []) / 1000, 1 + pct(dread, /(\d+)% more/));
  assert.match(dread, /staggers it for 1 s/);
  assert.equal(pct(weakWords('craven', name).text, /runs at (\d+)% health/), CRAVEN_AT);
  assert.equal(pct(weakWords('vain', name).text, /takes (\d+)% more in a duel/), VAIN_DUEL);
  const slow = fighter('orcBrute', 'foe', 9, { nem: nem([], ['glutton']) });
  assert.equal(Math.round((1 - nemMove(slow)) * 100) / 100, pct(weakWords('glutton', name).text, /walks (\d+)% slower/));
  assert.match(weakWords('hatesHeights', name).text, /Deals 15% less while lower than its target/);
  assert.match(weakWords('fears:fire', name).text, /Takes 25% more while it suffers fire/);
});

test('a temperament\'s words are its numbers', () => {
  assert.equal(pct(TEMPER.brute.text, /\+(\d+)% to its blows/), TEMPER_FIGHT.brute);
  assert.equal(pct(TEMPER.zealot.text, /\+(\d+)% to its blows under half health/), TEMPER_FIGHT.zealot);
  assert.equal(TEMPER_FIGHT.zealotBelow, 0.5);
  assert.equal(Number(/never falls below (\d+)/.exec(TEMPER.zealot.text)![1]), TEMPER_COUNCIL.zealotFloor);
  assert.equal(pct(TEMPER.oathbound.text, /(\d+)% more to the hero/), TEMPER_FIGHT.oathbound);
  assert.equal(pct(TEMPER.veteran.text, /(\d+)% less from every hero/), TEMPER_FIGHT.veteran);
  assert.equal(pct(TEMPER.coward.text, /runs at (\d+)% health/), TEMPER_FLEE.coward!.at);
  assert.equal(TEMPER_FLEE.coward!.chance, 1);
  assert.equal(TEMPER_COUNCIL.cowardStreak, 2, 'the Coward "deserts after two losses in a row"');
  assert.equal(pct(TEMPER.trickster.text, /slips away at (\d+)% health half the time/), TEMPER_FLEE.trickster!.at);
  assert.equal(TEMPER_FLEE.trickster!.chance, 0.5);
  assert.equal(pct(TEMPER.glory.text, /takes (\d+)% more in a duel/), VAIN_DUEL);
  assert.deepEqual([TEMPER_FLEE.brute!.chance, TEMPER_FLEE.zealot!.chance], [0, 0], 'a Brute and a Zealot never run');
});

test('the War\'s other numbers the page hard-codes stand where the page says', () => {
  // (`nemesisView.ts`: "a lieutenant 1, a captain 2, the warchief 5", "+20% damage", "+15% attack on it, skills 10% quicker", "Left alone, a plot
  // succeeds half the time", "leaves with thanks half the time")
  assert.deepEqual(TROPHIES, { lieutenant: 1, captain: 2, warchief: 5 });
  assert.equal(VENGEFUL, 0.2);
  assert.deepEqual([AVENGER_ATK, AVENGER_CHARGE], [0.15, 0.1]);
  assert.equal(PLOT.success, 0.5);
  assert.equal(SPARE.faithful, 0.5);
  assert.equal(STUDY.less * 100, 15);
  // (`hunt.ts`: "a shield of a tenth of its health", a bounty of two and one more for every two Might; a quarry "runs at 25% health half the time")
  assert.equal(HUNT_GUARD, 0.1);
  assert.equal(bountyOf(6), HUNT.bounty + 3);
  assert.deepEqual(HUNTED_FLEE, { at: 0.25, chance: 0.5 });
});

test('a duel\'s card says its stakes', () => {
  const o = { id: 1, wave: 5, kind: 'knight', why: 'grudge' } as unknown as DuelOffer;
  const s = { id: 1, name: 'Hask', rank: 'captain', weak: [], traits: [] } as unknown as NemSnap;
  const w = duelWords(o, s);
  assert.ok(w.win.includes(`every hero heals ${DUEL_HEAL * 100}%`), w.win);
  assert.ok(w.win.includes(`+${DUELLIST_MARK * 100}% against`), w.win);
  assert.match(w.lose, /stands again at half/);
  assert.equal(REVIVE_SHARE, 0.5);
  assert.ok(w.time.includes(clockWords(duelMs())), w.time);
  assert.ok(w.time.includes(`under ${DUEL_SHAMED * 100}% health`), w.time);
  assert.ok(w.refuse.includes(`+${MOCKING_ATK * 100}% attack`), w.refuse);
});

// FIX-RULES (docs/notes/fix-rules.md): the Bestiary counts only the foes some battle a player can reach fields, so its 100% can be had.
test('FIX-RULES: the Bestiary counts only foes that can be met, and no save goes back', async () => {
  const { canBeMet, countedEntries, fieldedDefs, gotOf, milestonesOf, totalOf } = await import('../src/sim/codex');
  const { newMeta } = await import('../src/sim/meta');
  const { ARMIES } = await import('../src/sim/armies');
  // the Skeleton Archer keeps its entry, is fielded by nothing and is not counted
  const archer = shownEntries().find((e) => e.id === 'boneArcher');
  assert.ok(archer, 'its entry stays');
  assert.equal(canBeMet(archer), false);
  assert.ok(!countedEntries().includes(archer));
  assert.match(whereMet(archer)[0], /does not count it/);
  // every army's foes, and a quest battle's own (the Satyrs), are counted
  for (const a of ARMIES) for (const w of a.waves) for (const f of w.foes) assert.ok(fieldedDefs().has(f), f);
  const satyr = shownEntries().find((e) => e.id === 'satyr1')!;
  assert.equal(canBeMet(satyr), true);
  assert.deepEqual(whereMet(satyr), ['A quest battle']);
  assert.equal(totalOf('bestiary'), shownEntries().length - 1);
  // 100% is reached by meeting every foe that can be met
  const m = newMeta(1);
  m.codex = { met: countedEntries().map((e) => e.defs[0]), kills: {} };
  assert.equal(gotOf(m, 'bestiary'), totalOf('bestiary'));
  assert.ok(gotOf(m, 'bestiary') >= milestonesOf('bestiary').at(-1)!.need);
  // an old save that met the archer still counts it, never over the total
  const old = newMeta(2);
  old.codex = { met: ['boneArcher', 'skeleton'], kills: {} };
  assert.equal(gotOf(old, 'bestiary'), 2);
  m.codex.met.push('boneArcher');
  assert.equal(gotOf(m, 'bestiary'), totalOf('bestiary'));
});
