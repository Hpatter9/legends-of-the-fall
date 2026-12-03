# EIDOLON-HORN: the War Horn chooses its Eidolon

The owner wanted the War Horn to choose which Eidolon answers, the way the king's spell fan chooses a spell (THUMB-HUD, `docs/notes/thumb-hud.md`; KING-FIRST 6, `docs/notes/king-first-6.md`).

## How it plays

1. Tap the full horn in a fight. The fight is held on the page's clock, the same way Settings' "Pause while aiming" holds it for a spell. It goes through `EidolonCall.holds`, which the fight loop already asks, so the sim's speed is never written. The screen dims, and the horn glides from its corner to the middle of the screen.
2. The bound Eidolons burst out of the horn in a ring. Each node is a portrait in a gilt ring, with the Eidolon's name and one line of what it does (`NODE_LINES`). The Eidolon builder keeps those lines with the calls' effects. The fan offers only the bound Eidolons (`Meta.eidolons.bound`), in the game's order. With one bound, it is still a fan, of one node.
3. A node that cannot answer is greyed, with its reason in place of its line. The one case today is the Eidolon whose own trial is being fought ("This is its own trial"; `main.ts` passes the trial's chain to `arm`).
4. Tap a node to pick it. The node flares in its element's colour, the others step back, the horn sounds and the fan closes. That Eidolon's call then plays as before, aimed as before.
5. Tap anywhere else, or the horn itself, to put the fan away. The fight goes on and the horn stays full.
6. The first blow's confirm still comes once, after the pick.

The fan is a HUD piece like the spell fan: `src/hornFan.ts` and `src/hornFan.css`. It is not a card, so it does not use the ornate menu. Its rules are pure, in `src/hornFanRules.ts`: the ring (`ringLayout`), the glide's end (`glideTo`), the nodes and the default (`fanNodes`, `defaultPick`), and the timings.

With reduced motion there is no glide, burst or breathing: the fan is simply there. A pick's flare is a brief brighten.

## The old choice at the camp

The Eidolon chosen at the camp (`Meta.eidolons.chosen`) is kept as the default node. It is lit first, and the horn's card at the camp and the Pact Gallery still set it. Nothing in the save changed.

Auto never blew the horn, and still does not: only a tap calls an Eidolon (`autoCast.ts`). So "Auto picks for the player" has nothing to do. If Auto is ever given the horn, `defaultPick` is the pick it would make.

## The sim

`armEidolon` now takes the bound Eidolons as `may`. The fight is armed with the chosen one as before, plus the others as `may`. `orderEidolon` accepts any of them (`mayAnswer`).

The order and the log already named the Eidolon. `applyOrders` now hands that id to `strikeEidolon`, which makes it the one that answers, so a replay of the log calls the same Eidolon. The rest is unchanged:

- A fight armed but never called plays exactly as before.
- Picking the chosen one plays exactly as the one-Eidolon horn did.
- Calls are still once a fight.

`test/eidolon-horn.test.ts` covers the order, the log, the replay, the refusals, the nodes, the default and the ring at the three phones.

## Its pictures (EIDOLON-SMOOTH)

Any bound Eidolon can now answer, so the warming in `eidolonCall.ts` is kept per Eidolon (`warmDueOf`):

- **As a board is first seen:** the chosen Eidolon is warmed in full as before. Every other bound one's portrait is fetched (`nodeSheet`, 6 to 14 kB each). The fan's nodes lay those fetched pictures as they are. A new picture of the same file waited behind the sheets the fan's opening fetched, and showed black for its first second.
- **Once the fan's burst has played (`WARM_AFTER_MS`):** each node's sheets are fetched and decoded, off the page's thread.
- **On a pick:** the work that costs the page's own thread is done for the picked Eidolon only, while the fight is held under the dimmed screen. That work is the glows under its strips, the ground's sheets and the stand-in's scaled painting. Doing it for all five others as the fan opened held one frame for 3 to 5 seconds on a throttled phone. If it is not done after 60 ms, the horn's flourish swells until it is, or for `READY_WAIT_MS` at most, and then the call plays.

### Measured

`BOUND=all [CHOSEN=gorm] node tools/eidolon-smooth/measure.mjs --picks askel,nivra` measures main's build against this one. It runs on a 4x throttled software renderer at 393x852, with all six bound. Its deploy window and its pick from the fan are new.

| Case | Deploy screen | Call: worst frame | Call: longest task |
| --- | --- | --- | --- |
| Main | worst frames 233–383 ms; p95 117–167 ms | 433–450 ms | 435–445 ms |
| This branch, the default picked | worst frames 350–467 ms; p95 133–167 ms | 400–417 ms | 393–418 ms |
| This branch, another picked | (as above) | one gap of 1.0–1.3 s behind the flourish | 373–429 ms |

The deploy screen is within the run-to-run spread. With the default picked, the call is as main's. With another Eidolon picked, its page work runs behind the flourish, under the dimmed screen with the fight held. Main could not call a second Eidolon at all.

## Checks

- `node tools/eidolon-horn/shots.mjs` takes the shots in `docs/samples/eidolon-horn/` at 393x852, 360x780 and 412x915:
  - the fan with one bound and with all six;
  - a pick flaring;
  - a cancel.

  It also checks, in a real fight:
  - every portrait is drawn as the fan opens;
  - the fight is held while the fan is up and goes on after a cancel;
  - the horn stays full after a cancel;
  - no two nodes overlap, and none leaves the screen;
  - the pick is the call that is ordered and logged.

  `--reduced` takes the reduced-motion shots, and `--clip` makes the owner's MP4 (on `claude/eidolon-horn-clips`).
- `tools/eidolon-smooth/measure.mjs` picks the measured Eidolon from the fan.
