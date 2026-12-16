# WAR-TABLE-NOTES: only the quest board's bundle on the war table

The owner: "remove all the extra letters on the ground around the keep on the war room, except for the bundle that goes to the quest
board."

HERO-FIELD part 2 ([hero-field.md](hero-field.md)) put a small parchment note on the war table for each quest on the board, each pinned
where its quest happens (by an army's camp, or by the keep), with the board itself a bundle of notes beside the keep. The notes are gone.
The bundle stays as it was.

## What changed

- **The notes are gone.** They are no longer drawn, and no longer take taps; the tap they had (the quest board opened on that paper) went
  with them (`TableHooks.quest`, `ArmiesHooks.onQuest`, home's `onQuest`).
- **The bundle stays:**
  - It lies where it did: the free spot nearest the keep, clear of every camp and the keep (`layBundle`, the old collision pass's
    first step kept for it alone).
  - A tap on it, or within a finger's size of it at any zoom, opens the quest board (`onBundle`).
  - Its seal wears the "!" and glows, pulsing, while the board has something to do: a paper unread or stamped, or a place to fill
    (`bundleGlow`; steady with motion reduced).
  - Until its painting loads, the same stand-in in code draws it: three plain papers tied with twine, and a seal.
- **Cleaned up:**
  - From `src/warTableQuestRules.ts`, what only served the notes: `placeOf`, `questNotes`, `layNotes` (the pass that kept notes apart),
    `noteAt`, `tiltOf`, `sealOn` and the notes' size and kinds.
  - From `src/warTableView.ts`, the drawing of a note (`drawNote`) and the tick and "!" for each quest's seal.
  - The notes' two pictures (`src/art/war-table/quest-note.webp`, `quest-seal.webp`), no longer packed by `tools/hero-field/pack.py` or
    listed in `src/heroFieldArtData.ts`. The owner's paintings of them stay in `art-source/hero-field/`.
  - Kept, as the bundle still uses them: `pieceBox`, the rings of spots and `BUNDLE_W`/`BUNDLE_H`.
  - `armyNamed` in `sim/questGoto.ts` stays: the quest log's "Go to" uses it.
- **The canvas's spoken label** no longer counts notes. It still names the bundle as the quest board.

## Checks

- **Tests.** The tests that pinned the notes in `test/hero-field.test.ts` were rewritten for the owner's new requirement:
  - the bundle lies by the keep, covering no piece, on the map, the same every time;
  - a tap on it (or a finger's size off it) finds it;
  - its seal glows only while the board has something to do;
  - the table draws the bundle alone, a tap opens the quest board, and no note is drawn, laid or tapped.
- **Tools.**
  - `tools/hero-field/shots.mjs` now checks the bundle alone lies on the table, and that it opens the board.
  - `node tools/war-table-notes/shots.mjs [prefix]` shoots the war table at 393x852, 360x780 and 412x915 at DPR 3, whole and zoomed in on
    the keep, with a mid-game save's quests (one ready, one new, one under way). It checks the bundle alone lies there, a tap on it opens
    the quest board, and the page throws nothing. Use `ROOT=` another build for the "before".
- **Shots:** `docs/samples/war-table-notes/`, `before-*` (main 0.710.0) and `after-*`:
  - `table-<w>`: the whole table;
  - `keep-<w>`: zoomed in on the keep;
  - `before-after-table-393` and `before-after-keep-393`: side by side.

  Before: the bundle, plus a note ready to hand in (a tick), a new one ("!") and one under way. After: the bundle alone, its seal with
  its "!" and glow as before.
