// FIRST-WIN (docs/notes/first-win.md): after a new player's first win the game points them to a fight they can win: the Daily on a day
// whose boss their band beats, else the first army again; never the second army before the party has grown; any other save as before.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstWinLine, overmatchAdvice, campWarning } from '../src/campAdviceRules';
import { nextFight, pointedArmy, pointedFight } from '../src/nextFightRules';
import { ARMIES } from '../src/sim/armies';
import { armyChallenge, armyEstimate } from '../src/sim/armyChallenge';
import { dailyTheme } from '../src/sim/dailyThemes';
import { dateKey } from '../src/sim/dailySeed';
import { FAIR_THEMES, firstWinStep, GROWN, GROWN_TOWER, newcomer, READY_WINS, STRETCH_WINS } from '../src/sim/firstWin';
import { xpFor } from '../src/sim/levels';
import { restockBoard } from '../src/sim/questBoard';
import { QUESTS } from '../src/sim/questData';
import { newMeta, type Meta } from '../src/sim/meta';
import { FIXED_PACKS } from '../src/sim/starter';

const beat = (m: Meta, i: number, tiers = 1) => { m.armies[ARMIES[i].id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 2 }, ...(tiers > 1 ? { hard: { 1: { waves: 15, best: 15, won: 15, clears: 1, stars: {} } } } : {}) } as Meta['armies'][string]; };
const winner = (pack = 0, level = 7): Meta => {
  const m = newMeta(5);
  m.unlocked = [...FIXED_PACKS[pack].heroes];
  m.party = [...m.unlocked];
  m.xp = {};
  for (const k of m.party) m.xp[k] = xpFor(level);
  beat(m, 0);
  return m;
};
const dates = Array.from({ length: 28 }, (_, i) => dateKey(2027, 1, i + 1));
const fair = dates.find((d) => FAIR_THEMES.includes(dailyTheme(d)?.id ?? ''))!;
const hard = dates.find((d) => !FAIR_THEMES.includes(dailyTheme(d)?.id ?? ''))!;

describe('FIRST-WIN: the fight after the first win', () => {
  it('each band: the second army and a harder tier are Overmatched, and the first army\'s camp glows', () => {
    for (const p of [0, 1, 2]) {
      const m = winner(p);
      assert.equal(newcomer(m), true);
      assert.equal(armyChallenge(m, ARMIES[1], 0).label, 'Overmatched');
      assert.equal(armyChallenge(m, ARMIES[0], 1).label, 'Overmatched');
      assert.notEqual(armyChallenge(m, ARMIES[0], 0).label, 'Overmatched');
      assert.equal(nextFight(m), null);
      assert.equal(pointedArmy(m)?.id, ARMIES[0].id);
    }
  });
  it('the first army\'s page opens on Normal for a newcomer, not on the Hard its stars opened', () => {
    assert.match(readFileSync('src/armiesView.ts', 'utf8'), /a\.id === ARMIES\[0\]\.id && newcomer\(m\) \? 0 :/);
  });
  it('the Daily on a day its theme is a kind one, until it is played; else the first army again', () => {
    const m = winner();
    assert.equal(firstWinStep(m, fair), 'daily');
    assert.equal(firstWinStep(m, hard), 'army');
    m.daily[String(fair)] = { plays: 1 } as Meta['daily'][string];
    assert.equal(firstWinStep(m, fair), 'army');
  });
  it('every such theme is a theme the Daily has', () => {
    const seen = new Set(Array.from({ length: 336 }, (_, i) => dailyTheme(dateKey(2027, 1 + Math.floor(i / 28), 1 + (i % 28)))?.id));
    for (const b of FAIR_THEMES) assert.ok(seen.has(b), b);
  });
  it('the camp says it in one line, with one way to grow', () => {
    const m = winner();
    m.stones = 0;
    assert.match(firstWinLine(m, fair, false)!, /^Next: the Daily, against the .+: you can win it with the day's five\. Your own heroes grow on the Orc Warband\.$/);
    assert.match(firstWinLine(m, hard, true)!, /^Next: the Orc Warband again: you can win it/);
    m.stones = 2;
    m.castle.sanctum = 1;
    assert.match(firstWinLine(m, hard, true)!, /First, send your ravens\.$/);
  });
  it('the second army\'s page names the Daily first only on a fair day, and the level that will do', () => {
    const m = winner();
    assert.equal(overmatchAdvice(m, ARMIES[1], 0, fair)!.tips[0].kind, 'daily');
    assert.equal(overmatchAdvice(m, ARMIES[1], 0, hard)!.tips.some((t) => t.kind === 'daily'), false);
    assert.match(overmatchAdvice(m, ARMIES[1], 0, hard)!.tips.at(-1)!.text, new RegExp(`about level ${GROWN}, and your party averages 7`));
    assert.match(campWarning(m, ARMIES[1])!, /First play the Orc Warband on Normal/);
  });
  it('with the Mage Tower standing the second army is a fair fight sooner', () => {
    const at = (level: number) => { const m = winner(0, level); m.castle.sanctum = 1; m.castle.mageTower = 1; m.stones = 0; return m; };
    assert.equal(newcomer(at(GROWN_TOWER - 1)), true);
    assert.equal(newcomer(at(GROWN_TOWER)), false);
    assert.notEqual(armyChallenge(at(GROWN_TOWER), ARMIES[1], 0).label, 'Overmatched');
    assert.equal(newcomer(winner(0, GROWN_TOWER)), true, 'without it, not yet');
    // (SECOND-ARMY: after the first win it is the next after this one; beaten twice with a party still far under it, the level is said)
    assert.match(firstWinLine(at(5), hard, false)!, /again: you can win it, and your heroes grow\. The Undead Legion comes after\.$/);
    const weak = at(1);
    weak.armies[ARMIES[0].id].clears = 2;
    weak.party = weak.party.slice(0, 1);
    assert.equal(armyEstimate(weak, ARMIES[1], 0).label, 'Overmatched');
    assert.match(firstWinLine(weak, hard, false)!, /The Undead Legion waits until about level 8\.$/);
  });
  it('SECOND-ARMY: the second army opens after two wins on the first if it is Matched or better for the party, after three at a Stretch', () => {
    const m = winner(0, 8);
    m.stones = 0;
    assert.equal(newcomer(m), true, 'one win: a first try there was lost 48 times in 48');
    assert.equal(armyChallenge(m, ARMIES[1], 0).label, 'Overmatched');
    m.armies[ARMIES[0].id].clears = READY_WINS;
    m.armies[ARMIES[0].id].met = { 0: 7 };
    const five = [...new Set([...m.party, 'knight', 'ranger', 'wizard'])].slice(0, 5);
    m.unlocked = [...new Set([...m.unlocked, ...five])];
    m.party = five;
    const at = (level: number) => { for (const k of five) m.xp[k] = xpFor(level); };
    at(8);
    assert.equal(armyEstimate(m, ARMIES[1], 0).label, 'Stretch');
    assert.equal(newcomer(m), true, 'a Stretch after two: once more first');
    assert.match(firstWinLine(m, hard, false)!, /The Undead Legion comes after\.$/);
    m.armies[ARMIES[0].id].clears = STRETCH_WINS;
    assert.equal(newcomer(m), false, 'and after three nobody is held for it');
    m.armies[ARMIES[0].id].clears = READY_WINS;
    at(10);
    assert.equal(armyEstimate(m, ARMIES[1], 0).label, 'Matched');
    assert.equal(newcomer(m), false);
    assert.equal(armyChallenge(m, ARMIES[1], 0).label, armyEstimate(m, ARMIES[1], 0).label, 'its page says what the estimate says');
    assert.equal(pointedFight(m)?.army.id, ARMIES[1].id, 'and the camp points there, before the first army on Hard');
    assert.equal(firstWinStep(m, hard), null);
    // (a party too weak for it is still sent to the first army, however often it has won there)
    m.party = m.party.slice(0, 1);
    assert.equal(newcomer(m), true);
    assert.equal(pointedFight(m)?.army.id, ARMIES[0].id);
  });
  it('none of the first papers on the quest board asks for a fight they would lose', () => {
    for (const p of [0, 1, 2]) {
      const m = winner(p);
      restockBoard(m, fair);
      assert.ok(m.quests!.active.length >= 4);
      for (const a of m.quests!.active) {
        const g = QUESTS.find((q) => q.id === a.id)!.goal as { army?: string; tier?: number };
        assert.ok((g.army ?? ARMIES[0].id) === ARMIES[0].id && !g.tier, a.id);
      }
    }
  });
  it('a grown party, a save with no win and a save further on are pointed as before', () => {
    const none = winner();
    delete none.armies[ARMIES[0].id];
    for (const m of [winner(0, GROWN), none]) {
      assert.equal(newcomer(m), false);
      assert.equal(firstWinStep(m, fair), null);
      assert.equal(firstWinLine(m, fair, false), null);
    }
    const two = winner();
    beat(two, 1);
    assert.equal(newcomer(two), false);
    const harder = winner();
    beat(harder, 0, 2);
    assert.equal(newcomer(harder), false);
  });
});

describe('FIRST-WIN: a hero\'s sheet', () => {
  it('a trait\'s row there is not dressed as the deploy row\'s chip, which keeps to one line and cut its perk short', () => {
    assert.match(readFileSync('src/heroLive.ts', 'utf8'), /'Trait' \? ' fhlTrait' : ''/);
    assert.match(readFileSync('src/fightHud.css', 'utf8'), /\.fhlMove\.fhlTrait b \{/);
  });
});
