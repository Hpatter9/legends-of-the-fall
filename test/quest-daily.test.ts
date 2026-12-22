// QUEST-DAILY (docs/notes/quest-daily.md, the owner's "the quests should restock once a day only"): the quest board's empty places fill once
// a day, at the day's restock; a claimed paper's place stays empty until the next day; an old save restocks on its first opening; a new save
// stocks at once; a chain's next part waits for a restock; a king's quest goes up at once; and nothing glows for papers that are not there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startedMeta, type Meta } from '../src/sim/meta';
import { BOARD_SLOTS, boardOf, questsWaiting } from '../src/sim/quests';
import { claimPaper, openBoard, pinsAtOnce, readPaper, restockBoard, restockDue } from '../src/sim/questBoard';
import { withQuests, type QuestDef } from '../src/sim/questData';
import { KING_QUESTS } from '../src/sim/kingsOwned';
import { bundleGlow } from '../src/warTableQuestRules';
import { EMPTY_LINE } from '../src/questBoardRules';

const DAY = 20261212;
const def = (id: string, over: Partial<QuestDef> = {}): QuestDef => ({
  id, title: id, giver: 'gwen', needs: { kind: 'any' }, text: id, offer: ['o'], going: 'g', done: ['d'],
  goal: { kind: 'wavesWon', n: 2 }, reward: { crowns: 10 }, ...over,
});
const plain = Array.from({ length: 10 }, (_, i) => def(`p${i}`));
const chainA = def('chainA');
const chainB = def('chainB', { after: 'chainA' });
const pool = [chainA, ...plain, chainB];
const fresh = (): Meta => {
  const m = startedMeta(3);
  m.quests = undefined;
  return m;
};
/** Read a paper, see it done and claim it. */
const finish = (m: Meta, id: string, day: number) => {
  readPaper(m, id, day);
  m.quests!.active.find((a) => a.id === id)!.progress = 2;
  assert.ok(claimPaper(m, id, day), `${id} claimed`);
};

test('a new save\'s first opening stocks the whole board, and stamps the day', () => {
  withQuests(pool, () => {
    const m = fresh();
    assert.ok(restockDue(m, DAY));
    assert.deepEqual(openBoard(m, DAY, pool), [0, 1, 2, 3, 4, 5]);
    assert.equal(m.quests!.stocked, DAY);
    assert.ok(!restockDue(m, DAY));
  });
});

test('the board restocks once a day: a claim leaves its place empty all that day, and the next day fills it', () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    const [a, b] = boardOf(m.quests!);
    finish(m, a!, DAY);
    finish(m, b!, DAY);
    // (opened again and again the same day, and the home screen drawn: nothing goes up)
    for (let i = 0; i < 3; i++) assert.deepEqual(restockBoard(m, DAY, pool), []);
    assert.deepEqual(boardOf(m.quests!).slice(0, 2), [null, null]);
    // (the next day: every empty place, in order, from the pool's head, and once only)
    const head = m.quests!.offers.slice(0, 2).map((o) => o.id);
    assert.deepEqual(openBoard(m, DAY + 1, pool), [0, 1]);
    assert.deepEqual(boardOf(m.quests!).slice(0, 2), head, 'in the pool\'s order');
    assert.equal(m.quests!.stocked, DAY + 1);
    finish(m, head[0], DAY + 1);
    assert.deepEqual(openBoard(m, DAY + 1, pool), [], 'a claim that day waits for the day after');
    assert.deepEqual(openBoard(m, DAY + 2, pool), [0]);
  });
});

test('the restock fills every empty place it can, up to six, and stops when the pool runs dry', () => {
  const few = [def('f0'), def('f1')];
  withQuests(few, () => {
    const m = fresh();
    assert.deepEqual(openBoard(m, DAY, few), [0, 1]);
    assert.equal(boardOf(m.quests!).filter(Boolean).length, 2);
    assert.equal(m.quests!.stocked, DAY, 'stamped though places stayed empty');
    assert.ok(BOARD_SLOTS === 6);
  });
});

test('an old save (no stamp) restocks on its first opening, and is stamped then', () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    finish(m, boardOf(m.quests!)[3]!, DAY);
    delete m.quests!.stocked;
    assert.ok(restockDue(m, DAY));
    assert.deepEqual(openBoard(m, DAY, pool), [3], 'the old rule\'s refill, once');
    assert.equal(m.quests!.stocked, DAY);
    finish(m, boardOf(m.quests!)[4]!, DAY);
    assert.deepEqual(openBoard(m, DAY, pool), []);
  });
});

test('a chain\'s next part joins the pool\'s foot and waits for a restock like any other', () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    const at = boardOf(m.quests!).indexOf('chainA');
    finish(m, 'chainA', DAY);
    assert.deepEqual(openBoard(m, DAY, pool), [], 'the same day: nothing');
    assert.equal(m.quests!.offers.at(-1)!.id, 'chainB', 'at the foot');
    assert.deepEqual(openBoard(m, DAY + 1, pool), [at]);
    assert.notEqual(boardOf(m.quests!)[at], 'chainB', 'the one waiting longest goes up first');
  });
});

test('the kept exception: a king\'s quest goes up as soon as a place is free, any day', () => {
  const kq = [...KING_QUESTS.gilded_necromancer];
  assert.ok(kq.every((id) => pinsAtOnce({ id })));
  assert.ok(!pinsAtOnce({ id: 'p0' }) && !pinsAtOnce({ id: 'chainB' }));
  const k1 = def(kq[0]);
  const k2 = def(kq[1], { after: kq[0] });
  const kpool = [...plain, k1, k2];
  withQuests(kpool, () => {
    const m = fresh();
    openBoard(m, DAY, kpool);
    assert.ok(!boardOf(m.quests!).includes(kq[0]), 'the king\'s quest waits in the pool behind a full board');
    finish(m, boardOf(m.quests!)[1]!, DAY);
    assert.deepEqual(restockBoard(m, DAY, kpool), [1], 'a place free: the king\'s quest goes up the same day');
    assert.equal(boardOf(m.quests!)[1], kq[0]);
    finish(m, kq[0], DAY);
    assert.deepEqual(restockBoard(m, DAY, kpool), [1], 'and its next part, too');
    assert.equal(boardOf(m.quests!)[1], kq[1]);
  });
});

test('nothing glows for papers that are not there: the "!" and the bundle light only for a paper up unread, or stamped', () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    assert.ok(questsWaiting(m), 'six unread after the restock');
    for (const id of boardOf(m.quests!)) readPaper(m, id!, DAY);
    assert.ok(!questsWaiting(m));
    finish(m, boardOf(m.quests!)[0]!, DAY);
    assert.ok(!questsWaiting(m), 'an empty place, the pool still full: no glow the same day');
    assert.equal(bundleGlow(1000, questsWaiting(m), false), 0, 'the bundle stays dark');
    // (the next day's restock pins the paper, unread: then it glows)
    restockBoard(m, DAY + 1, pool);
    assert.ok(questsWaiting(m));
    assert.ok(bundleGlow(1000, questsWaiting(m), false) > 0);
  });
});

test('the page: the home screen restocks as the day turns; an empty place says so on the planks', () => {
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /restockBoard\(m, today, undefined, Date\.now\(\)\)/);
  // (the day is the Daily's own: the page's todayKey, passed in; never a clock in the sim)
  assert.match(home, /const today = todayKey\(\);/);
  assert.doesNotMatch(readFileSync('src/sim/questBoard.ts', 'utf8'), /Date\.now|new Date/);
  // (QUEST-WAIT: the planks now say how long is left, or that no quest waits to be given: test/quest-wait.test.ts)
  assert.equal(EMPTY_LINE, 'No quest waiting');
  assert.match(readFileSync('src/questBoard.ts', 'utf8'), /el\('span', 'qbTomorrow', emptyLine\(m, at, Date\.now\(\)\)\)/);
});

test('the restock\'s stamp is kept through a save and a load', async () => {
  const { loadMeta, saveMeta } = await import('../src/sim/meta');
  withQuests(pool, () => {
    const store = new Map<string, string>();
    const io = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const m = fresh();
    openBoard(m, DAY, pool);
    saveMeta(m, io as unknown as Storage);
    const back = loadMeta(1, io);
    assert.equal(back.quests!.stocked, DAY);
    assert.ok(!restockDue(back, DAY));
  });
});
