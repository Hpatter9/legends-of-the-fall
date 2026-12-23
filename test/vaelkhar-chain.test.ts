// VAELKHAR-CHAIN (`docs/notes/vaelkhar-chain.md`): Vaelkhar's chain back as the capstone. It opens once the other five Eidolons are bound
// (the Summoner gives it, before the sixth alcove), its five parts are run on the Yokai Night Parade and Hard army fights, then his trial
// on the Black Summit and the binding. A save that already bound him (the old chain, or the Long Road's twentieth waystone) keeps him and
// is never offered it; VAELKHAR-HEART's gift is untouched; and once bound he stands in the Pact Gallery and answers the War Horn as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordOf } from '../src/sim/armies';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { settleRun } from '../src/sim/modes';
import { finish, startStage } from '../src/sim/run';
import { FIXED_PACKS, FORMER_PACKS, STARTER_HEROES } from '../src/sim/starter';
import { bindEidolon, boundOf, chooseEidolon, chosenOf } from '../src/sim/warHorn';
import { castOf, CHAIN_BATTLES, QUEST_BATTLES, questBattleById } from '../src/sim/questBattles';
import { canFightBattle, startQuestBattle } from '../src/sim/questRun';
import type { QuestFight } from '../src/sim/quests';
import { CHAINS, chainById, PIECES, readChainState } from '../src/sim/eidolonChainData';
import { activeChain, beginChain, bindChain, chainDone, chainsShown, chainWantsBattle, currentPart, hallPlaque, noteChains, offeredChain, readyToBind, stepsOf, trialDue, trialOf } from '../src/sim/eidolonChains';
import { lineLen } from '../src/sim/sceneKit';
import { revealCard } from '../src/sim/sceneReveal';
import { KITS } from '../src/sim/abilities';
import { SIGNATURES } from '../src/sim/bossAttacks';
import { PHASE2 } from '../src/sim/bossPhases';
import { FOES } from '../src/sim/foes';
import { armEidolon, mightOf } from '../src/sim/eidolons';
import { startBattle } from '../src/sim/battle';
import { HEART_GIFT, heartGift } from '../src/sim/vaelkharHeart';
import { givePrizes } from '../src/sim/roadPrizes';
import { fanNodes } from '../src/hornFanRules';
import { battleCard, bindingCard, prologueCard } from '../src/eidolonCineRules';

const clear = (m: Meta, ...ids: string[]) => ids.forEach((id) => (m.armies[id] = { ...recordOf(m, id), clears: 1 }));
const packSave = (seed: number, pack: 0 | 1): Meta => {
  const m = startedMeta(seed);
  m.unlocked = [...FORMER_PACKS[pack].heroes];
  m.party = [...m.unlocked];
  return m;
};
const vaelkhar = chainById('vaelkhar')!;
const FIVE = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm'];
const win = (army: string, more: Partial<QuestFight> = {}): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight'], flawless: true, kills: [], dailyCleared: false, mode: 'army', army, spells: [], ...more });
const bossWin = (army: string, boss: string, more: Partial<QuestFight> = {}): QuestFight => win(army, { boss: true, kills: [boss], bosses: [boss], ...more });
const HARD = { tier: 1 } as const;

/** A save that has come the whole way: the armies to the Infernal Host cleared and the five bound by their chains. */
function fiveBound(seed: number, pack: 0 | 1): Meta {
  const m = packSave(seed, pack);
  clear(m, 'orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal');
  for (const id of FIVE) {
    assert.ok(beginChain(m, id), id);
    m.quests!.chains![id] = { part: 5, progress: 0, trialWon: true };
    assert.ok(bindChain(m, id), id);
  }
  return m;
}

/** The five bound and Vaelkhar's chain begun at `part` (5: every piece in). */
function atPart(seed: number, pack: 0 | 1, part: number): Meta {
  const m = fiveBound(seed, pack);
  assert.ok(beginChain(m, 'vaelkhar'));
  m.quests!.chains!.vaelkhar = { part, progress: 0 };
  m.quests!.pieces = [...(m.quests!.pieces ?? []), ...vaelkhar.parts.slice(0, part).map((p) => p.piece.id)];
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

test('the data: the sixth chain, given by the Summoner, opened by the other five bound, five parts and a trial, the old ids kept, no Calamity in its words', () => {
  assert.equal(CHAINS.at(-1), vaelkhar);
  assert.equal(vaelkhar.order, 6);
  assert.equal(vaelkhar.giver.name, 'The Summoner');
  assert.deepEqual(vaelkhar.opens, { kind: 'bound', eidolons: FIVE });
  // (the ids a film made later will look for: the prologue, the parts, the battle and the trial)
  assert.equal(vaelkhar.prologue!.id, 'eid-vaelkhar-prologue');
  assert.deepEqual(vaelkhar.parts.map((p) => p.id), ['vaelkhar1', 'vaelkhar2', 'vaelkhar3', 'vaelkhar4', 'vaelkhar5']);
  assert.deepEqual(vaelkhar.parts.map((p) => p.piece.id), ['blackScale', 'unansweredLetter', 'crownTine', 'violetSeal', 'openLedger']);
  assert.deepEqual(vaelkhar.parts.map((p) => p.goal.kind), ['bossDown', 'battle', 'tally', 'clearArmy', 'bossDown']);
  assert.ok(vaelkhar.parts.every((p) => p.reward.chest === 'bronze' && PIECES.has(p.piece.id)));
  assert.equal(trialOf(vaelkhar)?.id, 'vaelkharTrial');
  assert.equal(stepsOf(vaelkhar), 6);
  assert.equal(vaelkhar.binding!.at(-1)!.beat, 'bound');
  assert.ok(!vaelkhar.binding!.some((b) => b.beat === 'horn' || b.beat === 'hornFull'), 'the horn is the keep\'s already');
  assert.ok(vaelkhar.prologue!.shots.every((s) => s.lines?.every((l) => lineLen(l) > 0 && lineLen(l) <= 9)));
  // (every word the player can meet: nothing of the Calamity or its rift)
  const qb = questBattleById('guestWing')!;
  const trial = trialOf(vaelkhar)!;
  const words = JSON.stringify([vaelkhar, qb.before(['knight']), qb.after(['knight']), qb.blurb, trial.blurb, trial.part, trial.lines]);
  assert.doesNotMatch(words, /calamity|\brift\b/i);
});

test('opens once the other five are bound, not before; the chains go one at a time, so it is the last', () => {
  const m = packSave(5, 0);
  clear(m, 'orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems');
  for (const id of FIVE.slice(0, 4)) bindEidolon(m, id);
  assert.notEqual(offeredChain(m)?.id, 'vaelkhar', 'not with four bound, every army cleared');
  bindEidolon(m, 'gorm');
  assert.equal(offeredChain(m), vaelkhar);
  // (nothing else opens it: the five bound, with no army past the Host cleared)
  const f = fiveBound(6, 1);
  assert.equal(offeredChain(f), vaelkhar);
  assert.equal(hallPlaque(f)?.kind, 'offer');
  assert.ok(beginChain(f, 'vaelkhar'));
  assert.equal(activeChain(f), vaelkhar);
  assert.equal(offeredChain(f), undefined, 'one at a time');
});

test('the battle: The Guest Wing is its own chain battle, cast from either starter pack, with the Chamberlain', () => {
  const qb = questBattleById('guestWing')!;
  assert.ok(CHAIN_BATTLES.includes(qb) && !QUEST_BATTLES.includes(qb));
  assert.equal(qb.boss?.name, 'The Chamberlain');
  assert.deepEqual(qb.like, { army: 'yokai', wave: 11 });
  for (const slot of qb.cast) for (const k of [...slot.heroes, ...(slot.standIns ?? [])]) assert.ok(STARTER_HEROES.includes(k), k);
  for (const slot of qb.cast) for (const p of FIXED_PACKS) assert.ok(p.heroes.some((k) => [...slot.heroes, ...(slot.standIns ?? [])].includes(k)), p.id);
  for (const pack of [0, 1] as const) assert.ok(castOf(packSave(1, pack), qb), `pack ${pack}`);
});

test('the parts go in order, each to its riders, a bronze chest and a piece apiece', () => {
  const p = atPart(7, 0, 0);
  const stash = p.stash.length;
  // (part 1: a Night Parade lord, nobody fallen; on Normal, so a first clear counts)
  assert.deepEqual(noteChains(p, bossWin('infernal', 'demonLord', HARD)), [], 'the Night Parade only');
  assert.deepEqual(noteChains(p, bossWin('yokai', 'oniKing', { flawless: false })), [], 'nobody fallen');
  assert.deepEqual(noteChains(p, bossWin('yokai', 'nineTails')).map((f) => f.piece.id), ['blackScale']);
  assert.equal(p.stash.length, stash + 1);
  // (part 2: the Guest Wing, fought from the chain's card)
  assert.equal(currentPart(p)?.part.id, 'vaelkhar2');
  assert.ok(chainWantsBattle(p, 'guestWing') && canFightBattle(p, 'guestWing'));
  playThrough(p, 'guestWing', true);
  assert.equal(currentPart(p)?.index, 1, 'a loss counts nothing');
  playThrough(p, 'guestWing');
  // (part 3: 200,000 dealt in Hard army fights with no king's spell)
  assert.equal(currentPart(p)?.part.id, 'vaelkhar3');
  const dealt = (n: number) => [{ kind: 'knight', dealt: n, healed: 0, taken: 0, kills: 0 }];
  noteChains(p, win('yokai', { stats: dealt(150000) }));
  noteChains(p, win('yokai', { ...HARD, spells: ['heal'], stats: dealt(150000) }));
  noteChains(p, win('yokai', { ...HARD, mode: 'daily', stats: dealt(150000) }));
  assert.equal(p.quests!.chains!.vaelkhar.progress, 0, 'not on Normal, with a spell, or out of the army runs');
  noteChains(p, win('golems', { ...HARD, flawless: false, stats: dealt(120000) }));
  assert.equal(p.quests!.chains!.vaelkhar.progress, 120000, 'a hero falling does not matter here');
  assert.equal(noteChains(p, win('ogres', { ...HARD, stats: dealt(90000) }))[0].piece.id, 'crownTine');
  // (part 4: the Night Parade cleared, the party never all down)
  assert.deepEqual(noteChains(p, win('infernal', { ...HARD, cleared: true })), []);
  assert.deepEqual(noteChains(p, win('yokai', { cleared: true, hearts: 1 })), []);
  assert.equal(noteChains(p, win('yokai', { cleared: true }))[0].piece.id, 'violetSeal');
  // (part 5: three army lords on Hard, nobody fallen, no ultimate)
  noteChains(p, bossWin('orcs', 'orcWarlord', { ...HARD, ults: ['knight'] }));
  noteChains(p, bossWin('orcs', 'orcWarlord', { ...HARD, mode: 'daily' }));
  assert.equal(p.quests!.chains!.vaelkhar.progress, 0, 'no ultimate, army runs only');
  noteChains(p, bossWin('orcs', 'orcWarlord', HARD));
  noteChains(p, bossWin('golems', 'forgeTitan', HARD));
  assert.equal(noteChains(p, bossWin('yokai', 'oniKing', HARD))[0].piece.id, 'openLedger');
  assert.equal(p.stash.length, stash + 5, 'a bronze chest a part');
  assert.equal(currentPart(p), undefined);
  assert.equal(trialDue(p)?.trial.id, 'vaelkharTrial');
});

test("the trial is his own fighter, kit, great attacks and second form, set by the Night Parade; won, the chain is ready to bind", () => {
  const t = trialOf(vaelkhar)!;
  assert.equal(FOES[t.boss.id].sheet, 'eidolon_vaelkhar');
  assert.deepEqual(t.like, { army: 'yokai', wave: 13 });
  assert.deepEqual(SIGNATURES[t.boss.id].map((s) => [s.key, s.shape.kind, s.el, s.rider]), [['voidfire', 'line', 'dark', 'curse'], ['voidCollapse', 'pull', 'dark', 'stun']]);
  assert.ok(PHASE2[t.boss.id].shield! > 0 && KITS[t.boss.id].passive?.leech);
  const m = atPart(30, 1, 5);
  assert.equal(bindChain(m, 'vaelkhar'), false, 'not before the trial');
  assert.ok(chainWantsBattle(m, 'vaelkharTrial'));
  playThrough(m, 'vaelkharTrial', true);
  assert.equal(readyToBind(m), undefined, 'a lost trial waits');
  playThrough(m, 'vaelkharTrial');
  assert.equal(readyToBind(m), vaelkhar);
});

test('the binding: he is bound and chosen, a gold chest, the horn untouched, the Heart left as it was, his Bound card shows', () => {
  const m = atPart(31, 0, 5);
  m.quests!.chains!.vaelkhar.trialWon = true;
  m.eidolons!.horn = 300;
  const stash = m.stash.length;
  assert.ok(bindChain(m, 'vaelkhar'));
  assert.equal(chosenOf(m), 'vaelkhar');
  assert.deepEqual([...boundOf(m)].sort(), [...FIVE, 'vaelkhar'].sort());
  assert.equal(m.stash.length, stash + 1);
  assert.equal(m.stash.at(-1)!.at, 10, 'a gold chest');
  assert.equal(m.eidolons!.horn, 300);
  assert.equal(m.eidolons!.heart, undefined, 'VAELKHAR-HEART: the binding notes nothing of the Heart');
  assert.equal(heartGift(m), 0);
  assert.equal(bindChain(m, 'vaelkhar'), false, 'once');
  assert.ok(chainDone(m, vaelkhar));
  assert.equal(offeredChain(m)?.id, 'duchess', 'the six done: hers is next (DUCHESS-EIDOLON)');
  const card = revealCard({ kind: 'eidolon', id: 'vaelkhar' }, m)!;
  assert.equal(card.label, 'Bound');
  assert.match(card.name, /Vaelkhar/);
});

test('EIDOLON-CINE-OFF: his opening card, his parts\' cards and his binding card', () => {
  const open = prologueCard(vaelkhar);
  assert.equal(open.title, "The Guest's Things");
  assert.equal(open.sub, 'The Summoner, before the sixth alcove');
  assert.match(open.lines.join(' '), /Vaelkhar.*five pieces.*The Black Scale.*The Open Ledger.*test you/);
  assert.match(battleCard('guestWing')!.lines[0], /The Chamberlain, Who Keeps the Guest's Things/);
  assert.match(battleCard('vaelkharTrial')!.lines[0], /The trial: Vaelkhar rises/);
  const bound = bindingCard(vaelkhar);
  assert.equal(bound.title, 'Vaelkhar is bound');
  assert.equal(bound.art, 'vaelkhar');
  assert.match(bound.lines[0], /Stand, and watch/);
});

test('old saves: one that bound him keeps him and is never offered the chain; one mid-chain from before CALAMITY-GONE carries on; the Heart\'s gift stays', () => {
  // (bound by the old chain, its state dropped when the chain went (0.758): bound, done, never offered, his alcove lit)
  const old = fiveBound(40, 0);
  bindEidolon(old, 'vaelkhar');
  old.eidolons!.heart = 'returned';
  const map = new Map<string, string>();
  saveMeta(old, { setItem: (k, v) => void map.set(k, v) });
  const back = loadMeta(1, { getItem: (k) => map.get(k) ?? null });
  assert.ok(boundOf(back).includes('vaelkhar'));
  assert.ok(chainDone(back, vaelkhar));
  assert.equal(offeredChain(back)?.id, 'duchess', 'his is not: the seventh is');
  assert.equal(heartGift(back), HEART_GIFT, 'VAELKHAR-HEART: the gift kept');
  // (bound by the Long Road's twentieth waystone with Gorm still to come: his chain is done, so after Gorm it is the seventh that is offered)
  const road = packSave(41, 1);
  clear(road, 'orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal');
  givePrizes(road, 20);
  assert.ok(boundOf(road).includes('vaelkhar') && chainDone(road, vaelkhar));
  for (const id of FIVE) bindEidolon(road, id);
  assert.equal(offeredChain(road)?.id, 'duchess', 'not his: the seventh is');
  // (and the waystone after the chain: he is bound already, so it gives nothing again)
  const chained = atPart(42, 0, 5);
  chained.quests!.chains!.vaelkhar.trialWon = true;
  assert.ok(bindChain(chained, 'vaelkhar'));
  assert.ok(!givePrizes(chained, 20).some((p) => p.kind === 'eidolon'));
  // (a save from before 0.758 that had his chain under way reads back where it was, its pieces kept)
  assert.deepEqual(readChainState({ chains: { vaelkhar: { part: 2, progress: 50000 } }, pieces: ['blackScale', 'unansweredLetter'] }), { chains: { vaelkhar: { part: 2, progress: 50000 } }, pieces: ['blackScale', 'unansweredLetter'] });
  assert.deepEqual(readChainState({ chains: { vaelkhar: { part: 5, progress: 0, trialWon: true, bound: true } } }), { chains: { vaelkhar: { part: 5, progress: 0, trialWon: true, bound: true } } });
  // (the save keeps a chain under way, and adds no field of its own)
  const mid = atPart(43, 1, 3);
  const m2 = new Map<string, string>();
  saveMeta(mid, { setItem: (k, v) => void m2.set(k, v) });
  assert.deepEqual(loadMeta(1, { getItem: (k) => m2.get(k) ?? null }).quests!.chains!.vaelkhar, { part: 3, progress: 0 });
});

test('once bound he is in the Pact Gallery and answers the War Horn as before: chosen, on the fan, his strike the hardest, the Heart\'s gift on it', () => {
  const m = atPart(50, 0, 5);
  m.quests!.chains!.vaelkhar.trialWon = true;
  assert.ok(bindChain(m, 'vaelkhar'));
  // (the Pact Gallery lists every chain, each alcove lit when done: his is the sixth)
  assert.ok(chainsShown(m));
  assert.deepEqual(CHAINS.filter((c) => chainDone(m, c)).map((c) => c.eidolon), [...FIVE, 'vaelkhar']);
  assert.ok(chooseEidolon(m, 'askel') && chooseEidolon(m, 'vaelkhar'));
  assert.equal(chosenOf(m), 'vaelkhar');
  // (the horn's fan: a node for him, lit as the chosen one)
  const nodes = fanNodes(boundOf(m), chosenOf(m));
  assert.equal(nodes.length, 6);
  assert.deepEqual(nodes.find((n) => n.on)?.id, 'vaelkhar');
  // (a fight armed as the page arms it: his might, and the Heart's gift on top for a save that returned it)
  const b = startBattle(3);
  assert.ok(armEidolon(b, 'vaelkhar', { gift: heartGift(m), may: boundOf(m) }));
  const plain = mightOf(b, 'vaelkhar');
  assert.ok(plain > 1 && mightOf(b, 'askel') === 1);
  m.eidolons!.heart = 'returned';
  const g = startBattle(3);
  armEidolon(g, 'vaelkhar', { gift: heartGift(m), may: boundOf(m) });
  assert.ok(Math.abs(mightOf(g, 'vaelkhar') - plain * (1 + HEART_GIFT)) < 1e-9);
});
