# The bench cards' merge marks (MERGE-MARK)

The owner didn't like the "Merge" button sitting across a hero's face on the bench cards. They asked for it to be removed, and for a
merge to be made just as obvious without covering the portrait. This replaces THUMB-HUD's Merge pill ([thumb-hud.md](thumb-hud.md)) on
the bench cards only. The Merge on a hero's own page stays.

## What a ready card shows

A card whose hero has a match ready (`mergeReady`: on the bench, or standing on the field) shows three marks. A card with no merge shows
none of them.

- **A rising-star badge** in the card's top corner, on the frame and off the face. It is a small gold orb with a gold star and a green up
  chevron, from the ART-SWEEP icons `pip`, `star` and `up`.
  - Its tap area is a thumb's size, larger than it looks.
  - It pulses gently.
- **A soft gold rim** that breathes. Every ready card breathes in step, whenever it was drawn, so a pair reads at a glance: each rim's
  animation is set back to the page's one clock (`inStep`).
- **Gold sparkles** rising slowly from the card's foot.

## A tap merges

A tap on the badge, or on the card, merges the pair (`tapMerge`):
1. the match's rim flares;
2. a thread of gold light runs from the tapped card to the match, to its card or to where it stands on the board (`threadOf`, 0.36 s);
3. the merge plays as Auto merge's would. The fielded hero, or the older one, is the one that stays.

There is no tap merge after a drag, in a fight, or under Auto. Dragging one card onto its match works as before, with its snap and its
"Merge → ★★" preview.

**A change to note:** before, a tap on a card whose match was ready chose it, and a second tap on the match merged them. Now the first tap
merges. A card with no match is chosen by a tap as before. `tools/thumb-hud/shots.mjs` checks the new tap.

**Reduced motion:** a still rim and badge; no pulse, no sparkles and no thread (the merge happens at once).

## Files

- `src/mergeMarkRules.ts`, pure: `RIM_MS`, `inStep`, `readyIds`, `tapMerge`, `threadOf`.
- `src/mergeMark.ts`, the look: `markReady` and `playMergeThread`.
- `src/mergeMark.css`, the badge, the rim, the sparkles, the flare and the thread.

In `main.ts`, `tapMerge` replaced `mergeButton`. THUMB-HUD's pill rules in `easyMerge.css` are gone.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- merge thumb-hud art-sweep ui-standard`: 48 pass. `test/merge-mark.test.ts` holds:
  - only a ready pair's cards are marked;
  - every rim breathes in step;
  - when a tap merges, and when it does not;
  - the thread's run;
  - the old button gone, the badge's corner and icons, and reduced motion.
- `node tools/merge-mark/shots.mjs` runs at 393, 360 and 412, and with `REDUCED=1 TAG=still-` at 393. It photographs:
  - no merge ready;
  - one pair;
  - two pairs (one of them a bench hero whose match is on the field);
  - the tap's thread mid-play;
  - the merged pair.

  It checks:
  - the right cards wear the badge and the rim, and the others none;
  - the badge is in the card's top corner, off the face;
  - there is no Merge button across a face;
  - a tap shows the thread and the flare, then merges;
  - no sideways scroll and no page errors.

  The photographs are in [docs/samples/merge-mark/](../samples/merge-mark/).
- `node tools/thumb-hud/shots.mjs` passes every check, with its tap-to-merge steps updated.
- `node tools/merge-mark/clip.mjs` is the owner's clip, committed on `claude/merge-clips`:
  1. two pairs, the badges and rims breathing in step;
  2. a tap on a card, the thread and the merge;
  3. a tap on a badge whose match is on the field, the thread running to the board.
