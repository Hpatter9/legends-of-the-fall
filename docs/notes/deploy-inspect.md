# DEPLOY-INSPECT: a hero's stats, moves and runes on the deploy screen

The owner: "should be able to click on an already placed hero to see their stats and moves and runes while in the placing heroes phase".

## What a tap did before

On the deploy screen, a tap on a placed hero *chose* it: its matches lit for THUMB-HUD's tap to merge, and the next tap put it on a free
tile or merged it. A second tap on the same hero sent it back to the bench. A tap on a bench card chose it the same way, and a card ready to
merge merged on a tap (MERGE-MARK). A finger resting on any unit for 400 ms opened UNIT-INFO's card. A press on a stone circling a hero
dragged the rune, and a tap on one opened the hero's Rune sockets card (RUNE-FLOAT).

## What it does now

- **A tap on a hero opens its stats.** This is a press and release that never travels the drag's 8 px (`DRAG_PX`, `pastDrag` in
  `heroLiveRules.ts`, which the page's pointer code now reads in place of its own number). It works on a placed hero and on a bench card,
  and it is the same choosing as before, so everything that followed a choice still follows it:
  - a tap on a free tile still puts the hero there;
  - a tap on a lit match still merges.

  Either one closes the panel.
- **The panel** is HERO-LIVE-STATS's own `HeroLivePanel`, read through `deployOf`. That is `liveOf` with no fight:
  - **no tally and no ▲/▼:** there is no fight's start to measure against;
  - **the ultimate:** its ring empty, saying "Ult", or "Ult at Lv 30" while locked;
  - **in the tally's place:**
    - the hero's **Power**, as its card reads it (`powerOf` with the hero's boost);
    - its **Moves**: each skill (a locked one dimmed, with "Opens at Lv 10/20"), its ultimate ("Opens at Lv 30"), its passive, an awakened hero's second passive, and each trait with how many on the board share it and the tier that makes (`movesOf`);
    - its **Runes**: each stone in its level's frame, its name and what it gives (`runesOf`).

  The fight panel shows no gear or talents of its own, so neither does this one: both are already in the numbers.
- **Where it sits:** in the place of the traits, relics and bench, above the buttons. It takes their height, so the board above does not move,
  and it scrolls inside itself, as it does mid-fight.
- **Closing it:** "‹ Back", a tap on the same hero, or a tap on the empty board. The chosen hero wears HERO-LIVE-STATS's ring and chevron.
- **A bench hero** is read from a unit made on a copy of the battle (`addUnit` on `{ ...b, units: [...b.units] }`), so the battle never
  changes. Its runes are worn by kind, as the run keeps them.
- **A drag** still moves, merges, sends a hero back or sells a card. The panel shuts while a hero is held (`deployShown`), and the drop
  lets the choice go.

## Trades (for the director)

- **A second tap on a placed hero now closes its stats.** It used to send the hero back to the bench. A drag to the bench, or a flick down
  towards it, still does.
- **While the panel is open the bench is hidden.** So a tap merge between two bench cards waits until it is closed with "‹ Back". A tap
  merge onto a match on the board still works.
- **A bench card ready to merge still merges on a tap** (MERGE-MARK). To read that hero, tap its twin on the board, or merge first.
- **A tap on a stone circling a hero opens that hero's stats** (the director's call on the fourth trade). The panel lists its runes; RUNE-FLOAT
  hands the tap to the page (`tapWorn`), and a drag of a stone still takes the rune off, onto another hero or onto a rune. The Rune sockets
  card (each rune with "Tap to take it off") is still a tap away: **Sockets** on the panel's Runes heading, for a hero on the field while
  runes can change.

## Checks

- `test/deploy-inspect.test.ts` (new) covers:
  - the tap-versus-drag rule, and that the page reads it;
  - which hero shows when;
  - the deploy view of `liveOf`: no tally, no marks, ultimate yet to fill, power, moves, runes;
  - a level 1 hero's locked moves;
  - the traits' counts;
  - a tap on a worn stone handed to the page, and the Sockets button;
  - a bench hero read from a copy, with the battle unchanged;
  - the page's wiring.
- `npm test -- deploy-inspect hero-live thumb-hud merge-drop rune-float ui-standard`: 80 pass.
- `npm run typecheck`, `npm run web`.
- `node tools/deploy-inspect/shots.mjs` (new), at 393x852, 360x780 and 412x915. Its shots are in `docs/samples/deploy-inspect/`:
  - `runes` (the knight wearing two runes) and `runes-scrolled` (its moves and runes);
  - `locked` (a level 1 samurai: skills 2 and 3 and its ultimate locked);
  - `bench` (a bench card's hero);
  - `sockets` (the knight's Rune sockets card, opened from the panel's Runes heading).

  It checks the panel:
  - opens on a tap, in the bench's place above the buttons, with the board unmoved;
  - shows "‹ Back", no tally and no marks, the two runes and the moves;
  - lights the ring on the hero, and moves to another hero on a tap;
  - opens for a tap on a stone circling the hero (not the sockets card), and its Sockets opens the sockets card.

  It checks the closing: the same hero again (which stays on its tile), "‹ Back", and the empty board. It checks that a drag still moves a
  hero with the panel shut through it, that nothing scrolls sideways, and that there are no page errors.
- `CLIP=1 SIZES=393 OUT=docs/samples/deploy-inspect/clip node tools/deploy-inspect/shots.mjs` films the same walk at 393:
  tap to inspect, close, then drag to move (`clip/deploy-inspect-393.mp4`).
