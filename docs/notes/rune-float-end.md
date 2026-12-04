# RUNE-FLOAT-END: no rune drop outlives a run or draws over a card

The owner, on 0.714: "Runes show through the after battle menu and stay forever." In the picture, two rune stones (an Ember and a
Wellspring) are drawn over the Daily's end card, on a hero's row of THE COMPANY.

## The cause

A rune a fallen foe drops pops out, hangs where it fell, and is called up to the row of runes over the bar at the next deploy (RUNE-FLOAT
2: `RuneFloat.pop`, then `layOut`, which rises each new rune from where it hangs). That call-up was its only way off the page. The only
other exit was a two-minute belt (`DROP_WAIT_MS`). The drops were also drawn at `z-index: 58`, over every full-screen card: the run's end
card is 8, Settings 7, the home screen 4 and 6.

So any path where no deploy called a drop up left it painted over whatever came next, for two minutes:

- the run ending;
- a fight begun without the row laid;
- a row laid that did not take that rune (worn already, merged away, sold).

RUNE-FLOOR (0.714) made drops several times more common, so the owner met it. DROP-VIEW then moved such a drop off the wave's card, to just
under it, which on the end card is a hero's row.

A second way in: the page popped, as a drop, any rune that was new in the bag after the settle. Without a list of the wave's drops
(`Run.dropped`), a rune that came into the bag some other way would pop as a drop and hang with nowhere to rise to.

A normal Daily played to its end on the page (with and without the films) leaves nothing. The owner's exact path was not reproduced here,
but each way above leaves a drop hanging, and the fix closes them all.

## The fix

- **A run that ends:** no drop pops on its last settle (`popRunes`: `run.over`), and any still hanging goes. Each of these clears every drop
  and any rune held in the hand (`RuneFloat.dropAll`):
  - the end card (`showRunRecap`), whatever the mode, a victory, a defeat or a retreat;
  - the way home (`goHome`);
  - a new run (`startRun`).
- **A fight begun:** a drop never called up goes (`begin`).
- **A row laid without a drop's rune:** that drop fades out, where it would have risen (`layOut`).
- **Only the settle's own drops pop:** `dropsShown(run.dropped ?? [], …)`, never a rune that came into the bag another way.
- **The layer's order:** `.rfPop` is now at `z-index: 3`.
  - It is over the board and the bars.
  - It is under every full-screen card and sheet: the home screen (4, 6), the Summoning (5), Settings (7), the end card and the road's
    cards (8), the replay's summary (9) and the ornate menus (90 and up).
  - Over the wave's card it is kept clear by DROP-VIEW.
- **A drop that goes** fades out over 0.3 s (`.rfPop.gone`), or at once with reduced motion.

## The last fight

NO-LAST-RUNES still holds under RUNE-FLOOR. A test settles the Daily's tenth wave and an army's last: no rune is dropped and the bag is
unchanged. `test/rune-floor.test.ts` already pins the Trial's seventh and the Calamity's last map.

## Checks

- `test/rune-float-end.test.ts` (new):
  - a run that ends leaves no drop, by each way in above;
  - only the recorded drops pop;
  - the drop layer is under every full-screen card (their z-indices read from the stylesheets);
  - the last fight adds no rune.
- `node tools/rune-float-end/check.mjs` (new), on the real page, with the foes felled at a stroke:
  - a Daily's wave 9 won (its drop hangs), then wave 10: the end card is clean;
  - the owner's case: a drop still hanging as the run ends with no deploy between: the end card is clean;
  - an army's last wave: the end card is clean;
  - a drop hung over the wave's card (moved clear), the end card, Settings and the codex: each card shows over it.

  On the 0.714 build (`before-` shots), the owner's case shows:
  - the drop left hanging on the end card;
  - a drop over the end card, over Settings and over the codex.

  On this branch every check passes at 393x852, 360x780 and 412x915, with no page error. The shots are in `docs/samples/rune-float-end/`:
  `daily-end-<w>.jpg`, `cut-short-<w>.jpg` and `army-end-<w>.jpg`, and the `before-` ones at 393.
- The full `npm test`: 3812 pass, none failing. `npm run typecheck` and `npm run web` are clean.
