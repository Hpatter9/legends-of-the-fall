# KING-FIRST 8: the king's presence

The owner-approved design's sixth build phase (`docs/design/king-first.md`, section 7, items 3 to 5): the king seen on the field, on the camp
and at its moments. Looks only: nothing here changes a fight.

## The king on the field (`src/kingFieldRules.ts`, `src/render/kingField.ts`)

- **Where.** The king stands on a low dais in the middle of the board's near edge, a little under a tile behind the last of the heroes' rows
  (`kingSpot`, `KING_BACK`), off the board so it covers no tile; two standards (the camp's, `src/art/camp/standard.png`) stand at its corners.
  It is laid through the board's own frame, so a turned section of an army's road has the king behind its rows too, and at the height of the
  last row's ground. The king is a little taller than a hero (`KING_FIELD_H`).
- **When.** Through the deploy and the fight of an ordinary battle (and the moment of a win); not in a duel's ring, the Last Stand (which has
  its own king on the keep), the camp or the march between waves (`kingShown`). Settings, Gameplay, "King on the field" turns it off.
- **What it does.** The ruler's standing frames at ease; a spell cast (by hand from the fan, or the Decree) has the king play the ruler's
  *cast* frames for `POSE_MS` (`poseOf`, `kingFrame`). The ruler sheets' *command* frames are drawn seated on a throne, so the Decree plays
  the cast too. Reduced motion holds one frame of each.
- **Cost.** No loop of its own: the page's frame lays it and the tick's events (one hook after `fx.show`) start a cast. Four sprites and a small
  slab on the board's own stage, kept through a rebuild (`BoardView.keep`); the king's picture is changed only when its frame changes. The
  COOL-RUN caps hold it as they hold everything else.

## The camp's king badge (`src/kingBadgeRules.ts`, `src/kingBadge.ts`)

A round button in the camp's top row beside the crowns and stones: the ruler's head, the king's level on a pip at its foot, the skill points
to spend on a gold pip at its shoulder, and a soft glow while there are any (the glow pulses by opacity alone, so the compositor does it). A tap
opens the King page. It is written only where it changed, and kept in step as points are spent on the King page (`library.ts`'s save). The
King page's plate shows the same head in its arched window (it showed a crown glyph).

**The faces** (the owner's fix: "The king face doesn't show up well in either place on the menu. It's too far to the side and
semi-unreadable"): each ruler's face cut from their painting (`src/art/cine/ruler-<id>.webp`, the painted motion comics' full figure), a
square centred on the face itself (each found by eye, `FACES` in `tools/king-first/ruler_heads.py`), the face filling most of it with the
crown's top, at 160 pixels on a dark backdrop (`src/art/rulers/<id>-head.webp`, 6 to 10 KB each in game.js; `src/rulerHeads.ts`). On the
badge the face fills the whole round button (42 pixels; it was drawn at 22 by the camp's rule for a button's icon) inside a dark rim, and on
the plate it fills the arched window. `node tools/king-first/faces.mjs` shoots both for all ten rulers at 393 x 852 (the two sold in the
Shop as if bought) and checks the face fills the badge; the sheet is `docs/samples/king-first-8/faces-393.webp`. (The first cut, from the
pixel sheets, was too small and off to the side.) The plate's title sits inside its blue panel (it sat on the top border), sized to the
screen so the longest, "Gilded Necromancer · School of Death", fits its one line (a short phone's narrower plate drops "School of"),
and the level's line is written on the XP trough; the badge's points chip sits out on the rim, clear of the face.

## The king's moments (`src/kingMomentRules.ts`, `src/kingMoment.ts`)

A plate on the King First art's king's plate, near the top third of the screen: the ruler's head in its arch, the new level or the spell's
emblem in its round badge, the title and a line over its trough, gold rays turning behind. It rises in, stays 2.8 s (`MOMENT_MS`) and fades;
a tap clears it; several wait their turn. With reduced motion it only fades.

- **A level risen** after a wave: "King level 12 · A skill point to spend on the King page" (more than one level at once says how many
  points). It takes the place of the level-up's toast line.
- **A spell learnt for the first time** on the King page: "Rally learnt · In a battle slot: cast it in your next fight" (or "Put it in a
  battle slot..." when the slots are full). The spells that have had their moment are kept on the king's record (`KingRecord.shown`, read
  safely by `readKing`), so a respec and a learning again is quiet.

## Art

A stand-in until the art lands: the dais in flat colours. Its prompt is in `docs/notes/king-first-8-art-prompts.md` and its row in
`docs/art-needed.md`; the faces come from the rulers' paintings, so no new portraits are asked for. The attack cutscene of
the opening stays a placeholder, as agreed.

## Checks

- `test/king-first-8.test.ts`: the dais behind the last row; when the king is shown; the cast and the Decree's pose, the frames and reduced
  motion; the badge's words and every ruler's head; the level-up's moment; a spell's moment the first time only, kept through a save.
- `tools/king-first/shots8.mjs` at 393 x 852, 360 x 780 and 412 x 915: the king behind the rows at the deploy, casting in the fight; the
  camp's badge (head, level, points, nothing pushed off the top row), its tap opening the King page with the head on the plate; the learn
  moment; the level-up moment. Pictures in `docs/samples/king-first-8/`.
