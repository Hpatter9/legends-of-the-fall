// KING-FIRST 3 (docs/notes/king-first-3.md; the owner-approved design, docs/design/king-first.md section 5): the king's skill tree, its fight
// hooks, the three slots, the respec and an old save's conversion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, type Battle } from '../src/sim/battle';
import { loadMeta, newMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { KING_AT, readKing } from '../src/sim/king';
import {
  convertOld, enhance, enhanceBlock, KEY_NEED, KEYS, keyBlock, KING_ROW, kingCastList, kingFxOf, learn, learnBlock, passiveBlock, PASSIVES, passiveUp, pointsFree, pointsHeld,
  pointsSpent, rankBlock, rankUp, refund, refundCost, respec, respecCost, slotSpell, takeKey, treeOf, unslot,
} from '../src/sim/kingTree';
import { castSpell, MANA_MAX, RANK_POWER, spellGrade, TREE_POWER, type SpellId } from '../src/sim/spells';
import { SCHOOLS } from '../src/sim/schools';
import { TOWER_ROW } from '../src/sim/spellSources';

const ST = 'iron_stag';
const at = (level: number, tower = 7): Meta => {
  const m = newMeta(1);
  m.king = { xp: KING_AT[level] };
  m.castle.mageTower = tower;
  return m;
};
const arena = (): Battle => {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  return b;
};

test('a king\'s tree starts with its first two learnt and slotted, free', () => {
  const m = at(1, 0);
  const t = treeOf(m, ST);
  assert.deepEqual(Object.keys(t.nodes), ['shieldBash', 'shield']);
  assert.deepEqual(t.slots, ['shieldBash', 'shield']);
  assert.equal(pointsSpent(t, ST), 0);
  assert.equal(pointsFree(m, ST), 0);
  assert.deepEqual(kingCastList(m, 'ash_empress'), ['ember', 'hearthfire'], 'each king its own');
});

test('a spell is learnt with a point, once the king\'s level and the Mage Tower both reach its row', () => {
  assert.deepEqual([...KING_ROW], [1, 1, 3, 5, 8, 11, 14, 18, 22, 26]);
  const m = at(3, 0);
  assert.match(learnBlock(m, ST, 'rally') ?? '', /Mage Tower at level 1/);
  m.castle.mageTower = 1;
  assert.equal(learnBlock(m, ST, 'rally'), null);
  assert.match(learnBlock(m, ST, 'spearThrow') ?? '', /king level 5/);
  assert.match(learnBlock(m, ST, 'meteor') ?? '', /Not a spell of the School of Steel/);
  assert.ok(learn(m, ST, 'rally'));
  assert.deepEqual(treeOf(m, ST).slots, ['shieldBash', 'shield', 'rally'], 'into the empty slot');
  assert.equal(learnBlock(m, ST, 'rally'), 'Already learnt');
  assert.equal(pointsFree(m, ST), 1);
  // (every place's row)
  SCHOOLS.iron_stag.spells.forEach((id, i) => {
    if (i < 2) return;
    const lo = at(KING_ROW[i] - 1, TOWER_ROW[i]);
    assert.match(learnBlock(lo, ST, id) ?? '', /king level/, id);
    assert.equal(learnBlock(at(KING_ROW[i], TOWER_ROW[i]), ST, id), null, id);
  });
});

test('ranks go to 5 a point at a time; the Enhancement needs rank 2; nothing without a point', () => {
  const m = at(8);
  assert.equal(rankBlock(m, ST, 'rally'), 'Learn it first');
  assert.match(enhanceBlock(m, ST, 'shield') ?? '', /rank 2/);
  for (let r = 2; r <= 5; r++) assert.ok(rankUp(m, ST, 'shield'), `rank ${r}`);
  assert.equal(rankBlock(m, ST, 'shield'), 'At its top rank');
  assert.ok(enhance(m, ST, 'shield'));
  assert.equal(pointsSpent(treeOf(m, ST), ST), 5);
  assert.equal(pointsFree(m, ST), 2);
  rankUp(m, ST, 'shieldBash');
  rankUp(m, ST, 'shieldBash');
  assert.match(rankBlock(m, ST, 'shieldBash') ?? '', /No skill point free/);
});

test('passives open by the points spent and take three ranks; one Key Passive of two, at 24 spent', () => {
  const m = at(30);
  const ps = PASSIVES.iron_stag!;
  assert.equal(ps.length, 6);
  assert.equal(passiveBlock(m, ST, ps[0].id), null);
  assert.match(passiveBlock(m, ST, ps[2].id) ?? '', /Opens at 6 points spent/);
  for (let i = 0; i < 3; i++) assert.ok(passiveUp(m, ST, ps[0].id));
  assert.equal(passiveBlock(m, ST, ps[0].id), 'At its top rank');
  for (let i = 0; i < 3; i++) passiveUp(m, ST, ps[1].id);
  assert.equal(passiveBlock(m, ST, ps[2].id), null, 'six spent');
  const [a, b] = KEYS.iron_stag!;
  assert.match(keyBlock(m, ST, a.id) ?? '', new RegExp(`Opens at ${KEY_NEED}`));
  for (let r = 2; r <= 5; r++) rankUp(m, ST, 'shield');
  enhance(m, ST, 'shield');
  rankUp(m, ST, 'shieldBash');
  for (const p of ps.slice(2)) for (let i = 0; i < 3; i++) assert.ok(passiveUp(m, ST, p.id), p.id);
  assert.equal(pointsSpent(treeOf(m, ST), ST), KEY_NEED);
  assert.ok(takeKey(m, ST, a.id));
  assert.match(keyBlock(m, ST, b.id) ?? '', /Only one Key Passive/);
});

test('the slots: a learnt spell goes in any of three, one already in another swaps; unslotting leaves a gap the fight skips', () => {
  const m = at(5, 1);
  learn(m, ST, 'rally');
  learn(m, ST, 'spearThrow');
  assert.deepEqual(kingCastList(m, ST), ['shieldBash', 'shield', 'rally']);
  assert.ok(slotSpell(m, ST, 'spearThrow', 0));
  assert.deepEqual(kingCastList(m, ST), ['spearThrow', 'shield', 'rally']);
  assert.ok(slotSpell(m, ST, 'rally', 0));
  assert.deepEqual(kingCastList(m, ST), ['rally', 'shield', 'spearThrow'], 'swapped');
  assert.equal(slotSpell(m, ST, 'bulwark', 1), false, 'not learnt');
  assert.ok(unslot(m, ST, 'shield'));
  assert.deepEqual(kingCastList(m, ST), ['rally', 'spearThrow']);
});

test('the respec: free below king level 10; above it the week\'s first reset is free, then it costs; a single point back costs by level', () => {
  const m = at(8);
  rankUp(m, ST, 'shield');
  assert.equal(respecCost(m, 'w1', ST), 0);
  assert.equal(refundCost(m), 0);
  assert.ok(refund(m, ST, { spell: 'shield' }));
  assert.equal(treeOf(m, ST).nodes.shield!.r, 1);
  assert.equal(refund(m, ST, { spell: 'shield' }), false, 'a king\'s own first two stay');
  const n = at(12);
  n.crowns = 0;
  rankUp(n, ST, 'shield');
  assert.equal(respecCost(n, 'w1', ST), 0, 'the week\'s free reset');
  assert.ok(respec(n, ST, 'w1'));
  assert.equal(treeOf(n, ST).nodes.shield!.r, 1);
  rankUp(n, ST, 'shield');
  // (FIX-PAID 2, the owner's call: the lesser of the whole reset's price and the Point backs for what is spent: one point here)
  assert.equal(respecCost(n, 'w1', ST), 1 * 20 * 12, 'one point spent: one Point back\'s price, not ten');
  for (let i = 0; i < 3; i++) rankUp(n, ST, 'shield');
  enhance(n, ST, 'shield');
  for (const p of PASSIVES[ST]!.slice(0, 2)) for (let i = 0; i < 3; i++) passiveUp(n, ST, p.id);
  assert.equal(pointsSpent(treeOf(n, ST), ST), 11);
  assert.equal(respecCost(n, 'w1', ST), 10 * 20 * 12, 'eleven spent: the whole reset\'s price, ten Point backs at most');
  assert.equal(respec(n, ST, 'w1'), false, 'too poor');
  assert.equal(respecCost(n, 'w2', ST), 0, 'a new week');
  assert.equal(refundCost(n), 20 * 12);
});

test('a fight with the king\'s tree: ranks to 5, the Enhancement turns the rider on, the passives add; without it, the old ranks as before', () => {
  const m = at(30);
  for (let r = 2; r <= 5; r++) rankUp(m, ST, 'shield');
  const ward = PASSIVES.iron_stag!.find((p) => p.kind === 'ward')!;
  for (let i = 0; i < 3; i++) passiveUp(m, ST, PASSIVES.iron_stag![0].id);
  for (let i = 0; i < 3; i++) passiveUp(m, ST, PASSIVES.iron_stag![1].id);
  for (let i = 0; i < 3; i++) passiveUp(m, ST, ward.id);
  const fx = kingFxOf(m, ST);
  assert.equal(fx.ranks.shield, 5);
  assert.ok(Math.abs(fx.mods.ward - 0.15) < 1e-9 && Math.abs(fx.mods.basicCool - 0.9) < 1e-9 && Math.abs(fx.mods.basicMana - 0.6) < 1e-9);
  const b = arena();
  b.spells.kingFx = fx;
  assert.ok(Math.abs(spellGrade(b, 'shield').power - TREE_POWER[5] * 1.15) < 1e-9);
  assert.equal(spellGrade(b, 'shield').top, false);
  enhance(m, ST, 'shield');
  b.spells.kingFx = kingFxOf(m, ST);
  assert.equal(spellGrade(b, 'shield').top, true);
  // (the old ranks, untouched)
  const old = arena();
  old.spells.ranks = { shield: 3 };
  assert.deepEqual(spellGrade(old, 'shield'), { power: RANK_POWER[3], cool: 0.7, top: true });
  // (a Basic's passives: a shorter cooldown and more mana back)
  const c = arena();
  addUnit(c, 'knight', 3, 9);
  const f = addUnit(c, 'skeleton', 3, 4);
  f.hp = f.maxHp = 5000;
  for (const x of c.units) x.busyUntil = 1e9;
  c.spells.kingFx = kingFxOf(m, ST);
  c.spells.mana = 2;
  assert.ok(castSpell(c, 'shieldBash', 3, 4));
  assert.ok(Math.abs(c.spells.mana - 3.6) < 1e-9);
  assert.equal(c.spells.ready.shieldBash - c.t, 5000 - 900);
});

test('the Key Passive that frees every third paid spell', () => {
  const b = arena();
  addUnit(b, 'knight', 3, 9);
  for (const x of b.units) x.busyUntil = 1e9;
  b.spells.kingFx = { ranks: {}, enh: {}, mods: { harm: 0, ward: 0, cool: 0, basicCool: 0, basicMana: 0, start: 0, thirdFree: true } };
  const spent: number[] = [];
  for (let i = 0; i < 3; i++) {
    const before = b.spells.mana;
    b.spells.ready.shield = 0;
    assert.ok(castSpell(b, 'shield', 3, 9));
    spent.push(before - b.spells.mana);
  }
  assert.deepEqual(spent, [3, 3, 0]);
});

test('an old save\'s spellbook becomes its king\'s tree once: its school\'s spells learnt free, its marks back as points, rank 3 enhanced', () => {
  const m = at(5, 2);
  m.spellbook = { owned: ['heal', 'meteor', 'haste', 'shieldBash', 'shield', 'rally', 'bulwark'], equipped: ['rally', 'shield'], open: 'heal', school: ST, ranks: { rally: 3, shield: 2, heal: 3 } };
  convertOld(m, ST);
  const t = treeOf(m, ST);
  assert.deepEqual(Object.keys(t.nodes).sort(), ['bulwark', 'rally', 'shield', 'shieldBash']);
  assert.equal(t.nodes.rally!.e, true);
  assert.equal(m.king!.bonus, 5, 'two, one and two marks');
  assert.deepEqual(t.slots, ['rally', 'shield', 'shieldBash'], 'equipped first, Heal not of the school');
  // (FIX-PAID 2, the owner's call: what the save brought is free. It was counted as three points spent, a debt the next levels paid off)
  assert.equal(pointsSpent(t, ST), 0, 'Rally and Bulwark learnt and Rally enhanced, all free: no point owed');
  assert.equal(pointsFree(m, ST), pointsHeld(m), 'every point the save holds is its to spend');
  convertOld(m, ST);
  assert.equal(m.king!.bonus, 5, 'once');
});

test('the trees are saved and loaded, and a damaged one is made sane', () => {
  const s = (() => {
    const raw: Record<string, string> = {};
    return { getItem: (k: string) => raw[k] ?? null, setItem: (k: string, v: string) => void (raw[k] = v) };
  })();
  const m = startedMeta(2);
  m.king = { xp: KING_AT[8] };
  m.castle.mageTower = 2;
  learn(m, ST, 'rally');
  rankUp(m, ST, 'rally');
  saveMeta(m, s);
  assert.deepEqual(loadMeta(1, s).king!.trees, m.king.trees);
  const odd = readKing({ xp: 10, trees: { iron_stag: { nodes: { shield: { r: 9, e: 1 }, meteor: { r: 2 }, ghost: { r: 1 } }, passives: { x: 7 }, slots: ['shield', 'meteor', 'shield'] }, nobody: {} } })!;
  assert.deepEqual(odd.trees, { iron_stag: { nodes: { shield: { r: 5, e: true } }, passives: { x: 3 }, slots: ['shield'] } });
  assert.equal(([] as SpellId[]).length, 0);
});
