# Hand-off: FIX-UI (branch `claude/fix-ui`)

Read `docs/notes/fix-ui.md` first: every fault fixed, in plain words, and what was seen and not acted on. This file is what is
done, half done and left, for the session that takes the branch over.

## Heads

- **Safe head: `f6329cf1`** (`claude/fix-ui` with `origin/claude/rel-797` merged in). On it: typecheck clean, `npm run web` built
  (0.797.0), tests `ui-standard quest-board king-first party` 126 pass. The full suite was not run. Everything up to `266dbc82` is
  already released (0.796.0 took `69269fd3`, 0.797.0 took `266dbc82`). Between `266dbc82` and the safe head there is only
  `eeeae46e` (the audit's new "squeezed" check in `tools/fix-ui/lib.mjs`, no game code) and the merge.
- **Final head: the commit that adds this file**, on top of **`8afaa48a` "WIP, not to merge"**: the five hand-drawn cards moved to
  the standard ornate menu, merged from the helper's worktree. See "Half done" below.

## Done (all at or before the safe head)

Five walks of every screen at 393, 360 and 412 on the first pass, their faults fixed and each fix retaken and looked at at 360:
a new player's screens, a run, the home pages, the castle and heroes, the lines that grew in 0.792.0 (the quest board's read papers
were the one place that did not hold its words). Then the director's asks: the themed Daily card, the castle rank's note, the king's
Respec asking first (`twoTap`), the king's level plate clear of the result card's pay line, a finger's reach for small targets, the
"⌂" and "✕" glyphs, and six suggestions promoted to faults. The list is in the note.

## Half done

**The five ornate-menu moves (`8afaa48a`, WIP).** Five commits by a helper, each one card, in this order: `84aa8cc7` the codex's
entry sheet (`#cxSheet`), `09c4e3ce` the Formation card (`#tacticSheet`), `25ea0c5e` the Satchel (`#satchel`), `848058b4` the
fight's skill and ultimate sheet (`#skillSheet`), `eef68d2a` the road's event cards (`#events`). Each ran typecheck, build and its
own tests (51, 68, 90, 131, 85 passing) and has before and after pictures at 393 and 360 in `docs/samples/fix-ui/menus/`; the
helper's note is `docs/notes/fix-ui-menus.md`. They were made on the branch as it stood at `07c7959a`.
The helper's full `npm test` on those five commits (before the merge) ended 3,911 pass, 0 fail.
What is NOT done: the merge onto the safe head (it merged with no conflict) has only been typechecked. It has not been built,
tested or pictured. I did not look at the helper's pictures myself.
To finish: on `8afaa48a` run `npm run typecheck`, `npm run web`, the full `npm test` once (many shared stylesheets changed), then
retake `walk-battle.mjs deploy fight events`, `walk-pages.mjs codex` and `walk-words.mjs formation liveA` at 360 and 393 and look
at them, above all for the fixes made after `07c7959a` that touch the same screens (the deploy stats' fading foot, the codex's
Close, the cart's options, the Satchel/Auto merge row, the spell nodes under Settings). If good, it can be released as it is: the
"WIP" is only that nobody has checked the merged tree.
The helper's traps: `HAND_DRAWN_LAYERS` in `test/ui-standard.test.ts` still lists 18 hand-drawn layers (it may only shrink);
`.fhSheet`/`.fsCard` styles now serve only `unitInfo.ts`, do not delete them; a road card now closes on Escape/Back like any menu
and `events.ts` brings a card with its event pending straight back (about ten tools set `#events.hidden = true` and rely on a
`MutationObserver` there); battle menus are dressed through one `:is(#marchOrders, #relicCard, #tacticSheet, #satchel, #skillSheet,
#events)` list in `paintedBattlePopups.css`; `docs/notes/ui-standard.md`'s "Not on it yet" list is stale.
The helper's worktree is `.claude/worktrees/agent-a8339a4535f640af6` on this machine only (branch
`worktree-agent-a8339a4535f640af6`); everything in it is in `8afaa48a`.

**The second pass at 393 and 412.** Two helpers were stopped about 25 minutes in, on a loaded machine. They ran against a frozen
copy of the build at `266dbc82`.
- Looked at, every picture: `walk-first` at 393 (all but `runend`, `storage`, tutorials 18 to 24) and at 412 (all but `told`,
  `storage`); `walk-battle party` at 412. Every first-hour fix in the note was confirmed good at both widths.
- Not looked at: all of `walk-battle` (bar `party` at 412), `walk-castle`, `walk-pages`, `walk-words` at 393 and 412. So the
  fixes to the castle, the home pages, the quest board and a run are checked at 360 only.
- Not done at all: the 360 retakes of fixes I never pictured (below), today's themed Daily and the quest board on a real clock at
  393/412, and the "squeezed under its neighbour" hunt on card-heavy scenes.

## Left to do, in order, with the director's decisions

1. **Finish the ornate-menu merge** (above). Decision: every menu is to use the standard menu; one commit a card; nothing may
   scroll that fitted before; the test widened so a card without `role="dialog"` cannot slip past (done in `84aa8cc7`).
2. **The walk at 393 and 412** on the fixed build: all five walks, every picture looked at (sample the 80 king spell cards).
   Decision: carry on until a full pass finds nothing new.
3. **Text squeezed under its neighbour** (the director's ask after the keep card's note lay over the heading below it at 360x780;
   the director fixed that one with `.omBody > .omNote, .omSection > .omNote { flex-shrink: 0; }`). The audit now marks
   `squeezed-under` and `squeezed` in every `marks-*.tsv`. Run the card-heavy scenes at all three sizes and check each mark by
   eye: `walk-castle cards0 cardsMid cardsMax keep`, `walk-first tutorials notices gates`, `walk-pages army-parts shop settings`,
   `walk-battle events`. Known false alarms: `#plPrev`/`#plNext` (the unseen reach) and `#speed`.
4. **Fixes made but never pictured by me** (do these at 360): Hester's Stall's ware drawer at 86% (`walk-pages shop`); the Long
   Road's prize plate over the army's piece, zoomed in (`road-walked`); the relic line's icon on an uncleared army's Tiers page
   (`armies-fresh`); Settings' header held at the top of a scrolled page; the piece's card on top of the Pact Gallery
   (`walk-castle eidolons`: tap a lit piece); building cards' room rows and Upgrade's plate at 393 (`cardsMid`); "Paused" clear of
   a boss's bar (`walk-battle fight`, it was placed by the numbers, never seen: a toast covered it); real taps a few px outside the
   War Council's arrows, dots and role chips and the live panel's effect chips (the unseen reach is CSS only, never tap-tested).
5. **The contact sheet** `docs/samples/fix-ui/sheet.png` that the note promises was never made:
   `python3 tools/fix-ui/sheet.py docs/samples/fix-ui/sheet.png --cols 8 --scale 0.75 docs/samples/fix-ui/*-360.png`, then
   `git add -f`.

## Faults seen and not yet fixed

From the second pass at 412 (none tried, none in the note):
- **The king's plate's level line sits on the XP trough's lower rim**, the trough's gold line through the words ("King level 1 ·
  0 / 33 XP"), on an empty bar too. `src/kingPage.css:68` `.kgPlate .kgLevel { top: 58%; height: 16% }` (and `.kgBar`): raise both
  to about 54% and tune at the three widths. Likely. Picture `out/fix-ui/p2-412/tour-spells-after-412.png` (out/ is not in git).
- **War Council, the Trait perks card**: a trait with three pips wraps them two and one (the Samurai row). The pips' cell in the
  rows built from `src/party.ts:437` on; `white-space: nowrap` or `flex: none` on it. Sure it is a fault, selector not found.
- **War Council: the word "Relics" tucks under the first socket's frame.** `src/keptRelics.css:29-31`; try
  `#party.pl #ptRelics .krRowName { margin-right: 4px; }`. Likely, small.
- **Castle header at 412**: "Shop" and "Trophies" reach their plates' right corner ornament since the plates' padding went from 7 to
  5 px (my fix for the title's wrap). Unsure; `.crUtilities .pbPlate` in `src/castleRemake.css`.
Older, in the note under "Seen and not acted on": the Overlook at 360 with a quest followed (the enemy's plate over the front
heroes); hero-rise plates over the result card; the Hero Field's crowded plea plates; "New quest in…" on the board's iron bands;
the skill sheet at 360 growing over the top bar (may be changed by the menu move). The king's seal under the Formation button is
the whole-run builder's.
For the words builder (passed on already): see my messages' lists; nothing of wording was changed here.

## How to run the tools

```bash
npm run web
FIXUI_OUT=out/fix-ui/<folder> timeout -k 5 290 node tools/fix-ui/walk-<area>.mjs <scene> <scene> --w 360   # 393, 412
python3 tools/fix-ui/sheet.py out/fix-ui/<folder>/_s.png --cols 4 a.png b.png c.png d.png                   # then look at it
```
`<area>` is `first`, `battle`, `pages`, `castle` or `words`; each file's head comment and `--list` name the scenes
(`walk-battle.mjs` has no `--list`: it runs everything; `walk-first.mjs --list` prints and never exits). `FIXUI_ROOT=<dir>` walks a
frozen copy of a build (copy `out/web` aside before rebuilding if helpers are walking). Pictures and `marks-*.tsv` land in
`FIXUI_OUT`. The marks are hints with many false alarms.

## Traps

- **The walks' clock is fixed in October 2026**, before the Daily's themes begin: a themed Daily's card was missed for hours.
  For date-bound screens use `open(w, h, kind, { fixed: false })`.
- **Two or three scenes a run**, one browser at a time; with helpers running, the machine's load reached 18 and Chromium died
  mid-walk. A script that never calls `finish()` hangs node for ever: always `timeout -k 5`.
- **`out/` is not in git**: the first pass's pictures and the helpers' reports (`out/fix-ui/*/report.md`) live only in this
  container. What matters from them is in the note and in this file.
- **`src/paintedButtons.css` is the last stylesheet** in `build.mjs`'s order, so late overrides went at its end; a rule elsewhere
  with the same weight loses to it. Several "more specific rule wins" faults were exactly this (Continue's padding, the plaques).
- **A relic's painted frame overhangs its icon's box** unless `relicIcon(..., { room: true })` is asked: three faults came from it.
- **A flex column's children shrink** unless told not to: squashed rows (the build drawer, the cart, the keep card's note). Look
  for it wherever a card's body is `overflow: hidden` or scrolls.
- **`.kgDecree` is `position: absolute`**: do not give it `position: relative` for a hit area (I did, and took it out).
- **I once gave the director a head with a known risk** (`69269fd3`: read letters and scrolls could run over at 360) and it was
  released as 0.796.0 before my correction arrived; `265a2545` (in 0.797.0) cured it. Say the risk in the same message as the head.
- Merge `origin/claude/rel-<number>` rather than main: same files, joined to the branches' history, far fewer clashes.
- The Nemesis War is switched off (`NEMESIS.on`), so its Council, duels, taunts and Muster cannot be walked; the Developer page in
  Settings is there on purpose (the director's word), whatever CLAUDE.md says.
