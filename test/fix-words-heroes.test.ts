// FIX-WORDS (the heroes): every hero's words held to the numbers the fight runs. A skill's strength (`tune`) and an ultimate's (`tuned.power`)
// scale what is not a blow (a heal, a shield, how long a hold or a form lasts), so a description that says "6s" or "a quarter" must say the
// scaled figure; a passive's words must say its own numbers (the twenty joined heroes' are scaled by `COMING_PASSIVE`); and nothing a hero's
// sheet says may point at something gone. When a balance pass moves a knob these tests fail until the words are moved with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readyBattle } from './helpers';
import { CHARGE_MAX, KITS, ULT_LEVEL, keyOf, type Passive } from '../src/sim/abilities';
import { CHARGE_TO_POOL, HERO_KITS, RES, SKILL2_LEVEL, SKILL3_LEVEL, SLOT_LEVELS } from '../src/sim/heroKits';
import { ALL_HEROES, UNITS } from '../src/sim/units';
import { TIMER } from '../src/sim/carry';
import { KIT, kx } from '../src/sim/kits/effects';
import { CALL, CIRCLE, FONT } from '../src/sim/kits/mages';
import { DAGGERS, POLY } from '../src/sim/kits/monsters';
import { ARCANE, BOND, COUNTER, CURSE_WEAK, DRONE, HOLD_FAST, PACK_MEND, SCALES, STEP_WIND, STONE, WORD } from '../src/sim/kits/third';
import { HUNGER, HYMN, LOST, NINEFOLD, UNMAKING } from '../src/sim/kits/lost';
import { REVIVE } from '../src/sim/kits/revive';
import { TUNE1 } from '../src/sim/kits/table';
import { LEVEL_STEPS, LV5_DUR, LV5_POW, levelSteps } from '../src/sim/skillLevels';
import { PASSIVES } from '../src/sim/awaken';
import { TREES } from '../src/sim/talents';
import { HERO_NAMES } from '../src/sim/heroNames';
import { HERO_STORY } from '../src/sim/codexLore';
import { DUO_COMBOS } from '../src/sim/duoCombos';
import { SHOWCASES } from '../src/ultShowRules';
import { ABILITIES } from '../src/sim/equipBases';
import { LOW_SHARE } from '../src/sim/equipFx';
import { secretHint } from '../src/sim/secretHeroes';
import { fight } from '../src/sim/battle';
import { effectsOf } from '../src/heroLiveRules';
import { sheetOf } from '../src/fightHudRules';

/** A time as the descriptions write it: tenths of a second, no ".0" ("3.6s", "9s"). */
const secs = (ms: number): string => `${Math.round(ms / 100) / 10}s`;
/** Whether `text` says that time, and not as the tail of a longer number ("4.2s" inside "14.2s"). */
const saysSecs = (text: string, ms: number): boolean => new RegExp(`(^|[^\\d.])${secs(ms).replace('.', '\\.')}`).test(text);
/** A share as a whole percentage ("27%"). */
const pc = (share: number): string => `${Math.round(share * 100)}%`;
const saysPc = (text: string, share: number): boolean => new RegExp(`(^|[^\\d.])${pc(share)}`).test(text);
/** The fractions the descriptions write in words. */
const WORDS: readonly [string, number][] = [['half', 0.5], ['third', 1 / 3], ['quarter', 0.25], ['fifth', 0.2], ['sixth', 1 / 6], ['eighth', 0.125], ['tenth', 0.1]];
/** Whether `text` says a share, as a percentage (whole, or to one place: "1.5%") or as a fraction in words within two points of it. */
function saysShare(text: string, share: number): boolean {
  if (saysPc(text, share)) return true;
  if (new RegExp(`(^|[^\\d.])${(Math.round(share * 1000) / 10).toString().replace('.', '\\.')}%`).test(text)) return true;
  return WORDS.some(([w, v]) => Math.abs(v - share) <= 0.02 && new RegExp(`\\b${w}\\b`, 'i').test(text));
}

const ult = (kind: string) => KITS[kind].ultimate!;
const slot = (kind: string, n: 1 | 2 | 3) => HERO_KITS()[kind].slots[n - 1];

/** Every line of words a hero's sheet shows for its kit: its roles, each skill (and a healer's revive face), its ultimate, its passive and
 *  its awakened passive. */
function wordsOf(kind: string): string[] {
  const hk = HERO_KITS()[kind];
  const kit = KITS[kind];
  return [
    UNITS[kind].role,
    hk.role,
    ...hk.slots.flatMap((s) => [s.skill.name, s.skill.text, ...(s.revive ? [s.revive.skill.name, s.revive.skill.text] : [])]),
    ...(kit.ultimate ? [kit.ultimate.name, kit.ultimate.text] : []),
    kit.passive.name,
    kit.passive.text,
    ...(PASSIVES[kind] ? [PASSIVES[kind].name, PASSIVES[kind].text] : []),
  ];
}

test('every hero has a kit, three skills, an ultimate at level 30 and a passive, each with a name and words', () => {
  assert.equal(ULT_LEVEL, 30);
  assert.deepEqual([...SLOT_LEVELS], [1, SKILL2_LEVEL, SKILL3_LEVEL]);
  for (const kind of ALL_HEROES) {
    const hk = HERO_KITS()[kind];
    assert.ok(hk, `${kind} has a kit`);
    assert.equal(hk.slots.length, 3, `${kind} has three skills`);
    assert.equal(ult(kind)?.unlock, ULT_LEVEL, `${kind}'s ultimate opens at level ${ULT_LEVEL}`);
    for (const w of wordsOf(kind)) assert.ok(w && w.trim() === w && !/ {2}/.test(w), `${kind}: "${w}" is clean`);
  }
});

// ---- the ultimates: a time is stretched by the square root of the ultimate's strength, a share of health by the strength itself ----

/** Each ultimate's written times (ms, before its strength) and shares of health (before its strength) that its words state. */
const ULT_WORDS: Readonly<Record<string, { ms?: number[]; share?: number[] }>> = {
  knight: { ms: [6000], share: [0.25] },
  peasant: { ms: [6000], share: [1 / 6] },
  paladin: { ms: [5000] },
  juggernaut: { ms: [2000, 6000] },
  ninjaMonk: { ms: [1200] },
  barbarian: { ms: [5000] },
  werewolf: { ms: [TIMER.moon], share: [0.25] },
  lancer: { ms: [4000] },
  dragoon: { ms: [5000, 4000] },
  arcBlade: { ms: [1400] },
  buccaneer: { ms: [1500] },
  illusionist: { ms: [4500] },
  warlock: { ms: [CIRCLE.MS], share: [CIRCLE.DMG] },
  lightningMage: { ms: [CALL.MS] },
  ranger: { ms: [2200, 6000] },
  rifleBot: { ms: [7000] },
  timeWitch: { ms: [2600, 5000] },
  cleric: { ms: [10000] },
  wanderer: { ms: [3000, 4000] },
  priestess: { ms: [5000] },
  wolfBard: { ms: [6000] },
  satyr: { ms: [6000] },
  druid: { ms: [8000] },
  demonSwordsman: { ms: [TIMER.demon], share: [0.2] },
  kitsune: { ms: [POLY.MS] },
  karasu: { ms: [DAGGERS.MS] },
  mummy: { ms: [6000, 2000] },
  shambler: { ms: [7000] },
  hemomancer: { share: [0.1] },
  nightstalker: { ms: [2000] },
  bloodGargoyle: { ms: [2000] },
  banneret: { ms: [8000], share: [0.2] },
  geomancer: { share: [0.25] },
  bellWarden: { ms: [8000] },
  astralSphinx: { ms: [2500] },
  plagueDoctor: { ms: [8000] },
  inquisitor: { ms: [8000] },
  seraph: { ms: [7000] },
  corsairSurgeon: { share: [0.25] },
};

test('an ultimate\'s words say its times and shares at its tuned strength', () => {
  for (const [kind, w] of Object.entries(ULT_WORDS)) {
    const u = ult(kind);
    const power = u.tuned!.power;
    for (const ms of w.ms ?? []) assert.ok(saysSecs(u.text, Math.round(ms * Math.sqrt(power))), `${kind}'s ${u.name} lasts ${secs(Math.round(ms * Math.sqrt(power)))} (${ms} ms at strength ${power}): "${u.text}"`);
    for (const s of w.share ?? []) assert.ok(saysPc(u.text, s * power), `${kind}'s ${u.name} gives ${pc(s * power)} (${s} at strength ${power}): "${u.text}"`);
  }
});

test('the ultimates whose numbers do not move with their strength say them as written', () => {
  assert.match(ult('samuraiCommander').text, /attack up a quarter for 9s and a quarter of their health back/);
  assert.match(ult('tyrant').text, /slowed for 5s.*attack up a quarter for 7s/);
  assert.match(ult('gorgon').text, /within 6 tiles.*stone for 2\.5s/);
  assert.match(ult('yamabushi').text, /within 4 tiles.*stunned for 1\.5s/);
  assert.match(ult('sage').text, /fills by half.*for 4s/);
  assert.ok(saysSecs(ult('beastmaster').text, TIMER.ultBeast) && saysSecs(ult('druid').text, TIMER.ultBeast), 'the ultimates\' callings last 30s');
  assert.ok(saysSecs(ult('reaper').text, TIMER.harvest), 'a harvested wraith lasts 12s');
  assert.match(ult('reaper').text, /under 35% of their health/);
  assert.match(ult('ranger').text, /30% more from every blow/);
  assert.match(ult('priestess').text, /Up to three fallen heroes rise with 40% of their health/);
  assert.match(ult('barbarian').text, /drinks 30% of what it deals/);
});

// ---- the skills ----

test('a guard\'s or a heal\'s words say its share and time at the skill\'s strength', () => {
  const t3 = (kind: string) => slot(kind, 3).tune;
  assert.ok(saysShare(slot('knight', 3).skill.text, HOLD_FAST.HEAL * t3('knight')), 'Hold Fast');
  assert.ok(saysSecs(slot('paladin', 3).skill.text, Math.round((BOND.MS * t3('paladin')) / 1000) * 1000), 'Warding Bond, to the second');
  assert.ok(saysShare(slot('paladin', 3).skill.text, KIT.BOND_GUARD) && saysShare(slot('paladin', 3).skill.text, KIT.BOND_SHARE), 'Warding Bond\'s shares');
  assert.ok(saysSecs(slot('juggernaut', 3).skill.text, Math.round((STONE.MS * t3('juggernaut')) / 1000) * 1000), 'Wall of Stone, to the second');
  assert.ok(saysSecs(slot('ninjaMonk', 3).skill.text, STEP_WIND.HIDE_MS * t3('ninjaMonk')), 'Step of the Wind');
  assert.ok(saysSecs(slot('dragoon', 3).skill.text, SCALES.MS * t3('dragoon')) && saysShare(slot('dragoon', 3).skill.text, KIT.SCALE_GUARD), 'Scale Ward');
  assert.ok(saysSecs(slot('wolfBard', 3).skill.text, COUNTER.MS * t3('wolfBard')), 'Countercharm');
  assert.ok(saysShare(slot('rifleBot', 3).skill.text, DRONE.SHARE * t3('rifleBot')) && saysSecs(slot('rifleBot', 3).skill.text, DRONE.MS), 'Barrier Drone');
  assert.ok(saysPc(slot('warlock', 3).skill.text, CURSE_WEAK.MORE * t3('warlock')) && saysSecs(slot('warlock', 3).skill.text, CURSE_WEAK.MS), 'Curse of Weakness');
  const ward = ARCANE.SHARE * t3('sage');
  assert.ok(ward > 1 / 3 && ward < 0.4 && /over a third/.test(slot('sage', 3).skill.text), 'Arcane Ward');
  const word = WORD.SHARE * t3('cleric');
  assert.ok(word > 0.42 && word < 0.5 && /nearly half/.test(slot('cleric', 3).skill.text), 'Healing Word');
  const pack = slot('beastmaster', 3);
  assert.ok(PACK_MEND.HEAL * pack.tune > 0.9 && /nearly in full/.test(pack.skill.text), 'Mend the Pack\'s heal');
  assert.ok(PACK_MEND.SHIELD * pack.tune > 0.5 && /over half/.test(pack.skill.text), 'Mend the Pack\'s shield');
  assert.ok(PACK_MEND.SELF * pack.tune > 0.25 && PACK_MEND.SELF * pack.tune < 0.31 && /over a quarter/.test(pack.skill.text), 'Mend the Pack, alone');
  // (the Wanderer's draught: a quarter of its health, times the skill's strength)
  const draught = 0.25 * TUNE1.wanderer;
  assert.ok(draught > 0.29 && draught < 1 / 3 && /nearly a third of its health/.test(slot('wanderer', 1).skill.text), 'Healing Draught');
  // (the Great Sage's font: its flow, times the skill's strength)
  const font = slot('sage', 2);
  assert.match(font.skill.text, new RegExp(`${Math.round(FONT.MANA * font.tune)} mana or ${Math.round(FONT.STAMINA * font.tune)} stamina a second`));
  assert.ok(saysSecs(font.skill.text, FONT.MS));
});

test('the kits\' own numbers are the ones their words say', () => {
  assert.ok(saysPc(slot('barbarian', 2).skill.text, KIT.FURY_QUICK - 1) && saysShare(slot('barbarian', 2).skill.text, KIT.FURY_LEECH + 0.005), 'Rage');
  assert.ok(saysPc(slot('demonSwordsman', 2).skill.text, KIT.BLOOD_MULT - 1) && saysPc(slot('demonSwordsman', 2).skill.text, KIT.BLOOD_DRINK), 'Blood Pact');
  assert.ok(saysShare(slot('mercenary', 2).skill.text, KIT.BOUNTY_MULT - 1), 'Hunter\'s Mark');
  assert.ok(saysPc(slot('tyrant', 2).skill.text, KIT.CONDEMN_MULT - 1), 'Bane');
  assert.ok(saysShare(slot('samuraiCommander', 2).skill.text, KIT.STANDARD_GUARD) && saysSecs(slot('samuraiCommander', 2).skill.text, TIMER.standard), 'Plant the Standard');
  assert.ok(saysPc(slot('arcBlade', 2).skill.text, KIT.STORE_SHARE), 'Thunderwave');
  assert.ok(saysPc(slot('priestess', 2).skill.text, KIT.ANGEL_HEAL), 'Death Ward');
  assert.ok(saysPc(slot('lancer', 2).skill.text, KIT.MOMENTUM_STEP * KIT.MOMENTUM_MAX), 'Disengage');
  assert.ok(saysShare(slot('archer', 2).skill.text, KIT.PINNED_MULT - 1), 'Aimed Shot');
  assert.ok(saysShare(slot('werewolf', 2).skill.text, KIT.BRUTE_GUARD) && saysSecs(slot('werewolf', 2).skill.text, TIMER.wolfForm), 'Shapechange');
  assert.ok(saysSecs(slot('kitsune', 2).skill.text, TIMER.alterSelf), 'Alter Self');
  assert.ok(saysSecs(slot('druid', 2).skill.text, TIMER.wildShape), 'Wild Shape');
  assert.ok(saysSecs(slot('druid', 1).skill.text, TIMER.beast) && saysSecs(slot('beastmaster', 1).skill.text, TIMER.beast), 'the summons');
  assert.ok(saysSecs(slot('reaper', 2).skill.text, TIMER.wraith), 'Animate Dead');
  // (the Illusionist's swap quotes her passive)
  assert.ok(saysPc(slot('illusionist', 2).skill.text, KITS.illusionist.passive.dodge!), 'Transposition quotes Sleight of Hand');
  assert.match(slot('demonSwordsman', 1).skill.text, /drinks a quarter of what it deals/);
  assert.match(slot('paladin', 1).skill.text, /allies within 2 of him are healed/);
  assert.match(slot('mummy', 3).skill.text, /healing turns to harm/);
});

test('a healer\'s revive says the share, the wait and the once a wave', () => {
  for (const kind of ALL_HEROES) {
    const face = HERO_KITS()[kind].s2.revive;
    if (!face) continue;
    assert.ok(saysPc(face.skill.text, REVIVE.SHARE) && saysSecs(face.skill.text, REVIVE.GAP_MS) && /once a wave/.test(face.skill.text), `${kind}: "${face.skill.text}"`);
  }
});

test('the lost techniques say their own numbers', () => {
  const t = (id: string) => LOST[id].skill.text;
  assert.ok(saysSecs(t('oldHunger'), HUNGER.PIN) && saysPc(t('oldHunger'), HUNGER.HEAL) && new RegExp(`within ${HUNGER.REACH}`).test(t('oldHunger')), t('oldHunger'));
  assert.ok(saysSecs(t('longDawn'), HYMN.MS) && new RegExp(`within ${HYMN.REACH}`).test(t('longDawn')), t('longDawn'));
  assert.ok(saysSecs(t('wordsOfUnmaking'), UNMAKING.MS) && saysPc(t('wordsOfUnmaking'), UNMAKING.MORE) && new RegExp(`${UNMAKING.LEN} tiles long`).test(t('wordsOfUnmaking')), t('wordsOfUnmaking'));
  assert.ok(/up to four in turn/.test(t('ninefoldCut')) && NINEFOLD.CUTS === 4 && new RegExp(`within ${NINEFOLD.REACH}`).test(t('ninefoldCut')) && saysSecs(t('ninefoldCut'), NINEFOLD.BLEED_MS), t('ninefoldCut'));
});

test('a skill\'s levels are written as the steps make them', () => {
  const lines = levelSteps('Whirlwind');
  LEVEL_STEPS.forEach((s, i) => {
    if (i === 0) return;
    assert.ok(saysPc(lines[i], s.pow - 1), `Level ${i + 1}'s strength: ${lines[i]}`);
    if (s.cost < 1) assert.ok(lines[i].includes(`costs ${pc(1 - s.cost)} less`), lines[i]);
    if (s.cd < 1) assert.ok(lines[i].includes(`${pc(1 - s.cd)} shorter cooldown`), lines[i]);
    if (s.dur) assert.ok(lines[i].includes(`lasts ${pc(s.dur)} longer`), lines[i]);
  });
  // (the Level 5 step, by the skill's own kind of step: `kits/lv5.ts`)
  // (FIX-RULES: a skill whose step is to last longer says the one sum, the level's 25% and the step's 15%, not the two apart)
  assert.ok(levelSteps('Abduct')[4].endsWith(`lasts ${pc(LEVEL_STEPS[4].dur + LV5_DUR)} longer`), levelSteps('Abduct')[4]);
  assert.doesNotMatch(levelSteps('Abduct')[4], /longer.*longer/);
  assert.ok(levelSteps('Blood Price')[4].endsWith(`${pc(LV5_POW)} stronger again`), levelSteps('Blood Price')[4]);
});

// ---- the passives ----

/** What of a passive's numbers its words do not say, as a list of complaints. */
function unsaid(p: Passive): string[] {
  const out: string[] = [];
  const share = (key: string, v: number | undefined) => {
    if (v !== undefined && !saysShare(p.text, v)) out.push(`${key} ${v}`);
  };
  for (const key of ['dodge', 'block', 'leech', 'regen', 'huddle', 'scales', 'blockHeal', 'aura', 'rage', 'thorns', 'far', 'through', 'halo', 'undying', 'arc', 'gang'] as const) share(key, p[key]);
  if (p.prey) share('prey', p.prey - 1);
  if (p.finish) {
    share('finish.mult', p.finish.mult - 1);
    share('finish.under', p.finish.under);
  }
  if (p.crit) {
    share('crit.chance', p.crit.chance);
    if (!p.text.includes(`x${p.crit.mult}`)) out.push(`crit.mult ${p.crit.mult}`);
  }
  if (p.frenzy) {
    share('frenzy.per', p.frenzy.per);
    if (!saysSecs(p.text, p.frenzy.ms)) out.push(`frenzy.ms ${p.frenzy.ms}`);
  }
  if (p.pierce && !new RegExp(`\\b${p.pierce}\\b`).test(p.text)) out.push(`pierce ${p.pierce}`);
  if (p.slow && !saysSecs(p.text, p.slow)) out.push(`slow ${p.slow}`);
  if (p.mend && !saysSecs(p.text, p.mend.every)) out.push(`mend.every ${p.mend.every}`);
  if (p.tune && !saysSecs(p.text, p.tune.every)) out.push(`tune.every ${p.tune.every}`);
  return out;
}

test('every hero\'s passive says the numbers it fights with (the joined heroes\' scaled ones too)', () => {
  for (const kind of ALL_HEROES) {
    const p = KITS[kind].passive;
    assert.deepEqual(unsaid(p), [], `${kind}'s ${p.name}: "${p.text}" against ${JSON.stringify({ ...p, name: undefined, text: undefined })}`);
  }
});

test('the Wolf Bard\'s tune is told as what a pool gains: half a point of pool for each point of charge', () => {
  const p = KITS.wolfBard.passive;
  // (`gain` gives a hero with a pool `CHARGE_TO_POOL` of the pool's written size for each point of charge: 100 mana, 60 stamina)
  const mana = (p.tune!.charge * CHARGE_TO_POOL * RES.MANA_MAX) / CHARGE_MAX;
  const stamina = (p.tune!.charge * CHARGE_TO_POOL * RES.STAM_MAX) / CHARGE_MAX;
  assert.match(p.text, new RegExp(`gains ${Math.round(mana)} mana or ${Math.round(stamina)} stamina`));
  assert.ok(saysSecs(p.text, p.tune!.every) && /within 4 tiles/.test(p.text));
});

test('an awakened passive says what its ability does', () => {
  for (const kind of ALL_HEROES) {
    const p = PASSIVES[kind];
    assert.ok(p, `${kind} has an awakened passive`);
    const a = ABILITIES[p.ability];
    assert.ok(a, `${kind}'s ${p.name} runs an ability the game has`);
    if (a.trig === 'low') assert.ok(/once, when hurt/i.test(p.text) || saysPc(p.text, LOW_SHARE), `${kind}: "${p.text}" fires below ${pc(LOW_SHARE)}`);
    if (a.trig === 'nth' || (a.trig === 'struck' && a.n)) {
      const nth = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][a.n!];
      assert.ok(/now and then|\bcan\b/i.test(p.text) || new RegExp(`every ${nth}`, 'i').test(p.text), `${kind}: "${p.text}" fires every ${nth}`);
    }
    // (a guard halves what is taken: it does not turn a blow aside)
    if (a.kind === 'guard') assert.ok(!/turned aside/.test(p.text), `${kind}: "${p.text}"`);
  }
});

test('a hero\'s role promises only what its kit does: who raises the fallen has a revive, and the codex\'s line agrees with the card\'s', () => {
  for (const kind of ALL_HEROES) {
    const raises = HERO_KITS()[kind].slots.some((s) => !!s.revive) || /fallen heroes rise/.test(ult(kind).text);
    for (const role of [UNITS[kind].role, HERO_KITS()[kind].role]) if (/raises? the fallen|for the fallen/.test(role)) assert.ok(raises, `${kind}: "${role}"`);
  }
  // (the joined heroes' two role lines, the codex's and the card's, are one line)
  for (const kind of ['banneret', 'geomancer', 'astralSphinx', 'mirageDancer', 'astrologer', 'inquisitor', 'seraph', 'harpooner', 'seaReaver', 'kraken', 'warlock'])
    assert.equal(UNITS[kind].role, HERO_KITS()[kind].role, kind);
});

// ---- the words that must not come back ----

test('no hero\'s words point at what is gone', () => {
  const gone = /tavern|weekly trial|calamity|last stand|assault|drill yard|smithy|rarity|two hearts|auto spell|legends of the fall|landscape|sideways/i;
  for (const kind of ALL_HEROES) {
    const words = wordsOf(kind).join(' | ');
    assert.ok(!gone.test(words), `${kind}: ${words.match(gone)?.[0]}`);
  }
  assert.ok(!/tavern/i.test(secretHint('werewolf')), 'a secret hero\'s hint names no page that is gone');
});

// ---- he, she or it: every line said of a hero uses that hero's own pronoun ----

/** The heroes who are "she" (by the given name in `heroNames.ts` and the heritage notes) and the ones that are "it" (two machines and a star
 *  dragon); every other hero is "he". */
const SHE: readonly string[] = ['kunoichi', 'archer', 'lightningMage', 'kitsune', 'gorgon', 'cleric', 'druid', 'ranger', 'wanderer', 'illusionist', 'gunslinger', 'beastmaster', 'timeWitch', 'priestess', 'dragoon',
  'hemomancer', 'dhampir', 'geomancer', 'falconer', 'banneret', 'astralSphinx', 'mirageDancer', 'astrologer', 'inquisitor', 'seraph', 'ilyra', 'nyxara'];
const IT: readonly string[] = ['rifleBot', 'siegeBot', 'astrax'];
const pronounOf = (kind: string): 'he' | 'she' | 'it' => (SHE.includes(kind) ? 'she' : IT.includes(kind) ? 'it' : 'he');
const HE_WORDS = /\b(he|his|him|himself)\b/i;
const SHE_WORDS = /\b(she|her|hers|herself)\b/i;

/** Every line said of a hero by its kind: its kit's words, its talents (the deep ones too), its story in the codex and its ultimate's show. */
function saidOf(kind: string): string[] {
  return [...wordsOf(kind), ...(TREES[kind]?.nodes ?? []).flatMap((n) => [n.name, n.text]), HERO_STORY[kind] ?? '', SHOWCASES[kind]?.line ?? ''].filter(Boolean);
}

test('every line said of a hero uses its own pronoun: he, she, or it for the machines and the star dragon', () => {
  assert.deepEqual([...SHE, ...IT].filter((k) => !ALL_HEROES.includes(k)), [], 'the table names only heroes');
  for (const kind of ALL_HEROES) {
    const p = pronounOf(kind);
    for (const line of saidOf(kind)) {
      if (p !== 'he') assert.ok(!HE_WORDS.test(line), `${kind} is ${p}: "${line}"`);
      if (p !== 'she') assert.ok(!SHE_WORDS.test(line), `${kind} is ${p}: "${line}"`);
    }
  }
  // (a person is not "it": an awakened passive speaks of its own hero)
  for (const kind of ALL_HEROES) {
    if (pronounOf(kind) === 'it') continue;
    assert.ok(!/\b(it takes|hastens? it|mends it|its skill|itself|it would fall|beside it|onto it|near it|it deals)\b/i.test(PASSIVES[kind].text), `${kind}: "${PASSIVES[kind].text}"`);
  }
  // (the deep talents' shared lines name no "it" for the hero)
  for (const kind of ALL_HEROES) for (const n of TREES[kind]?.nodes ?? []) assert.ok(!/the hero[^.;]*\b(its|it)\b(?! \()/i.test(n.text) || /rest of it/.test(n.text), `${kind} ${n.name}: "${n.text}"`);
  // (a duo names both its heroes: each pronoun in it must fit one of the two)
  for (const d of DUO_COMBOS) {
    const ps = d.heroes.map(pronounOf);
    for (const line of [d.title, d.banner, d.text]) {
      if (!ps.includes('he')) assert.ok(!HE_WORDS.test(line), `${d.id}: "${line}"`);
      if (!ps.includes('she')) assert.ok(!SHE_WORDS.test(line), `${d.id}: "${line}"`);
    }
  }
});

test('Rhian and Zenon: their old names are nowhere a player can read', () => {
  assert.equal(HERO_NAMES.wanderer.name, 'Rhian');
  assert.equal(HERO_NAMES.warlock.name, 'Zenon');
  // (whole words with a capital, so the saved quests' ids, `zofiaAudit` and its kin, may stay)
  const old = /\b(Rhys|Zofia)\b/;
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  const files = [...walk('src').filter((f) => /\.(ts|html|json)$/.test(f)), 'docs/lines/new-lines.json'];
  assert.ok(files.length > 300, 'the source was read');
  assert.deepEqual(files.filter((f) => old.test(readFileSync(f, 'utf8'))), []);
});

test('the live panel\'s marks say what the fight does', () => {
  const b = readyBattle(3);
  fight(b);
  const h = b.units.find((u) => u.side === 'hero')!;
  kx(h).exposed = { until: b.t + 4000, mult: 0.2 };
  const exposed = effectsOf(b, h).find((e) => e.key === 'exposed')!;
  assert.equal(exposed.text, 'Takes 20% more from blows and skills.');
  kx(h).wolf = 'brute';
  kx(h).wolfUntil = b.t + 4000;
  assert.ok(saysShare(effectsOf(b, h).find((e) => e.key === 'wolfForm')!.text, KIT.BRUTE_GUARD), 'the Brute takes a quarter less');
  kx(h).pinned = b.t + 4000;
  kx(h).smoke = b.t + 4000;
  assert.ok(saysShare(effectsOf(b, h).find((e) => e.key === 'pinned')!.text, KIT.PINNED_MULT - 1));
  assert.ok(saysShare(effectsOf(b, h).find((e) => e.key === 'smoke')!.text, KIT.SMOKE_MISS));
  // (the marks wear the names their skills have now)
  kx(h).fury = b.t + 4000;
  kx(h).angel = b.t + 4000;
  const names = effectsOf(b, h).map((e) => e.name);
  assert.ok(names.includes('Rage') && names.includes('Death Ward') && !names.includes('Blood Fury') && !names.includes('Guardian angel'));
});

test('the ultimate\'s sheet says how it is fired: the row shows ULT', () => {
  const b = readyBattle(3);
  const h = b.units.find((u) => u.side === 'hero' && !!KITS[u.def]?.ultimate)!;
  h.level = ULT_LEVEL;
  const s = sheetOf(b, h, 'ult', false)!;
  assert.equal(s.rows.find(([k]) => k === 'To fire')![1], 'Tap the hero’s row when it shows ULT');
  assert.ok(keyOf(s.skill).length > 0);
});

test('a knight of an old name is not in Kwame’s stories (his codex page told of a "Sir Aldric")', () => {
  for (const f of ['quipData', 'sim/codexLore', 'sim/sceneFamilies']) assert.doesNotMatch(readFileSync(`src/${f}.ts`, 'utf8'), /Aldric/, f);
});
