// QUEST-WAIT (docs/notes/speed-lock-quest-wait.md): a claimed paper's place on the quest board takes its next paper four hours after the
// claim, each place by its own wait; the day's turn still fills every empty place; a clock set back never holds a place longer than four
// hours from now; an old save's empty places fill at the next opening; a king's quest still goes up at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { boardOf, questsWaiting } from '../src/sim/quests';
import { QUEST_WAIT_MS, claimPaper, emptiedAt, openBoard, readPaper, restockBoard, waitLeft } from '../src/sim/questBoard';
import { withQuests, type QuestDef } from '../src/sim/questData';
import { KING_QUESTS } from '../src/sim/kingsOwned';
import { EMPTY_LINE, soonest, waitLine } from '../src/questBoardRules';

const DAY = 20261212;
const H = 60 * 60 * 1000;
/** A moment on DAY (the sim never reads the date from it: the page passes both). */
const T0 = 1_797_000_000_000;
const def = (id: string, over: Partial<QuestDef> = {}): QuestDef => ({
  id, title: id, giver: 'gwen', needs: { kind: 'any' }, text: id, offer: ['o'], going: 'g', done: ['d'],
  goal: { kind: 'wavesWon', n: 2 }, reward: { crowns: 10 }, ...over,
});
const plain = Array.from({ length: 14 }, (_, i) => def(`p${i}`));
const fresh = (): Meta => {
  const m = startedMeta(3);
  m.quests = undefined;
  return m;
};
/** Read a paper, see it done and claim it at `now`. */
const finish = (m: Meta, id: string, now?: number, day = DAY) => {
  readPaper(m, id, day);
  m.quests!.active.find((a) => a.id === id)!.progress = 2;
  assert.ok(claimPaper(m, id, day, now), `${id} claimed`);
};

test('the wait is four hours, one named constant', () => {
  assert.equal(QUEST_WAIT_MS, 4 * H);
});

test('a claimed place waits four hours from its claim, then takes the pool\'s head at the next opening', () => {
  withQuests(plain, () => {
    const m = fresh();
    assert.deepEqual(openBoard(m, DAY, plain, T0), [0, 1, 2, 3, 4, 5]);
    finish(m, boardOf(m.quests!)[2]!, T0);
    assert.equal(emptiedAt(m, 2), T0);
    assert.equal(waitLeft(m, 2, T0), 4 * H);
    // (opened again and again, and the home screen drawn, short of four hours: nothing goes up)
    for (const dt of [0, 1000, H, 4 * H - 1]) assert.deepEqual(restockBoard(m, DAY, plain, T0 + dt), [], `after ${dt} ms`);
    assert.equal(boardOf(m.quests!)[2], null);
    assert.equal(waitLeft(m, 2, T0 + H), 3 * H);
    const head = m.quests!.offers[0].id;
    assert.deepEqual(openBoard(m, DAY, plain, T0 + 4 * H), [2], 'four hours on');
    assert.equal(boardOf(m.quests!)[2], head, 'the pool\'s head');
    assert.equal(emptiedAt(m, 2), null);
    assert.equal(m.quests!.emptied, undefined, 'no time kept for a place with a paper up');
    assert.deepEqual(openBoard(m, DAY, plain, T0 + 4 * H), [], 'once');
  });
});

test('places refill one by one, each as its own wait ends', () => {
  withQuests(plain, () => {
    const m = fresh();
    openBoard(m, DAY, plain, T0);
    const b = [...boardOf(m.quests!)];
    finish(m, b[4]!, T0);
    finish(m, b[1]!, T0 + H);
    finish(m, b[3]!, T0 + 2 * H);
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 3 * H), []);
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 4 * H), [4], 'the first claimed, first');
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 4 * H + 1), []);
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 5 * H), [1]);
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 6 * H), [3]);
    // (two due at one opening: in the board's order, from the pool's head)
    finish(m, boardOf(m.quests!)[5]!, T0 + 6 * H);
    finish(m, boardOf(m.quests!)[0]!, T0 + 6 * H);
    const heads = m.quests!.offers.slice(0, 2).map((o) => o.id);
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 11 * H), [0, 5]);
    assert.deepEqual([boardOf(m.quests!)[0], boardOf(m.quests!)[5]], heads);
  });
});

test('midnight still refills every empty place, whatever its wait', () => {
  withQuests(plain, () => {
    const m = fresh();
    openBoard(m, DAY, plain, T0);
    finish(m, boardOf(m.quests!)[0]!, T0);
    finish(m, boardOf(m.quests!)[5]!, T0 + 60_000);
    // (ten minutes later the day has turned: both go up, and no wait is left over)
    assert.deepEqual(restockBoard(m, DAY + 1, plain, T0 + 10 * 60_000), [0, 5]);
    assert.equal(m.quests!.stocked, DAY + 1);
    assert.equal(m.quests!.emptied, undefined);
    // (a claim after the turn waits its four hours like any other)
    finish(m, boardOf(m.quests!)[0]!, T0 + 11 * 60_000, DAY + 1);
    assert.deepEqual(restockBoard(m, DAY + 1, plain, T0 + 3 * H), []);
    assert.deepEqual(restockBoard(m, DAY + 1, plain, T0 + 11 * 60_000 + 4 * H), [0]);
  });
});

test('the clock set back: a place is never held longer than four hours from now', () => {
  withQuests(plain, () => {
    const m = fresh();
    openBoard(m, DAY, plain, T0);
    finish(m, boardOf(m.quests!)[1]!, T0);
    // (the device's clock goes back two days)
    const back = T0 - 48 * H;
    assert.equal(waitLeft(m, 1, back), 4 * H, 'shown as four hours at the most');
    assert.deepEqual(restockBoard(m, DAY, plain, back), []);
    assert.equal(emptiedAt(m, 1), back, 'the wait runs from now');
    assert.deepEqual(restockBoard(m, DAY, plain, back + 4 * H - 1), []);
    assert.deepEqual(restockBoard(m, DAY, plain, back + 4 * H), [1], 'four hours of the new clock, not two days and four hours');
    // (the clock set forward only ends a wait early: nothing to guard)
    finish(m, boardOf(m.quests!)[1]!, T0);
    assert.deepEqual(restockBoard(m, DAY, plain, T0 + 100 * H), [1]);
  });
});

test('old saves: a place already empty with no time recorded refills at the next opening', () => {
  withQuests(plain, () => {
    const m = fresh();
    openBoard(m, DAY, plain);
    // (claimed under the old rule: no time was kept)
    finish(m, boardOf(m.quests!)[3]!);
    finish(m, boardOf(m.quests!)[0]!);
    assert.equal(m.quests!.emptied?.some((t) => t !== null) ?? false, false);
    assert.equal(waitLeft(m, 3, T0), 0);
    // (with no clock handed in, the old rule: the day's turn alone)
    assert.deepEqual(restockBoard(m, DAY, plain), []);
    assert.deepEqual(openBoard(m, DAY, plain, T0), [0, 3], 'the same day, at the next opening');
    // (a time that is not one does not come through a load)
    finish(m, boardOf(m.quests!)[2]!, T0);
    (m.quests!.emptied as unknown[])[2] = 'soon';
    const kept = new Map<string, string>();
    const io = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
    saveMeta(m, io as unknown as Storage);
    const back = loadMeta(1, io);
    assert.equal(emptiedAt(back, 2), null);
    assert.deepEqual(openBoard(back, DAY, plain, T0 + 1), [2]);
  });
});

test('the wait is kept through a save and a load', () => {
  withQuests(plain, () => {
    const m = fresh();
    openBoard(m, DAY, plain, T0);
    finish(m, boardOf(m.quests!)[4]!, T0);
    const kept = new Map<string, string>();
    const io = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
    saveMeta(m, io as unknown as Storage);
    const back = loadMeta(1, io);
    assert.equal(emptiedAt(back, 4), T0);
    assert.deepEqual(openBoard(back, DAY, plain, T0 + 2 * H), []);
    assert.deepEqual(openBoard(back, DAY, plain, T0 + 4 * H), [4]);
  });
});

test('a wait that ends with nothing in the pool is over: the place takes the next quest to join it', () => {
  const few = Array.from({ length: 6 }, (_, i) => def(`f${i}`));
  withQuests(few, () => {
    const m = fresh();
    openBoard(m, DAY, few, T0);
    for (const id of boardOf(m.quests!)) readPaper(m, id!, DAY);
    finish(m, 'f2', T0);
    assert.deepEqual(restockBoard(m, DAY, few, T0 + 4 * H), [], 'nothing to pin');
    assert.equal(emptiedAt(m, 2), null, 'but its wait is over');
    assert.ok(!questsWaiting(m), 'and nothing glows for a paper that is not there');
  });
});

test('the king\'s exception: a king\'s quest goes up at once, into a place still waiting', () => {
  const kq = [...KING_QUESTS.gilded_necromancer];
  const kpool = [...plain.slice(0, 8), def(kq[0]), def(kq[1], { after: kq[0] })];
  withQuests(kpool, () => {
    const m = fresh();
    openBoard(m, DAY, kpool, T0);
    assert.ok(!boardOf(m.quests!).includes(kq[0]));
    finish(m, boardOf(m.quests!)[1]!, T0);
    assert.deepEqual(restockBoard(m, DAY, kpool, T0 + 1000), [1], 'no four hours for a king');
    assert.equal(boardOf(m.quests!)[1], kq[0]);
    finish(m, kq[0], T0 + 2000);
    assert.deepEqual(restockBoard(m, DAY, kpool, T0 + 3000), [1], 'nor for its next part');
    assert.equal(boardOf(m.quests!)[1], kq[1]);
    // (an ordinary paper beside it still waits)
    finish(m, boardOf(m.quests!)[0]!, T0 + 3000);
    assert.deepEqual(restockBoard(m, DAY, kpool, T0 + 4000), []);
  });
});

test('the board\'s words: how long is left, to the minute, and the sooner of the wait and the day\'s turn', () => {
  assert.equal(waitLine(2 * H + 14 * 60_000), 'New quest in 2 h 14 m');
  assert.equal(waitLine(2 * H + 13 * 60_000 + 1), 'New quest in 2 h 14 m', 'rounded up');
  assert.equal(waitLine(4 * H), 'New quest in 4 h');
  assert.equal(waitLine(14 * 60_000), 'New quest in 14 m');
  assert.equal(waitLine(900), 'New quest in 1 m');
  assert.equal(waitLine(0), 'New quest in 1 m');
  assert.equal(soonest(3 * H, 40 * 60_000), 40 * 60_000, 'midnight comes first');
  assert.equal(soonest(3 * H, 9 * H), 3 * H);
  assert.equal(EMPTY_LINE, 'No quest waiting');
});

test('the page passes the time in; the sim reads no clock', () => {
  for (const f of ['src/sim/questBoard.ts', 'src/sim/quests.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /Date\.now|new Date|performance\.now/, f);
  const page = readFileSync('src/questBoard.ts', 'utf8');
  assert.match(page, /openBoard\(m, date, undefined, Date\.now\(\)\)/);
  assert.match(page, /claimPaper\(m, qa\.q\.id, date, Date\.now\(\)\)/);
  assert.match(page, /setInterval\(tick, WAIT_TICK_MS\)/);
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /restockBoard\(m, today, undefined, Date\.now\(\)\)/);
  assert.match(home, /handIn\(m, id, todayKey\(\), Date\.now\(\)\)/);
});
