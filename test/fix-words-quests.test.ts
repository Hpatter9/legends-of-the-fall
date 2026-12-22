// FIX-WORDS (quests, achievements, the castle): every quest's paper is held to the goal the game counts, so the words cannot drift from
// the rules again. The walk is mechanical: the numbers a goal carries are named on its paper, its riders are said (and none is said that
// the goal does not carry), its army, bosses, heroes and spells go by their own names, a quest battle's paper names its battle, its cast
// and its clock, the giver promises no pay the quest does not give, and nothing gone from the game is named. The achievements' and the
// castle's words are held to the constants they describe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACHIEVEMENTS, ROAD_MARKS, stonesOfAchievement } from '../src/sim/achievements';
import { ARMIES } from '../src/sim/armies';
import { CROSS_TUNE } from '../src/sim/books';
import { BUILDINGS, GOLD_PER_LEVEL, HP_PER_LEVEL, ATK_PER_LEVEL, MANA_LEVELS, MANA_PER_LEVEL, MOVE_PER_LEVEL, XP_PER_LEVEL, ROOM_BUILDINGS, manaRate, maxLevel, newCastle, towerMana } from '../src/sim/castle';
import { GATES, gateWords } from '../src/sim/castleGates';
import { RITES } from '../src/sim/chapelRooms';
import { heroName } from '../src/sim/heroNames';
import { reliquaryShards } from '../src/sim/keptCollection';
import { LEGACY } from '../src/sim/legacy';
import { startedMeta } from '../src/sim/meta';
import { questBattleById } from '../src/sim/questBattles';
import { GIVERS, QUESTS, type Cond, type Goal, type QuestDef } from '../src/sim/questData';
import { ruleLines } from '../src/sim/questGoto';
import { rewardOf } from '../src/sim/questPay';
import { rulesWords } from '../src/sim/questRules';
import { goalGain, logWave, noteQuests, objectivesOf, readQuest, takeQuest, type QuestFight } from '../src/sim/quests';
import type { Run } from '../src/sim/run';
import { rewardWords } from '../src/sim/rewardWords';
import { ROOMS, roomById } from '../src/sim/rooms';
import { SPELLS } from '../src/sim/spells';
import { TRAITS } from '../src/sim/traits';
import { UNITS } from '../src/sim/units';
import { effectText } from '../src/render/castleSpots';

type G = Goal & Cond & { by?: { heroes?: readonly string[]; traits?: readonly string[] }; spells?: readonly string[]; ofArmy?: string; battle?: string };

/** Everything a quest says: its paper's goal, its checklist, and the giver's words. */
const proseOf = (q: QuestDef): string[] => [...q.offer, q.going, ...q.done];
const allWords = (q: QuestDef): string[] => [q.title, q.text, ...(q.steps ?? []), ...proseOf(q), q.reward.keepsake ?? '', q.reward.hero?.tease ?? ''];

/** A number as a paper may write it: digits (with or without the thousands' comma) or its word. */
const WORDS: Record<number, string[]> = {
  1: ['a', 'an', 'one', 'once'],
  2: ['two', 'twice', 'both', 'pair', '2 '],
  3: ['three', 'thrice'],
  4: ['four'],
  5: ['five'],
  6: ['six'],
  10: ['ten'],
  12: ['twelve'],
};
const says = (text: string, n: number): boolean => {
  const t = text.toLowerCase();
  const digits = [String(n), n.toLocaleString('en-GB')];
  if (digits.some((d) => new RegExp(`(?<![\\d,])${d}(?!\\d|,\\d)`).test(t))) return true;
  return (WORDS[n] ?? []).some((w) => new RegExp(`\\b${w.trim()}\\b`).test(t));
};

const TIER_NAMES = ['Normal', 'Hard', 'Elite', 'Legendary', 'Mythic'];
/** The word of each army's name a paper must carry (its own name, less a leading "The"). */
const ARMY_WORD: Record<string, RegExp> = Object.fromEntries(ARMIES.map((a) => [a.id, new RegExp(a.name.replace(/^The /, '').replace(/^Yokai /, '').replace(/^Infernal Host$/, 'Infernal'), 'i')]));

test('every quest is walked (the count is the whole list)', () => {
  assert.ok(QUESTS.length >= 340, `${QUESTS.length} quests`);
  for (const q of QUESTS) {
    assert.ok(q.text.trim().length > 0 && q.title.trim().length > 0, q.id);
    assert.ok(q.offer.length > 0 && q.going.length > 0 && q.done.length > 0, `${q.id}: the giver's words`);
    // (a checklist has a line an objective)
    if (q.steps) assert.equal(q.steps.length, objectivesOf(q).length, `${q.id}: steps`);
    if (objectivesOf(q).length > 1) assert.ok(q.steps, `${q.id}: several objectives want a checklist`);
  }
});

test('no quest, giver or keepsake names a thing that is gone from the game', () => {
  // (the Weekly Trial, the Calamity, the Last Stand, the Assault and its Drill Yard, lasting gear and the Smithy, the Tavern page,
  //  rarity, the run's hearts, Auto spells, a wave tried again: a party's fall no longer starts a wave over)
  const GONE = /weekly trial|calamity|last stand|\bassault|drill yard|smithy|\btavern'?s? (page|tab)|rarity|\bgear\b|equipment|auto spells?|spell auto|legends of the fall|summoning stones?|\bretr(y|ies)\b|wave tried twice|burn(t|ing)? (a |the )?heart|two hearts/i;
  const bad: string[] = [];
  for (const q of QUESTS) for (const w of allWords(q)) if (GONE.test(w)) bad.push(`${q.id}: ${w}`);
  for (const g of Object.values(GIVERS)) if (GONE.test(`${g.name} ${g.title}`) || /tavern/i.test(g.title)) bad.push(`giver ${g.id}: ${g.title}`);
  assert.deepEqual(bad, []);
});

test("every number a quest's goal carries is on its paper", () => {
  const bad: string[] = [];
  for (const q of QUESTS) {
    const objs = objectivesOf(q) as G[];
    const whole = `${q.text} | ${(q.steps ?? []).join(' | ')}`;
    objs.forEach((g, i) => {
      // (a checklist's own line where there is one, else the paper's goal)
      const line = objs.length > 1 ? `${q.steps?.[i] ?? ''} | ${q.text}` : q.text;
      const need = (n: number | undefined, what: string, where = line) => {
        if (n !== undefined && !says(where, n)) bad.push(`${q.id}: ${what} ${n} is not in "${where}"`);
      };
      // (one needs no number: "the Lich King", "a wave"; nor do two bosses each named; a streak's count is its days)
      if (g.n > 1 && !(g.boss && g.boss.length === g.n)) need(g.n, 'count');
      need(g.quick, 'seconds');
      // (a named boss places its own wave: "the Wildwood's last boss")
      if (!g.boss) need(g.stage, 'wave');
      need(g.levelCap, 'level cap');
      need(g.ultsIn, 'ultimates in a fight');
      need(g.weak, 'weak-to heroes');
      // ("at most one other hero" is two)
      if (g.most !== undefined && !(/one other hero/.test(line) && g.most === 2)) need(g.most, 'at most');
      if (g.exactly !== undefined) need(g.exactly, 'exactly');
    });
    if (q.streak && !says(whole, q.streak)) bad.push(`${q.id}: streak ${q.streak}`);
    if (q.within && !says(whole, q.within)) bad.push(`${q.id}: within ${q.within}`);
  }
  assert.deepEqual(bad, []);
});

test('every rider is said on the paper, and none is said that the goal does not carry', () => {
  const bad: string[] = [];
  const RE = {
    flawless: /no hero fall|no one falls|flawless|without a hero falling|none of them with a hero falling|no hero lost/i,
    noSpells: /no spell|casting no spell|casts no spell|without a (king.s )?spell|without casting a spell|without a spell|no spells|only healing spells/i,
    noUlts: /no ultimate|without ultimates/i,
    noHeart: /party never fall|without the whole party falling|party never all down|first try/i,
    noHires: /no sellsword/i,
    lowHp: /quarter/i,
    oneRun: /in one (\w+ )?run|one daily|in one army run/i,
    benchBest: /highest-level hero benched/i,
    streak: /days running/i,
    within: /within (a|\d+) days?/i,
  };
  for (const q of QUESTS) {
    const objs = objectivesOf(q) as G[];
    const whole = `${q.text} | ${(q.steps ?? []).join(' | ')}`;
    const some = (k: keyof Cond): boolean => objs.some((g) => !!g[k]);
    const pair = (name: keyof typeof RE, carried: boolean) => {
      const said = RE[name].test(whole);
      if (carried && !said) bad.push(`${q.id}: ${name} is not said in "${whole}"`);
      // (a quest battle's paper tells the battle's own rules, not a goal's riders)
      if (!carried && said && objs[0].kind !== 'battle') bad.push(`${q.id}: "${whole}" says ${name}, which the goal does not carry`);
    };
    pair('flawless', some('flawless'));
    pair('noUlts', some('noUlts'));
    // (a paper that bars any hero's fall has barred the whole party's)
    if (!(some('noHeart') && some('flawless') && RE.flawless.test(whole))) pair('noHeart', some('noHeart'));
    pair('noHires', some('noHires'));
    pair('lowHp', some('lowHp'));
    pair('benchBest', some('benchBest'));
    pair('oneRun', !!q.oneRun);
    pair('streak', !!q.streak);
    pair('within', !!q.within);
    // (a goal that bars the king's spells, or lets only some be cast, says "spell"; a goal that counts casts says it too, so only one way)
    if ((some('noSpells') || some('spellsOnly')) && !RE.noSpells.test(whole)) bad.push(`${q.id}: no spells is not said in "${whole}"`);
    for (const g of objs) {
      // (the tier: its name; "or harder" is left to the paper)
      if (g.tier !== undefined && g.tier > 0 && !whole.includes(TIER_NAMES[g.tier])) bad.push(`${q.id}: tier ${TIER_NAMES[g.tier]} is not in "${whole}"`);
      // (the army, by its own name, unless a named boss places it)
      for (const army of [g.army, g.ofArmy]) if (army && !g.boss && !ARMY_WORD[army].test(whole)) bad.push(`${q.id}: the ${army} army's name is not in "${whole}"`);
      if (g.mode === 'daily' && !/dail|day's challenge/i.test(whole)) bad.push(`${q.id}: the daily is not said`);
      if (g.mode === 'road' && !/Long Road/.test(whole)) bad.push(`${q.id}: the Long Road is not said`);
      if (g.kind === 'clearDaily' && !/dail|day's challenge/i.test(whole)) bad.push(`${q.id}: the daily is not said`);
      if (g.kind === 'roadStretch' && !/Long Road/.test(whole)) bad.push(`${q.id}: the Long Road is not said`);
    }
    // (no paper names a tier its goal does not ask: "on Hard" with no tier would send the player the long way round)
    for (let t = 1; t < TIER_NAMES.length; t++) if (new RegExp(`\\bon ${TIER_NAMES[t]}\\b|\\b${TIER_NAMES[t]} or harder`).test(whole) && !objs.some((g) => g.tier === t)) bad.push(`${q.id}: "${whole}" names ${TIER_NAMES[t]}, which no objective asks`);
  }
  assert.deepEqual(bad, []);
});

test('bosses, heroes, traits and spells go by their own names on the paper', () => {
  const bad: string[] = [];
  const bossName = (id: string): string => (UNITS[id]?.name ?? id).replace(/^Ogre /, '');
  for (const q of QUESTS) {
    const objs = objectivesOf(q) as G[];
    const whole = `${q.text} | ${(q.steps ?? []).join(' | ')}`;
    for (const g of objs) {
      // (one boss or two: each by name; a longer list is told as a kind, "the three forest lords")
      if (g.boss && g.boss.length <= 2) for (const b of g.boss) if (!whole.includes(bossName(b)) && !whole.includes(bossName(b).replace(/^The /, ''))) bad.push(`${q.id}: boss ${UNITS[b]?.name} is not in "${whole}"`);
      // (heroes a goal names, where they are few enough to name)
      const named = [...(g.all ?? []), ...((g.with?.heroes?.length ?? 9) <= 2 ? g.with!.heroes! : []), ...((g.by?.heroes?.length ?? 9) <= 2 ? g.by!.heroes! : []), ...((g.without?.length ?? 9) <= 2 ? g.without! : [])];
      for (const k of named) if (!whole.includes(heroName(k))) bad.push(`${q.id}: ${heroName(k)} is not in "${whole}"`);
      // (a trait rider: one of its traits by name at least; "casters", "healers" and the like are told in the paper's own word)
      for (const w of [g.with, g.only, g.by]) {
        const traits = w?.traits ?? [];
        if (traits.length && traits.length <= 3 && !w?.heroes?.length && !traits.some((t) => new RegExp(`\\b${TRAITS[t as keyof typeof TRAITS]?.name ?? t}`, 'i').test(whole)) && !/\b(Marksm[ae]n|Machine)\b/.test(whole)) bad.push(`${q.id}: none of ${traits.join(', ')} is named in "${whole}"`);
      }
      // (the king's spells a goal counts or allows, each by its name)
      for (const s of [...(g.spells ?? []), ...(g.spellsOnly ?? [])]) {
        const name = SPELLS[s as keyof typeof SPELLS]?.name;
        assert.ok(name, `${q.id}: spell ${s} is in the game`);
        if (!whole.includes(name)) bad.push(`${q.id}: spell ${name} is not in "${whole}"`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("a quest battle's paper names its battle, its cast, its room and its clock", () => {
  const bad: string[] = [];
  let n = 0;
  for (const q of QUESTS) {
    if (q.goal.kind !== 'battle') continue;
    n++;
    const qb = questBattleById(q.goal.battle);
    assert.ok(qb, `${q.id}: its battle is in the game`);
    assert.equal(q.goal.n, 1, `${q.id}: a battle is won once`);
    if (!q.text.includes(qb.title)) bad.push(`${q.id}: "${q.text}" does not name ${qb.title}`);
    // (the cast: each slot's hero, or one of the heroes who can take it, is named)
    for (const slot of qb.cast) if (!slot.heroes.some((k) => q.text.includes(heroName(k)))) bad.push(`${q.id}: "${q.text}" names none of ${slot.heroes.map(heroName).join(' or ')}`);
    if (/a hero of yours/.test(q.text)) bad.push(`${q.id}: "a hero of yours" (the cast is ${qb.cast.map((s) => s.heroes.map(heroName).join(' or ')).join(' and ')})`);
    // (a clock the paper tells is the battle's own)
    const secs = /(\d+) seconds/.exec(q.text);
    if (secs && Number(secs[1]) !== (qb.rules?.survive ?? qb.rules?.race)) bad.push(`${q.id}: ${secs[1]} seconds, but the battle's rule is ${qb.rules?.survive ?? qb.rules?.race}`);
    if (/hold out|hold the/.test(q.text) && qb.rules?.survive === undefined) bad.push(`${q.id}: holds out, with no survive rule`);
    if (/spar(e|ing)/.test(q.text) && !qb.rules?.spare) bad.push(`${q.id}: spares, with no spare rule`);
    if (/keep .* (alive|standing)/.test(q.text) && !qb.rules?.protect) bad.push(`${q.id}: keeps a guest alive, with no protect rule`);
    if (qb.most !== undefined && !says(q.text, qb.most)) bad.push(`${q.id}: at most ${qb.most} heroes is not said`);
    const waves = /(one|two|three|four|five) waves/.exec(q.text);
    if (waves && ['one', 'two', 'three', 'four', 'five'].indexOf(waves[1]) + 1 !== qb.waves.length) bad.push(`${q.id}: ${waves[1]} waves, but the battle has ${qb.waves.length}`);
    // (the party screen's own line of the rules is built from them, with no word of the old hearts)
    assert.ok(!rulesWords(qb.rules).some((w) => /heart/i.test(w)), `${q.id}: the rules' words`);
  }
  assert.ok(n >= 60, `${n} battle quests`);
  assert.deepEqual(bad, []);
});

test('the giver promises no pay the quest does not give', () => {
  const bad: string[] = [];
  for (const q of QUESTS) {
    const r = rewardOf(q);
    // (every quest pays something the paper can show)
    assert.ok(rewardWords(r, { unlocked: [] }).length > 0, `${q.id}: a reward in words`);
    assert.ok(!/stone/i.test(rewardWords({ stones: 3 }, { unlocked: [] })), 'the stones are told as ravens');
    for (const line of proseOf(q)) {
      // (ravens are what the stones are called: a giver who pays in them must pay some)
      if (/\bravens?\b/i.test(line) && !r.stones) bad.push(`${q.id}: "${line}" speaks of ravens; the quest pays none`);
      const chest = /\b(gold|silver|bronze) chest\b/i.exec(line);
      if (chest && r.chest !== chest[1].toLowerCase()) bad.push(`${q.id}: "${line}" speaks of a ${chest[1]} chest; the quest pays ${r.chest ?? 'none'}`);
    }
    for (const line of q.done) {
      if (/\btomes?\b/i.test(line) && !r.tomes) bad.push(`${q.id}: "${line}" hands over tomes; the quest pays none`);
      if (/\bores?\b/i.test(line) && !r.ores?.length) bad.push(`${q.id}: "${line}" hands over ore; the quest pays none`);
      if (/\b(a|the|your) chest\b/i.test(line) && !r.chest && !/chest of|boss's chest|my chest/i.test(line)) bad.push(`${q.id}: "${line}" hands over a chest; the quest pays none`);
    }
  }
  assert.deepEqual(bad, []);
});

test("a goal's rules, as the Battle tab's chip tells them, name no switch that is gone", () => {
  for (const q of QUESTS) for (const g of objectivesOf(q)) for (const line of ruleLines(q, g)) assert.ok(!/SPELL Auto/i.test(line), `${q.id}: ${line}`);
  const q = QUESTS.find((x) => (x.goal as G).noSpells && (x.goal as G).noUlts)!;
  assert.ok(ruleLines(q).includes("No king's spells"));
  assert.ok(ruleLines(q).some((l) => /ULT Auto off/.test(l)), 'Auto ultimates still stand');
});

/* ------------------------------------------------------------------ what the count really is (FIX-RULES: the three the papers said and the game did not count) */

const fight = (over: Partial<QuestFight>): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight'], flawless: true, kills: [], dailyCleared: false, ...over });

test('the game counts what these papers say (FIX-RULES; the rules themselves are held in fix-rules-quests.test.ts)', () => {
  // 1. A clear's riders are asked of every wave of the clear: a hero's fall in wave 1 spoils "with no hero falling", whatever the last wave was.
  const clear = QUESTS.find((q) => q.id === 'harvestClear')!.goal;
  const last = { mode: 'army' as const, army: 'beasts', tier: 1, stage: 15, cleared: true, boss: true, flawless: true };
  const run = {} as Run;
  logWave(run, fight({ mode: 'army', army: 'beasts', tier: 1, stage: 1, flawless: false }));
  assert.equal(goalGain(clear, logWave(run, fight(last))), 0, 'a fall in wave 1 spoils the clear');
  const clean = {} as Run;
  logWave(clean, fight({ mode: 'army', army: 'beasts', tier: 1, stage: 1 }));
  assert.equal(goalGain(clear, logWave(clean, fight(last))), 1);
  // 2. A streak whose paper asks an amount a day counts the day only when the amount is met: Knocking Cellar's 80 foes.
  const m = startedMeta(7);
  m.quests = { active: [], offers: [{ id: 'knockingCellar', giver: 'gwen', day: 20260101 }], done: [], day: 20260101 };
  assert.ok(takeQuest(m, 'knockingCellar', 20260101) && readQuest(m, 'knockingCellar', 20260101));
  noteQuests(m, fight({ mode: 'daily', kills: ['orcGrunt'] }), 20260101);
  assert.equal(m.quests.active[0].progress, 0, 'one foe is not the day');
  noteQuests(m, fight({ mode: 'daily', kills: Array.from({ length: 79 }, () => 'orcGrunt') }), 20260101);
  assert.equal(m.quests.active[0].progress, 1, 'eighty in the day is');
  // 3. The Chain of Eleven counts any army's boss, as its paper says.
  const keys = QUESTS.find((q) => q.id === 'keysLast')!.goal;
  for (const boss of ['lichKing', 'oniKing', 'forgeTitan', 'forestBoss1']) assert.equal(goalGain(keys, fight({ mode: 'army', tier: 1, boss: true, bosses: [boss], ults: [] })), 1, boss);
  assert.equal(goalGain(keys, fight({ mode: 'army', tier: 1, boss: true, bosses: ['oniKing'], ults: ['knight'] })), 0, 'no ultimate fired');
  // (a streak's goal is its amount a day: the three "daily, n days running" papers ask one daily a day)
  for (const q of QUESTS) if (q.streak && q.goal.kind === 'clearDaily') assert.equal(q.goal.n, 1, q.id);
});

/* ------------------------------------------------------------------ achievements */

test("an achievement's words carry its own number, and its pay is what a claim gives", () => {
  for (const a of ACHIEVEMENTS) {
    assert.ok(a.text.endsWith('.'), `${a.id}: a sentence`);
    assert.ok(!/\bstones?\b|shard|tavern|\bhearts?\b|\bgear\b/i.test(`${a.name} ${a.text}`), `${a.id}: ${a.text}`);
    const need = a.meter?.(startedMeta(7)).need;
    // (a meter's goal is the number in the words; the two that count a whole list say "every")
    if (need !== undefined) assert.ok(says(a.text, need) || /every/.test(a.text), `${a.id}: ${need} in "${a.text}"`);
    assert.ok(a.crowns > 0 && stonesOfAchievement(a) > 0, `${a.id}: pays`);
  }
  for (const [n, name] of ROAD_MARKS) {
    const a = ACHIEVEMENTS.find((x) => x.id === `road${n}`)!;
    assert.equal(a.name, name);
    assert.equal(a.text, `Reach stage ${n} of the Long Road.`);
  }
});

/* ------------------------------------------------------------------ the castle */

test("each building's line of what a level gives is its constant", () => {
  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  assert.ok(BUILDINGS.treasury.perLevel.includes(`+${GOLD_PER_LEVEL} starting gold`));
  assert.ok(BUILDINGS.barracks.perLevel.includes(`+${pct(HP_PER_LEVEL)} hp`));
  assert.ok(BUILDINGS.armoury.perLevel.includes(`+${pct(ATK_PER_LEVEL)} attack`));
  assert.ok(BUILDINGS.stable.perLevel.includes(`+${pct(MOVE_PER_LEVEL)} move speed`));
  assert.ok(BUILDINGS.library.perLevel.includes(`+${pct(XP_PER_LEVEL)} XP`));
  // (the Reliquary's relic shards step up at the levels its line names)
  const steps = [1, 2, 3, 4, 5, 6, 7].filter((l) => reliquaryShards(l) > reliquaryShards(l - 1));
  assert.deepEqual(steps, [2, 4, 6]);
  assert.ok(BUILDINGS.armoury.perLevel.includes('levels 2, 4 and 6'));
  // (the Mage Tower: its mana's speed for the first levels, a mana more at a fight's start for each of the rest)
  const top = maxLevel('mageTower');
  assert.ok(BUILDINGS.mageTower.perLevel.includes(`levels 1 to ${MANA_LEVELS} fill the mana ${pct(MANA_PER_LEVEL)} faster`));
  assert.ok(BUILDINGS.mageTower.perLevel.includes(`levels ${MANA_LEVELS + 1} to ${top} start each fight with 1 more mana`));
  for (let level = 0; level <= top; level++) {
    const c = { ...newCastle(), mageTower: level };
    const text = effectText('mageTower', level);
    assert.ok(text.includes(`mana fills ${Math.round((manaRate(c) - 1) * 100)}% faster`), `level ${level}: ${text}`);
    if (towerMana(c)) assert.ok(text.includes(`starts with ${towerMana(c)} more mana`), `level ${level}: ${text}`);
    else assert.ok(!/more mana/.test(text), `level ${level}: ${text}`);
  }
});

test("each room's line is what its rule does", () => {
  const line = (id: Parameters<typeof roomById>[0]): string => roomById(id).line;
  // (Last Rites: the health and the wait are the rule's own; army runs only, `stageOf`)
  assert.ok(line('lastRites').includes(`${RITES.HP * 100}% of health`) && line('lastRites').includes(`after ${RITES.DELAY_MS / 1000} s`));
  assert.ok(/army run/.test(line('lastRites')));
  // (the Vigil: the march orders are not chosen any more, PARTY-LINE 2: a march takes the Shielded Vigil, so the line tells that one)
  assert.ok(line('vigil').includes(`shield of ${RITES.SHIELD * 100}% of its health`) && !/choose/i.test(line('vigil')));
  // (the Scriptorium's share, the mentors' level)
  assert.equal(CROSS_TUNE, 0.75);
  assert.ok(/three quarters/.test(line('scriptorium')));
  assert.ok(line('mentorSeat1').includes(`level ${LEGACY.RETIRE_LEVEL}`));
  // (Far Sight: no road is chosen on a card any more; the card after a wave still names the next foes)
  assert.ok(!/march card/.test(line('farSight')) && /next wave/.test(line('farSight')));
  for (const r of ROOMS) assert.ok(!/smithy|gear|heart/i.test(`${r.name} ${r.line}`), r.id);
  // (the Mentors' Lodge: a seat a level)
  assert.equal(ROOMS.filter((r) => r.building === 'hall').length, ROOM_BUILDINGS.hall.costs.length);
});

test("a gate building's shut card tells its own stars", () => {
  for (const g of GATES) {
    const m = { ...startedMeta(7), castle: newCastle(), gatesOpen: false, armies: { orcs: { clears: 1 } } as never, stars: {} };
    const w = gateWords(m, g.feature);
    assert.equal(w.title, g.name);
    if (g.stars > 0) assert.ok(w.how.includes(`at ${g.stars} stars`) && w.how.includes(`0/${g.stars}`), w.how);
  }
});

/* ------------------------------------------------------------------ the story's words */

test('the story, the letters and the quips name nothing that is gone, in British spelling', () => {
  const FILES = ['src/sim/sceneScripts.ts', 'src/sim/sceneFamilies.ts', 'src/sim/bondScenes.ts', 'src/sim/firstBossScenes.ts', 'src/sim/vengeanceScenes.ts', 'src/sim/warEndScene.ts', 'src/ravenLetters.ts', 'src/ravenWords.ts', 'src/quipData.ts', 'src/sim/questBattleData.ts', 'src/sim/taleBattleData.ts'];
  const GONE = /weekly trial|calamity|the Last Stand|drill yard|smithy|rarity|auto spell|legends of the fall|summoning stone/i;
  const US = /\b(color|armor|honor|center|gray|defense|favor|neighbor|harbor|rumor|valor|theater|traveler|jewelry|realiz|recogniz|apologiz|organiz)\w*/;
  const bad: string[] = [];
  for (const f of FILES) {
    readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
      const line = raw.trim();
      // (comments may keep the old names; only the words a player reads are held)
      if (line.startsWith('//') || line.startsWith('*') || line.startsWith('/*') || line.startsWith('import')) return;
      for (const lit of line.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? []) {
        if (!lit.includes(' ')) continue;
        if (GONE.test(lit) || US.test(lit)) bad.push(`${f}:${i + 1}: ${lit.slice(0, 90)}`);
        const twice = /\b(the|a|an|of|to|and|in|is|it|that|with|for) \1\b/i.exec(lit);
        if (twice) bad.push(`${f}:${i + 1}: "${twice[0]}" twice`);
      }
    });
  }
  assert.deepEqual(bad, []);
});
