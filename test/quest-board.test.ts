// QUEST-BOARD (the owner's ask, docs/notes/quest-board.md): six papers up at once, nothing counted until a paper is read, a claim that tears
// the paper down and leaves its place empty until the board is opened again, the pool's fixed order (a chain's next part joining at its
// foot), no reroll, swap or drop, an old save's quests kept, the papers' kinds and the board's places.
import { boardTitle, boardTitles, SERIES } from '../src/questBoardRules';
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { loadMeta, saveMeta, startedMeta, type Meta } from "../src/sim/meta";
import * as quests from "../src/sim/quests";
import {
  BOARD_SLOTS,
  boardOf,
  handIn,
  isDone,
  noteQuests,
  poolOrder,
  questsWaiting,
  readQuest,
  readQuests,
  refreshOffers,
  type QuestFight,
} from "../src/sim/quests";
import {
  PAPER_KINDS,
  boardPlaces,
  claimPaper,
  openBoard,
  paperKind,
  paperTilt,
  readPaper,
} from "../src/sim/questBoard";
import { QUESTS, withQuests, type QuestDef } from "../src/sim/questData";
import {
  PAPER_SHAPE,
  artState,
  layBoard,
  longestWord,
  nailOf,
  paintedPin,
  paperText,
  readSize,
  scrapCell,
  stampsToLand,
  wordsBox,
} from "../src/questBoardRules";
import { QB_ART } from "../src/questBoardArtData";

const DAY = 20261210;
const win: QuestFight = {
  won: true,
  waves: 1,
  boss: false,
  heroes: ["knight", "archer"],
  flawless: true,
  kills: [],
  dailyCleared: false,
  run: 1,
  hearts: 0,
  hires: 0,
  ults: [],
  levels: { knight: 5, archer: 5 },
  best: "paladin",
};
const def = (id: string, over: Partial<QuestDef> = {}): QuestDef => ({
  id,
  title: id,
  giver: "gwen",
  needs: { kind: "any" },
  text: id,
  offer: ["o"],
  going: "g",
  done: ["d"],
  goal: { kind: "wavesWon", n: 2 },
  reward: { crowns: 10 },
  ...over,
});
/** Eight plain quests of Gwen's, and a chain of two (the second after the first). */
const plain = Array.from({ length: 8 }, (_, i) => def(`p${i}`));
const chain1 = def("chainA");
const chain2 = def("chainB", { after: "chainA" });
const pool = [chain1, ...plain, chain2];
const fresh = (): Meta => {
  const m = startedMeta(3);
  m.quests = undefined;
  return m;
};

test("six places, every paper up at once: opening the board pins the pool's head into each empty place, in order", () => {
  withQuests(pool, () => {
    const m = fresh();
    const filled = openBoard(m, DAY, pool);
    assert.deepEqual(filled, [0, 1, 2, 3, 4, 5]);
    assert.equal(m.quests!.active.length, BOARD_SLOTS);
    assert.deepEqual(
      boardOf(m.quests!),
      m.quests!.active.map((a) => a.id),
      "each in its place",
    );
    assert.deepEqual(
      m.quests!.active.map((a) => a.id),
      poolOrder(pool.filter((q) => !q.after))
        .slice(0, BOARD_SLOTS)
        .map((q) => q.id),
      "the pool's own order",
    );
    assert.ok(boardPlaces(m).every((p) => p.state === "unread"));
    // (opened again at once: nothing more to pin)
    assert.deepEqual(openBoard(m, DAY, pool), []);
    assert.equal(
      m.quests!.offers.length,
      pool.length - 1 - BOARD_SLOTS,
      "the rest wait; the chain's second part has not joined",
    );
  });
});

test("a paper counts nothing until it is read; from then every fight counts", () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    const [a, b] = m.quests!.active;
    noteQuests(m, win, DAY);
    assert.equal(a.progress, 0, "unread: nothing");
    assert.ok(questsWaiting(m), "papers to read");
    assert.ok(readPaper(m, a.id, DAY + 1));
    assert.equal(readPaper(m, a.id, DAY + 1), false, "read once");
    assert.equal(
      a.took,
      DAY + 1,
      "its days (if it has any) run from the reading",
    );
    noteQuests(m, win, DAY + 1);
    noteQuests(m, win, DAY + 1);
    assert.equal(a.progress, 2);
    assert.ok(isDone(a));
    assert.equal(b.progress, 0, "the other, still unread, counted nothing");
    // (an unread paper cannot be claimed, and cannot be done by a stray count either)
    b.progress = 2;
    assert.equal(claimPaper(m, b.id, DAY), false, "not read");
  });
});

test("done: stamped Complete; its claim pays and tears it down, and the place stays empty until the next day's restock (QUEST-DAILY)", () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    const id = boardOf(m.quests!)[2]!;
    readPaper(m, id, DAY);
    assert.equal(claimPaper(m, id, DAY), false, "not done yet");
    noteQuests(m, win, DAY);
    noteQuests(m, win, DAY);
    assert.equal(boardPlaces(m)[2].state, "complete");
    const crowns = m.crowns;
    assert.ok(claimPaper(m, id, DAY));
    assert.ok(m.crowns > crowns, "paid");
    assert.equal(boardOf(m.quests!)[2], null, "torn down");
    assert.equal(boardPlaces(m)[2].state, "empty");
    assert.ok(m.quests!.done.includes(id));
    // (the board still open: the place stays empty, whatever the day's refresh does)
    refreshOffers(m, DAY, pool);
    assert.equal(boardOf(m.quests!)[2], null);
    // (QUEST-DAILY: left and opened again the same day: still empty; the next day, the pool's next paper goes up in that very place)
    const next = m.quests!.offers[0].id;
    assert.deepEqual(openBoard(m, DAY, pool), []);
    assert.equal(boardOf(m.quests!)[2], null);
    assert.deepEqual(openBoard(m, DAY + 1, pool), [2]);
    assert.equal(boardOf(m.quests!)[2], next);
  });
});

test("a chain's next part joins the pool only when its part before is claimed, at the pool's foot: it does not skip the queue", () => {
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    assert.ok(!m.quests!.offers.some((o) => o.id === "chainB"), "not before");
    const at = boardOf(m.quests!).indexOf("chainA");
    assert.ok(at >= 0, "the chain's first part is up");
    readPaper(m, "chainA", DAY);
    m.quests!.active.find((a) => a.id === "chainA")!.progress = 2;
    const waiting = m.quests!.offers.map((o) => o.id);
    assert.ok(claimPaper(m, "chainA", DAY));
    // (QUEST-DAILY: the place waits for the next day's restock)
    assert.deepEqual(openBoard(m, DAY, pool), []);
    assert.deepEqual(openBoard(m, DAY + 1, pool), [at]);
    const pool2 = m.quests!.offers.map((o) => o.id);
    assert.equal(
      boardOf(m.quests!)[at],
      waiting[0],
      "the one waiting longest goes up, not the next part",
    );
    assert.equal(
      pool2[pool2.length - 1],
      "chainB",
      "the next part waits at the foot",
    );
  });
});

test("no reroll, swap or drop: nothing takes a paper down but its claim", () => {
  for (const name of ["dropQuest", "rerollQuest", "swapQuest", "abandonQuest"])
    assert.ok(!(name in quests), `${name} is gone`);
  withQuests(pool, () => {
    const m = fresh();
    openBoard(m, DAY, pool);
    const before = [...boardOf(m.quests!)];
    // (a day passing, a new look, the pool filling: the papers stay where they are)
    for (let d = 1; d < 30; d++) {
      refreshOffers(m, DAY + d, pool);
      openBoard(m, DAY + d, pool);
    }
    assert.deepEqual(boardOf(m.quests!), before);
  });
  // (the pages offer no way to drop or reroll either)
  for (const f of ["src/questBoard.ts", "src/questLog.ts", "src/questCard.ts"])
    assert.doesNotMatch(
      readFileSync(f, "utf8"),
      /dropQuest|rerollQuest|swapQuest|'Drop it'|'Reroll'|'Swap'/,
      f,
    );
});

test("an old save: its quests under way stay up (six at most) and count as read; any more go back to the head of the pool", () => {
  const store = new Map<string, string>();
  const io = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  const ids = QUESTS.filter((q) => !q.goals && !q.streak && !q.oneRun && !q.was)
    .slice(0, 9)
    .map((q) => q.id);
  // (a save from before the board: eight taken, with progress; one on offer)
  const raw = {
    active: ids
      .slice(0, 8)
      .map((id, i) => ({ id, progress: i % 2, took: DAY, v: 1 })),
    offers: [{ id: ids[8], giver: "gwen", day: DAY }],
    done: [],
  };
  const s = readQuests(raw)!;
  assert.deepEqual(
    s.active.map((a) => a.id),
    ids.slice(0, 6),
  );
  assert.ok(
    s.active.every((a) => !a.unread),
    "read: their progress counts on",
  );
  assert.deepEqual(
    s.active.map((a) => a.progress),
    [0, 1, 0, 1, 0, 1],
    "nothing lost",
  );
  assert.deepEqual(s.board, ids.slice(0, 6));
  assert.deepEqual(
    s.offers.map((o) => o.id),
    [ids[6], ids[7], ids[8]],
    "the two over at the head of the pool, then the offer",
  );
  // (and the whole meta through the store: a save from before loads the same way, and a board save keeps its places and unread papers)
  const m = startedMeta(4);
  m.quests = raw as never;
  saveMeta(m, io);
  const back = loadMeta(1, io);
  assert.deepEqual(back.quests!.board, ids.slice(0, 6));
  const n = startedMeta(5);
  n.quests = undefined;
  withQuests(pool, () => {
    openBoard(n, DAY, pool);
    readPaper(n, n.quests!.active[0].id, DAY);
    handIn(n, n.quests!.active[0].id, DAY);
    saveMeta(n, io);
  });
  const again = readQuests(JSON.parse(JSON.stringify(n.quests)))!;
  assert.equal(
    again.board?.[0],
    null,
    "a torn place stays empty through a save",
  );
  assert.ok(
    again.active.every((a) => a.unread),
    "the unread stay unread",
  );
});

test('the "!": a paper unread or one stamped; QUEST-DAILY: never an empty place (it fills only at the day\'s restock)', () => {
  withQuests(pool, () => {
    const m = fresh();
    refreshOffers(m, DAY, pool);
    assert.ok(!questsWaiting(m), "places to fill, but nothing pinned yet: nothing glows for papers that are not there");
    openBoard(m, DAY, pool);
    for (const a of m.quests!.active) readQuest(m, a.id, DAY);
    assert.ok(!questsWaiting(m), "all read, none done, the board full");
    m.quests!.active[0].progress = 2;
    assert.ok(questsWaiting(m), "one stamped");
  });
});

test("the papers: every kind used across the quests, the same each time, hunts mostly wanted posters; a tilt that is never straight", () => {
  const kinds = new Map<string, number>();
  for (const q of QUESTS)
    kinds.set(paperKind(q), (kinds.get(paperKind(q)) ?? 0) + 1);
  for (const k of PAPER_KINDS)
    assert.ok((kinds.get(k) ?? 0) >= 3, `${k}: ${kinds.get(k) ?? 0}`);
  for (const q of QUESTS.slice(0, 20))
    assert.equal(paperKind(q), paperKind({ ...q }));
  const hunts = QUESTS.filter(
    (q) => q.goal.kind === "bossDown" || q.goal.kind === "kills",
  );
  assert.ok(
    hunts.filter((q) => paperKind(q) === "wanted").length >= hunts.length * 0.5,
  );
  for (const q of QUESTS) {
    const t = paperTilt(q.id);
    assert.ok(t.deg !== 0 && Math.abs(t.deg) <= 7, `${q.id} ${t.deg}`);
  }
});

test("the board's places: six, inside the cork, none over another, at every phone; a read paper fits the page", () => {
  for (const [w, h] of [
    [361, 560],
    [328, 500],
    [380, 610],
  ]) {
    const papers = QUESTS.slice(0, 6).map((q) => ({ id: q.id, q }));
    const boxes = layBoard(w, h, papers);
    assert.equal(boxes.length, BOARD_SLOTS);
    for (const b of boxes) {
      // (with its tilt, a paper stays on the cork)
      const r = (Math.abs(b.deg) * Math.PI) / 180;
      const hw = (b.w * Math.cos(r) + b.h * Math.sin(r)) / 2;
      const hh = (b.w * Math.sin(r) + b.h * Math.cos(r)) / 2;
      assert.ok(
        b.x - hw >= 0 && b.x + hw <= w && b.y - hh >= 0 && b.y + hh <= h,
        `${w}x${h} place ${b.at} on the cork`,
      );
    }
    for (let i = 0; i < boxes.length; i++)
      for (let j = 0; j < i; j++) {
        const a = boxes[i];
        const b = boxes[j];
        assert.ok(
          Math.abs(a.x - b.x) * 2 >= (a.w + b.w) * 0.9 ||
            Math.abs(a.y - b.y) * 2 >= (a.h + b.h) * 0.9,
          `${w}x${h}: ${i} and ${j} overlap`,
        );
      }
    for (const k of PAPER_KINDS) {
      const s = readSize(k, w, h);
      assert.ok(s.w <= w && s.h <= h, k);
    }
  }
  assert.deepEqual(stampsToLand(["a", "b"], ["a"]), ["b"]);
});

test('a read paper says what the quest is: its title, giver, task, reward and progress, unread "Not begun", done "Complete"', () => {
  const q = def("words", {
    goal: { kind: "wavesWon", n: 3 },
    title: "Rats in the Cellar",
  });
  const said = {
    giver: "Gwen Tallow",
    words: ["There are rats."],
    rules: [],
    reward: "10 crowns",
  };
  withQuests([q], () => {
    const unread = paperText(
      q,
      { id: q.id, progress: 0, took: DAY, unread: true },
      DAY,
      said,
    );
    assert.equal(unread.state, "unread");
    assert.equal(unread.progress, "Not begun");
    const going = paperText(q, { id: q.id, progress: 1, took: DAY }, DAY, said);
    assert.deepEqual(
      [
        going.title,
        going.giver,
        going.task,
        going.reward,
        going.progress,
        going.state,
      ],
      [
        "Rats in the Cellar",
        "Gwen Tallow",
        "words",
        "10 crowns",
        "1 of 3",
        "going",
      ],
    );
    assert.equal(
      paperText(q, { id: q.id, progress: 3, took: DAY }, DAY, said).state,
      "complete",
    );
  });
});

test('the page: the standard ornate sheet with "‹ Back", a board that never scrolls, the stamp\'s thump and the tear, reduced motion kept', () => {
  const page = readFileSync("src/questBoard.ts", "utf8");
  assert.match(page, /ornateMenu\(\{/);
  assert.match(page, /back: \{ word: 'back' \}/);
  assert.doesNotMatch(page, /setAttribute\(\s*'role',\s*'dialog'/);
  const css = readFileSync("src/questBoard.css", "utf8");
  assert.match(css, /#questBoard \.omBody\.qbBody \{[^}]*overflow: hidden/);
  assert.match(css, /\.qbStamp\.landing/);
  assert.match(css, /\.qbHalf\.l/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(readFileSync("build.mjs", "utf8"), /src\/questBoard\.css/);
  // (the bundle by the keep and the notes open the board; the Battle tab's "!" stays)
  const home = readFileSync("src/home.ts", "utf8");
  assert.match(home, /onQuestBoard: \(\) => this\.openQuests\('board'\)/);
  assert.match(home, /classList\.toggle\('quest', questsWaiting\(m\)\)/);
});

test("the owner's paintings: every piece packed and cached, each kind's open and sealed on one canvas, its nail on the paper, room for words", () => {
  const files: string[] = [QB_ART.board.file, QB_ART.seal.file, QB_ART.stamp.file, QB_ART.scraps.file, QB_ART.nail.file, QB_ART.flag.file];
  for (const k of PAPER_KINDS) files.push(QB_ART.papers[k].open.file, QB_ART.papers[k].sealed.file);
  assert.equal(new Set(files).size, 18);
  for (const f of files) assert.ok(existsSync(f.replace("ui/quest-board/", "src/art/quest-board/")), f);
  // (build.mjs copies them all and lists them for offline play)
  assert.match(readFileSync("build.mjs", "utf8"), /ui\/quest-board\/\$\{f\}/);
  assert.equal(artState("unread"), "sealed");
  assert.equal(artState("going"), "open");
  assert.equal(artState("complete"), "open");
  for (const k of PAPER_KINDS) {
    const p = QB_ART.papers[k];
    assert.deepEqual([p.open.w, p.open.h], [p.sealed.w, p.sealed.h], k);
    assert.ok(Math.abs(PAPER_SHAPE[k].aspect - p.open.w / p.open.h) < 1e-9);
    for (const art of ["open", "sealed"] as const) {
      const [nx, ny] = nailOf(k, art);
      assert.ok(nx > 0.35 && nx < 0.65 && ny > 0 && ny < 0.25, `${k} ${art} nail`);
      const [l, t, r, b] = wordsBox(k, art);
      assert.ok(1 - l - r > 0.5 && 1 - t - b > 0.25, `${k} ${art} words`);
    }
    assert.ok(scrapCell(k) >= 0 && scrapCell(k) < QB_ART.scraps.cells);
  }
  assert.equal(paintedPin("parchment"), true);
  assert.equal(paintedPin("notice"), false);
  // (the stand-ins are gone: the board, papers, seal, stamp and scraps are the paintings; the stamp's word is written over its frame)
  const css = readFileSync("src/questBoard.css", "utf8");
  for (const f of ["board", "seal", "stamp", "scraps"]) assert.match(css, new RegExp(`ui/quest-board/${f}\\.webp`));
  assert.doesNotMatch(css, /qbRoof|qbBeam|qbPost|qbWax|qbRibbon|qbCrease|qbFold/);
  assert.match(readFileSync("src/questBoard.ts", "utf8"), /<b>Complete<\/b>|'Complete'/);
});

test("a title on the board is set so its longest word stands whole on a line, on the narrowest paper too", () => {
  // (the ink of "WANTED:" is five times its own size across: at 11.4 px it broke into "WANTE / D:" on a small phone's poster)
  assert.ok(longestWord("WANTED: The Orc Chieftain") > 4.9 && longestWord("WANTED: The Orc Chieftain") < 5.5, String(longestWord("WANTED: The Orc Chieftain")));
  assert.ok(longestWord("A Round for the House") < 2.8);
  const css = readFileSync("src/questBoard.css", "utf8");
  assert.match(css, /font-size: min\(13px, 22cqw, max\(8px, calc\(97cqw \/ var\(--word, 4\)\)\)\);/);
  // (every quest's title at 360: its paper's own words box, as wide as the board lays it, and the size the stylesheet would give it)
  for (const q of QUESTS) {
    const kind = paperKind(q);
    const box = layBoard(210, 300, [{ id: q.id, q }])[0];
    const [l, , r] = wordsBox(kind, "open");
    const inner = box.w * (1 - l - r);
    assert.ok((inner * 0.97) / longestWord(q.title) >= 8, `${q.id}: "${q.title}" in ${inner.toFixed(0)} px`);
  }
});

test("a part of a chain or series says its own name on the board, and Wanted is its heading; any other title stands as it is", () => {
  assert.deepEqual(boardTitle('The Iron Pilgrim, I: Footprints in the Slag'), { text: 'I · Footprints in the Slag', chain: 'The Iron Pilgrim' });
  assert.deepEqual(boardTitle('The Winter Muster: the Frost Pack'), { text: 'The Frost Pack', chain: 'The Winter Muster' });
  assert.deepEqual(boardTitle('Wanted: the Ogre Pair'), { text: 'The Ogre Pair', wanted: true });
  for (const t of ['Bounty: Orc Raiders', 'The Goat Is Not for Sale']) assert.deepEqual(boardTitle(t), { text: t });
});

test('two papers up that would read the same show their chains, where there is room', () => {
  const got = boardTitles([
    { title: 'A Shadow Facing Dawn, I: A Trace', kind: 'scroll' },
    { title: 'Roots Beneath the Stone, I: A Trace', kind: 'wanted' },
    { title: 'The Goat Is Not for Sale', kind: 'letter' },
  ]);
  assert.deepEqual(got.map((t) => t.head), ['A Shadow Facing Dawn', 'Roots Beneath the Stone', undefined]);
  // (a sealed scroll's ribbon lies over its lower half: no room there)
  assert.equal(boardTitles([{ title: 'A Shadow Facing Dawn, I: A Trace', kind: 'scroll', sealed: true }, { title: 'Roots Beneath the Stone, I: A Trace', kind: 'wanted' }])[0].head, undefined);
});

test('every series of three quests or more with a name before the colon is known to the board', () => {
  const count = new Map<string, number>();
  for (const q of QUESTS) { const m = /^([^:]+): /.exec(q.title); if (m && !/, [IVX]+$/.test(m[1]) && !/^(wanted|bounty)$/i.test(m[1])) count.set(m[1], (count.get(m[1]) ?? 0) + 1); }
  for (const [name, n] of count) if (n >= 3) assert.ok(SERIES.includes(name), `"${name}" (${n} quests)`);
});
