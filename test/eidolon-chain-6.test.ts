// Vaelkhar's chain (EIDOLON-CHAIN-6, `docs/notes/eidolon-chain-6.md`): the data (three parts, three pieces, the rift voice's prologue, a binding with no
// horn beats), its own quest battle (The Guest Wing, cast from both starter packs only), offered only once Vaelkhar is bound and the
// Infernal Host cleared, the parts in order (a bronze chest each), the trial (Vaelkhar himself, his kit seen in a real
// fight), the binding (gold chest, chosen, horn untouched) and the save.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordOf } from '../src/sim/armies';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { settleRun } from '../src/sim/modes';
import { finish, startStage } from '../src/sim/run';
import { FIXED_PACKS, FORMER_PACKS, STARTER_HEROES } from '../src/sim/starter';
// (KING-FIRST 4: the saves these name took one of the two former packs, still held by old saves (`FORMER_PACKS`); a chain's battle casts from
// them and from the three groups now offered (`FIXED_PACKS`): docs/notes/king-first-art.md)
import { bindEidolon, boundOf, chosenOf } from '../src/sim/warHorn';
import { castOf, CHAIN_BATTLES, QUEST_BATTLES, questBattleById } from '../src/sim/questBattles';
import { canFightBattle, startQuestBattle } from '../src/sim/questRun';
import type { QuestFight } from '../src/sim/quests';
import { chainById, PIECES, readChainState } from '../src/sim/eidolonChainData';
import { activeChain, beginChain, bindChain, chainDone, chainWantsBattle, currentPart, noteChains, offeredChain, readyToBind, stepsOf, trialDue, trialOf } from '../src/sim/eidolonChains';
import { lineLen } from '../src/sim/sceneKit';
import { revealCard } from '../src/sim/sceneReveal';
import { KITS } from '../src/sim/abilities';
import { SIGNATURES } from '../src/sim/bossAttacks';
import { PHASE2 } from '../src/sim/bossPhases';
import { FOES } from '../src/sim/foes';
import { fight, stepBattle, type Battle, type BattleEvent } from '../src/sim/battle';
import { autoDeploy, autoEvent, pickSquad } from '../src/sim/autoplay';
import { autoMerge } from '../src/sim/merge';
import { savedAt } from '../tools/autoplay';
import { ARMIES } from '../src/sim/armies';
import { summon } from '../src/sim/run';

const clear = (m: Meta, ...ids: string[]) => ids.forEach((id) => (m.armies[id] = { ...recordOf(m, id), clears: 1 }));
const packSave = (seed: number, pack: 0 | 1): Meta => {
  const m = startedMeta(seed);
  m.unlocked = [...FORMER_PACKS[pack].heroes];
  m.party = [...m.unlocked];
  return m;
};
const STARTERS = STARTER_HEROES;
const vaelkhar = chainById('vaelkhar')!;
const win = (army: string, more: Partial<QuestFight> = {}): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight'], flawless: true, kills: [], dailyCleared: false, mode: 'army', army, spells: [], ...more });
const bossWin = (army: string, boss: string): QuestFight => win(army, { boss: true, kills: [boss], bosses: [boss] });

/** Askel, Nivra, Aurelan and Vaelkhar bound, the Calamity cleared once, Vaelkhar's chain begun at `part` (5: every piece in). */
function atPart(seed: number, pack: 0 | 1, part: number): Meta {
  const m = packSave(seed, pack);
  clear(m, 'orcs', 'beasts', 'wildwood', 'labyrinth', 'infernal');
  m.calamity = { best: 30, clears: 1 };
  assert.ok(beginChain(m, 'askel'));
  m.quests!.chains!.askel = { part: 5, progress: 0 };
  m.quests!.pieces = ['emberHeart', 'kennelCollar', 'kennelBell'];
  assert.ok(bindChain(m, 'askel'));
  assert.ok(beginChain(m, 'nivra'));
  m.quests!.chains!.nivra = { part: 5, progress: 0, trialWon: true };
  m.quests!.pieces.push('rimeScale', 'merePearl', 'heldBreath');
  assert.ok(bindChain(m, 'nivra'));
  assert.ok(beginChain(m, 'aurelan'));
  m.quests!.chains!.aurelan = { part: 5, progress: 0, trialWon: true };
  m.quests!.pieces.push('dawnThread', 'sunCrown', 'dawnLamp');
  assert.ok(bindChain(m, 'aurelan'));
  assert.ok(beginChain(m, 'voltara'));
  m.quests!.chains!.voltara = { part: 5, progress: 0, trialWon: true };
  m.quests!.pieces.push('copperCoil', 'clockFace', 'stormGlass');
  assert.ok(bindChain(m, 'voltara'));
  assert.ok(beginChain(m, 'gorm'));
  m.quests!.chains!.gorm = { part: 5, progress: 0, trialWon: true };
  m.quests!.pieces.push('emberCrack', 'masonsMark', 'knockingStone');
  assert.ok(bindChain(m, 'gorm'));
  assert.ok(beginChain(m, 'vaelkhar'));
  m.quests!.chains!.vaelkhar = { part, progress: 0 };
  m.quests!.pieces.push(...['blackScale', 'unansweredLetter', 'crownTine', 'violetSeal', 'openLedger'].slice(0, part));
  return m;
}

function playThrough(m: Meta, id: string, lose = false): void {
  const run = startQuestBattle(m, id, m.party)!;
  assert.ok(run, `${id} starts`);
  const waves = questBattleById(id)!.waves.length;
  for (let stage = 1; stage <= waves; stage++) {
    const b = startStage(run);
    const ok = !(lose && stage === waves);
    if (ok) for (const u of b.units) if (u.side === 'foe') u.alive = false;
    b.phase = ok ? 'won' : 'lost';
    finish(run, ok);
    settleRun(m, run, { won: ok, stage, stars: ok ? 3 : 0, battle: b });
    if (!ok) break;
  }
}

test("the data: five parts and pieces (Q9), the voice in the rift at the Sanctum, a binding with no horn beats ending on the seal, a trial of its own", () => {
  assert.equal(vaelkhar.parts.length, 5);
  assert.equal(vaelkhar.giver.name, 'A voice in the rift');
  assert.deepEqual(vaelkhar.opens, { kind: 'calCleared' });
  assert.deepEqual(vaelkhar.parts.map((p) => p.goal.kind), ['calGuardian', 'battle', 'tally', 'calClear', 'calGuardian']);
  assert.ok(vaelkhar.parts.every((p) => p.reward.chest === 'bronze' && PIECES.has(p.piece.id)));
  assert.equal(PIECES.size, 30);
  assert.equal(vaelkhar.binding!.at(-1)!.beat, 'bound');
  assert.ok(!vaelkhar.binding!.some((b) => b.beat === 'horn' || b.beat === 'hornFull'));
  const lines = vaelkhar.prologue!.shots.flatMap((s) => s.lines ?? []);
  assert.ok(lines.length >= 8 && lines.some((l) => 'who' in l && l.who === 'voice'));
  assert.ok(vaelkhar.prologue!.shots.every((s) => s.lines?.every((l) => lineLen(l) > 0)));
  assert.ok(vaelkhar.call && /violet light/.test(vaelkhar.call.title));
  assert.equal(stepsOf(vaelkhar), 6);
  assert.ok(trialOf(vaelkhar));
});

test('the battle: The Guest Wing is its own chain battle, cast from either starter pack, with a named boss', () => {
  const qb = questBattleById('guestWing')!;
  assert.ok(CHAIN_BATTLES.includes(qb) && !QUEST_BATTLES.includes(qb));
  assert.equal(qb.boss?.name, 'The Chamberlain');
  for (const slot of qb.cast) for (const k of [...slot.heroes, ...(slot.standIns ?? [])]) assert.ok(STARTERS.includes(k), k);
  // (and every group offered now can fill each slot)
  for (const slot of qb.cast) for (const p of FIXED_PACKS) assert.ok(p.heroes.some((k) => [...slot.heroes, ...(slot.standIns ?? [])].includes(k)), p.id);
  for (const pack of [0, 1] as const) assert.ok(castOf(packSave(1, pack), qb), `pack ${pack}`);
  assert.ok(qb.before(['knight']).shots.length >= 3 && qb.after(['knight']).shots.length >= 1);
});

test('offered once Gorm is bound and the Calamity cleared once, not before; the parts go in order with bronze chests', () => {
  const m = packSave(5, 0);
  clear(m, 'orcs', 'beasts', 'wildwood', 'labyrinth');
  bindEidolon(m, 'askel');
  bindEidolon(m, 'nivra');
  bindEidolon(m, 'aurelan');
  bindEidolon(m, 'voltara');
  clear(m, 'infernal');
  bindEidolon(m, 'gorm');
  assert.equal(offeredChain(m), undefined, 'not before the Calamity is cleared');
  m.calamity = { best: 30, clears: 1 };
  assert.equal(offeredChain(m), vaelkhar);
  const p = atPart(6, 1, 0);
  assert.equal(activeChain(p), vaelkhar);
  assert.equal(chainWantsBattle(p, 'guestWing'), false, 'the battle only on its part');
  assert.deepEqual(noteChains(p, bossWin('orcs', 'orcWarlord')), []);
  const stash = p.stash.length;
  assert.deepEqual(noteChains(p, win('orcs', { boss: true, kills: ['orcWarlord'], bosses: ['orcWarlord'] })), [], 'only the Calamity guardians count');
  const guardian = (map: number, more: Partial<QuestFight> = {}): QuestFight => win('orcs', { mode: 'calamity', map, boss: true, ...more });
  assert.deepEqual(noteChains(p, guardian(1)), []);
  assert.deepEqual(noteChains(p, guardian(2, { flawless: false })), [], 'Q9: no hero falling');
  const found = noteChains(p, guardian(2));
  assert.deepEqual(found.map((f) => f.piece.id), ['blackScale']);
  assert.equal(p.stash.length, stash + 1);
  assert.ok(chainWantsBattle(p, 'guestWing') && canFightBattle(p, 'guestWing'));
  playThrough(p, 'guestWing', true);
  assert.equal(currentPart(p)?.index, 1, 'a loss counts nothing');
  playThrough(p, 'guestWing');
  assert.equal(currentPart(p)?.index, 2);
  // (part 3: 200,000 damage dealt in Calamity fights with no king's spell, won or lost)
  noteChains(p, win('orcs', { stats: [{ kind: 'knight', dealt: 90000, healed: 0, taken: 0, kills: 0 }] }));
  noteChains(p, win('orcs', { mode: 'calamity', spells: ['fireball'], stats: [{ kind: 'knight', dealt: 90000, healed: 0, taken: 0, kills: 0 }] }));
  assert.equal(p.quests!.chains!.vaelkhar.progress, 0, 'Q9: only the Calamity, and no spell');
  noteChains(p, win('orcs', { mode: 'calamity', stats: [{ kind: 'knight', dealt: 90000, healed: 0, taken: 0, kills: 0 }] }));
  assert.ok(p.quests!.chains!.vaelkhar.progress > 0);
  noteChains(p, win('orcs', { mode: 'calamity', stats: [{ kind: 'knight', dealt: 120000, healed: 0, taken: 0, kills: 0 }] }));
  // (Q9, part 4: the Calamity cleared whole with no heart and no spell; part 5: three guardians, flawless, no ultimate)
  assert.equal(currentPart(p)?.part.id, 'vaelkhar4');
  assert.deepEqual(noteChains(p, win('orcs', { mode: 'calamity', cleared: true, hearts: 1 })), []);
  assert.equal(noteChains(p, win('orcs', { mode: 'calamity', cleared: true }))[0].piece.id, 'violetSeal');
  assert.deepEqual(noteChains(p, guardian(2, { ults: ['knight'] })), []);
  noteChains(p, guardian(1));
  noteChains(p, guardian(2));
  assert.equal(noteChains(p, guardian(3))[0].piece.id, 'openLedger');
  assert.equal(currentPart(p), undefined);
  assert.ok(trialDue(p));
});

test("the trial is one entry: Vaelkhar's fighter, kit, great attacks, second form; it faces the trial before the binding", () => {
  const t = trialOf(vaelkhar)!;
  assert.equal(FOES[t.boss.id].sheet, 'eidolon_vaelkhar');
  assert.deepEqual(SIGNATURES[t.boss.id].map((s) => [s.key, s.shape.kind, s.el, s.rider]), [['voidfire', 'line', 'dark', 'curse'], ['voidCollapse', 'pull', 'dark', 'stun']]);
  assert.ok(PHASE2[t.boss.id].shield! > 0 && KITS[t.boss.id].passive?.leech);
  const m = atPart(30, 0, 5);
  assert.equal(bindChain(m, 'vaelkhar'), false, 'not before the trial');
  assert.equal(trialDue(m)?.trial.id, 'vaelkharTrial');
  playThrough(m, 'vaelkharTrial');
  assert.equal(readyToBind(m), vaelkhar);
});

test('the binding: Vaelkhar is bound and chosen, a gold chest is paid, the horn is untouched, his Bound card shows', () => {
  const m = atPart(31, 1, 5);
  m.quests!.chains!.vaelkhar.trialWon = true;
  m.eidolons!.horn = 300;
  const stash = m.stash.length;
  assert.ok(bindChain(m, 'vaelkhar'));
  assert.equal(chosenOf(m), 'vaelkhar');
  assert.deepEqual([...boundOf(m)].sort(), ['askel', 'aurelan', 'gorm', 'nivra', 'vaelkhar', 'voltara']);
  assert.equal(m.stash.length, stash + 1);
  assert.equal(m.stash.at(-1)!.at, 10, 'a gold chest');
  assert.equal(m.eidolons!.horn, 300);
  assert.equal(bindChain(m, 'vaelkhar'), false, 'once');
  assert.ok(chainDone(m, vaelkhar));
  const card = revealCard({ kind: 'eidolon', id: 'vaelkhar' }, m)!;
  assert.equal(card.label, 'Bound');
  assert.match(card.name, /Vaelkhar/);
});

test('the save keeps the chain (junk dropped)', () => {
  const m = atPart(40, 0, 2);
  const map = new Map<string, string>();
  saveMeta(m, { setItem: (k, v) => void map.set(k, v) });
  const back = loadMeta(1, { getItem: (k) => map.get(k) ?? null });
  assert.deepEqual(back.quests!.chains!.vaelkhar, { part: 2, progress: 0 });
  assert.deepEqual(readChainState({ chains: { vaelkhar: { part: 2, progress: 0, trialWon: true } } }), { chains: { vaelkhar: { part: 2, progress: 0 } } });
  assert.deepEqual(readChainState({ chains: { vaelkhar: { part: 9, progress: 9, bound: true } } }), { chains: { vaelkhar: { part: 5, progress: 0, bound: true } } });
});

/** The trial fought as the rating tool fights it. */
function fightTrial(level: number, seed: number): { won: boolean; events: string[]; boss: { phased: boolean; called: number } } {
  const party = ['knight', 'peasant', 'samurai', 'archer', 'wizard'];
  const m = savedAt(level, party, seed);
  m.unlocked = [...new Set([...m.unlocked, ...party])];
  m.party = [...party];
  for (const a of ARMIES) m.armies[a.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
  m.quests = { active: [], offers: [], done: [], won: ['vaelkharTrial'] };
  const run = startQuestBattle(m, 'vaelkharTrial', party)!;
  const ids = run.roster.map((h) => h.id);
  const events: string[] = [];
  let boss = { phased: false, called: 0 };
  while (!run.over) {
    autoEvent(run);
    autoMerge(run);
    while (summon(run)) autoMerge(run);
    run.squad = pickSquad(run, m, ids).slice(0, 5).map((h) => h.id);
    const b: Battle = startStage(run);
    autoDeploy(b, run, m);
    fight(b);
    for (let n = 0; b.phase === 'fight' && n < 30000; n++)
      for (const e of stepBattle(b) as BattleEvent[]) if (e.kind === 'bossSig' || e.kind === 'phase' || e.kind === 'skill') events.push(`${b.t}:${e.kind}:${'key' in e ? e.key : ''}:${'phase' in e ? e.phase : ''}`);
    const au = b.units.find((u) => u.def === 'vaelkharKing');
    if (au) boss = { phased: !!au.phase?.done, called: b.units.filter((u) => u.owner === au.id && u.def === 'hellDemon').length };
    const ok = b.phase === 'won';
    // (TEN-LIVES: a fall is raised inside the fight now, by the run's lives: a lost wave is lost for good)
    finish(run, ok);
  }
  return { won: !!run.cleared, events, boss };
}

test('the trial battle is deterministic, and Vaelkhar fights with his kit: the voidfire, the collapse, his court, the second form', () => {
  // (seed 2004: under Advance together, the tactics' default (docs/notes/tactics.md), seed 2003's last try ends before his second form;
  // 2004's shows the whole kit)
  const a = fightTrial(70, 2004);
  assert.deepEqual(a, fightTrial(70, 2004), 'the same seed, the same fight');
  const kinds = a.events.map((e) => e.split(':').slice(1, 3).join(':'));
  for (const k of ['bossSig:voidfire', 'bossSig:voidCollapse', 'skill:', 'phase:']) assert.ok(kinds.some((x) => x.startsWith(k)), `${k} in ${[...new Set(kinds)].join(' ')}`);
  assert.ok(a.boss.phased && a.boss.called > 0, JSON.stringify(a.boss));
  assert.notDeepEqual(fightTrial(70, 2006).events, a.events);
});
