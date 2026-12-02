// KING-FIRST 2 (docs/notes/king-first-2.md; the owner-approved design, docs/design/king-first.md section 6): the king's level, its XP, the
// skill points it gives, what pays it, and an old save's due.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, newMeta, saveMeta, startedMeta } from '../src/sim/meta';
import {
  AUTO_SHARE, BOSS_XP, CASTS_PAID, FIRST_CLEAR_XP, gainKingXp, grantOldKing, HARD_CLEAR_XP, KING_AT, KING_CAP, kingLevel, kingNeed, kingPoints, kingProgress,
  levelOfXp, OLD_CAP, oldKingXp, readKing, tellKing, WAVE_XP, waveXp,
} from '../src/sim/king';
import { ARMIES } from '../src/sim/armies';

const store = () => {
  const raw: Record<string, string> = {};
  return { raw, getItem: (k: string) => raw[k] ?? null, setItem: (k: string, v: string) => void (raw[k] = v) };
};
const clear = (m: ReturnType<typeof startedMeta>, army: string) => (m.armies[army] = { best: 15, won: 15, clears: 1, stars: {} } as never);

test('the curve: 30 n + 3 n^2.4 a level, thirty levels, about 100,700 XP to the top', () => {
  assert.equal(KING_CAP, 30);
  assert.equal(kingNeed(1), 33);
  assert.equal(kingNeed(10), 1054);
  assert.equal(kingNeed(29), 10572);
  assert.equal(KING_AT[1], 0);
  assert.equal(KING_AT[2], 33);
  assert.ok(Math.abs(KING_AT[KING_CAP] - 100_700) < 100, String(KING_AT[KING_CAP]));
  assert.equal(levelOfXp(0), 1);
  assert.equal(levelOfXp(32), 1);
  assert.equal(levelOfXp(33), 2);
  assert.equal(levelOfXp(1e9), KING_CAP);
  for (let n = 1; n < KING_CAP; n++) assert.ok(kingNeed(n + 1) > kingNeed(n), `level ${n}`);
});

test('a new save starts at level 1 with nothing to tell; gaining XP climbs through levels and each rise is told once', () => {
  const m = newMeta(1);
  assert.equal(kingLevel(m), 1);
  assert.deepEqual(tellKing(m), []);
  assert.deepEqual(gainKingXp(m, 10), []);
  assert.deepEqual(gainKingXp(m, KING_AT[4] - 10), [2, 3, 4]);
  assert.deepEqual(tellKing(m), ['King level 4 · 3 skill points earned']);
  assert.deepEqual(tellKing(m), [], 'once');
  gainKingXp(m, kingNeed(4));
  assert.deepEqual(tellKing(m), ['King level 5 · a skill point earned']);
  assert.deepEqual(kingProgress(m), { level: 5, into: 0, need: kingNeed(5) });
  gainKingXp(m, 1e9);
  assert.equal(m.king!.xp, KING_AT[KING_CAP], 'held at the top');
  assert.equal(kingProgress(m).need, 0);
  assert.deepEqual(gainKingXp(m, 0), []);
  assert.deepEqual(gainKingXp(m, -5), []);
});

test('the skill points: one a level from the second, and one for each army cleared on Normal', () => {
  const m = newMeta(2);
  assert.equal(kingPoints(m), 0);
  gainKingXp(m, KING_AT[6]);
  assert.equal(kingPoints(m), 5);
  clear(m, ARMIES[0].id);
  clear(m, ARMIES[1].id);
  assert.equal(kingPoints(m), 7);
});

test('what a wave pays: by tier and boss, a third on auto-replay, the casts up to four, and the first clears', () => {
  assert.equal(waveXp({ won: false, casts: 4 }), 0);
  assert.equal(waveXp({ won: true }), WAVE_XP);
  assert.equal(waveXp({ won: true, casts: 9 }), WAVE_XP + CASTS_PAID);
  assert.equal(waveXp({ won: true, tier: 2 }), WAVE_XP * 2);
  assert.equal(waveXp({ won: true, boss: true }), WAVE_XP * BOSS_XP);
  assert.equal(waveXp({ won: true, auto: true, casts: 4, tier: 4 }), Math.round(WAVE_XP * 3 * AUTO_SHARE), 'no casts on a replay');
  assert.equal(waveXp({ won: true, boss: true, firstClear: true }), WAVE_XP * BOSS_XP + FIRST_CLEAR_XP);
  assert.equal(waveXp({ won: true, boss: true, firstClear: true, tier: 1 }), Math.round(WAVE_XP * 1.5 * BOSS_XP) + HARD_CLEAR_XP);
});

test('a saved record is kept and made sane; junk reads as none', () => {
  assert.deepEqual(readKing({ xp: 500.4, told: 3 }), { xp: 500, told: 3 });
  assert.deepEqual(readKing({ xp: -9, told: 99 }), { xp: 0, told: KING_CAP });
  assert.deepEqual(readKing({ xp: 'lots' }), { xp: 0 });
  assert.equal(readKing(null), undefined);
  assert.equal(readKing(7), undefined);
  const s = store();
  const m = startedMeta(3);
  gainKingXp(m, 777);
  tellKing(m);
  saveMeta(m, s);
  assert.deepEqual(loadMeta(1, s).king, m.king);
});

test('an old save is granted its due once, from its progress, up to level 20, and told at once', () => {
  const s = store();
  const m = startedMeta(4) as unknown as Record<string, unknown>;
  delete m.king;
  const armies = m.armies as Record<string, unknown>;
  for (const a of ARMIES.slice(0, 5)) armies[a.id] = { best: 15, won: 15, clears: 1, stars: {} };
  s.setItem('legends.meta', JSON.stringify(m));
  const back = loadMeta(1, s);
  const lvl = kingLevel(back);
  assert.ok(lvl > 5 && lvl <= OLD_CAP, `level ${lvl}`);
  assert.equal(back.king!.told, lvl, 'no toast floods the first load');
  assert.deepEqual(tellKing(back), []);
  // (a save with everything is held at 20)
  const all = startedMeta(5);
  delete (all as { king?: unknown }).king;
  for (const a of ARMIES) all.armies[a.id] = { best: 15, won: 15, clears: 90, stars: {}, hard: { 1: { won: 15, clears: 3 }, 2: { won: 15, clears: 1 } } } as never;
  assert.equal(oldKingXp(all), KING_AT[OLD_CAP]);
  grantOldKing(all);
  assert.equal(kingLevel(all), OLD_CAP);
  // (and a save with a record is never granted again)
  const kept = { king: { xp: 5 }, armies: all.armies };
  grantOldKing(kept);
  assert.equal(kept.king.xp, 5);
});
