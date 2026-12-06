# RECYCLE-SPOT: a merge never ends in a recycle

The owner: "The recycle box is in a bad spot. I keep recycling people by accident trying to merge."

## Why merges ended on it

On the deploy screen a bench hero picked up showed the recycle zone (`#recycleZone`), where a hero let go is sold for gold.

- **Where it was.** It lay inside the bench's own box (`#benchWrap`): an absolute panel over its left 22%, as tall as the bench
  (75 to 87 px wide, 192 tall at the three phones). It sat over the bench's first column of cards. In the before shots it covers cards
  100, 101 and 105, the very match the held hero is aimed at among them. The match was hidden under it.
- **Its hit area.** Its whole rectangle, the full height of the bench area.
- **The merge's reach.** A bench match is found by the cards' own boxes and a small pad (`mergeDropTarget`, `CARD_PAD`). The board's
  heroes have the snap's generous reach and the lifted hero's feet (`snapTarget`, `HOLD_LIFT`), but those are not asked over the bench
  (`overBench`). So a merge always won while the finger was within a card's pad. A release a finger's width off the match, or below the
  row of cards, was over the zone with no match in reach, and it recycled. The held hero is drawn `HOLD_LIFT` above the finger, so the
  hero looked to be over its match while the finger was below it.
- **No question.** A one-star hero (most of the bench) recycled at once. Only a hero of two stars or more asked first (`#ask`).

The before shots show it: at every phone, the second Knight held over the first lights the match, and let go on the zone below the
cards it is gone, with no question.

## What changed

1. **The zone moved.** It is now a round medallion, 92 px across, in the board area's top-left corner, 12 px under the top bar
   (`zoneSpot`). It is far from the bench at the page's foot, and from every match there. It is out of the bench in the page too: its own
   element in the page, no longer inside `#benchWrap`.
   - It shows only while a bench hero is held, as before.
   - It is clearly marked: a crimson disc ringed in gold, with the recycle medallion, "Recycle" and the gold it pays (`src/recycleSpot.css`).
   - Held over it, it swells and glows. With reduced motion it glows without swelling.
   - It covers none of the bench's cards at any phone (the tool checks it).
2. **A merge always wins** (`dropOutcome`). If a match is within its snap's reach, the drop merges and never recycles, whatever else is
   under the finger, and the zone stays dark while it is so (`zoneHot`).
   - **Its hit area.** The zone's hit is its drawn circle and nothing more (`inZone`), with no reach beyond it.
   - **Finger, not hero.** It asks where the finger is, never the hero lifted over it.
   - **Board heroes.** A hero picked up from the board is never recycled by a drop, as before.
3. **Every recycle asks first** (`recycleAsks`), with the existing `#ask` card: "Recycle the ★ Knight for 15?", **Retain Hero** /
   **Recycle for Gold**. Before, only a hero of two stars or more asked. The code's own confirm was already there, so it now applies to
   every hero.

## Tests

`test/recycle-spot.test.ts` covers the rules and the page:

- the zone's place, in the page's top third at every phone;
- a drop near both a match and the zone merges, and the zone stays dark;
- a drop on the zone alone recycles, and that asks, at every rank;
- the hit is the circle only, its box's corner outside it;
- a hero from the board is never recycled;
- the zone is out of the bench, the drop asks the rules, and the one-star shortcut is gone.

The run `npm test -- recycle-spot thumb-hud merge deploy ui-standard bench` gave 72 pass, 0 fail. `npm run typecheck` and
`npm run web` pass.

## Shots (`node tools/recycle-spot/shots.mjs --tag before|after`)

The shots are in `docs/samples/recycle-spot/`, at 393x852, 360x780 and 412x915. Each is a real drag on a deploy screen with two one-star
Knights on the bench, the match first:

- held over the bench match (`held-match`);
- held over the zone (`held-zone`);
- let go there (`confirm`).

**Before**, built from main, let go on the zone below the cards: the Knight is recycled at once, with no question.

**After**, every check passes:

- the zone covers no bench card;
- over the match, the match is lit and the zone dark;
- over the zone, it lights;
- let go there, it asks and nothing is recycled until answered;
- "Retain Hero" keeps the hero;
- let go on the match, the two merge with no question;
- no sideways scroll and no page errors.

The drop near both a match and the zone cannot be laid on the page any more, since the zone is far from every match: the rules' test
covers it.

## Files

- `src/recycleSpotRules.ts`: the rules.
- `src/main.ts`: `dragMove` and `dragEnd` ask `zoneHot` and `dropOutcome`; `recycleDropped` asks `recycleAsks`; the zone is placed as a
  hero is picked up; `recycleZoneNow`.
- `src/index.html`: the zone moved out of `#benchWrap`.
- `src/recycleSpot.css`, in `build.mjs`'s list.
- `test/recycle-spot.test.ts`.
- `tools/recycle-spot/shots.mjs`.
