# RAVENS 2b: what the draw no longer reached, taken away; Starfall on the flight

The follow-up to RAVENS 2 (`docs/notes/ravens-2.md`). Since 0.775 a draw is the Rookery's flight, so the tarot cards, the summoner's
chamber and the summoning show were left in the tree with nothing reaching them. The director asked for them to go, with their sheets.

## Starfall, put back on the draw

Starfall is a paid cosmetic: "Starfall ravens", entitlement `starfall_summons`, chosen in Settings. It was drawn only by the tarot's card
backs and the chamber's reveal, so from 0.775 a buyer wearing it saw nothing on a draw. That was stage 2's miss. It now wears on the
flight, in its own art (`src/art/starfall/burst.webp`):
- its violet and gold burst goes off as the king's seal is pressed;
- the ravens glow violet and gold and fly with a trail of its stars;
- each reply lands with a burst;
- a hero who answers arrives in its burst, as the chamber's reveal had it.

It is looks only, as before, and reduced motion drops the bursts and the trail. `src/rookeryView.ts`, `src/earnedArrival.ts` and
`src/starfall.ts` hold it. The shop's line for it now reads "The ravens' stars and bursts in violet and gold".

`test/ravens-starfall.test.ts` holds that the flight reads the entitlement: Starfall is worn only while `starfall_summons` is held and
it is chosen, every burst on the flight and the arrival sits behind that one check, and the product no longer promises the cards.
`node tools/ravens/rookery.mjs` takes the shots with it off; `STARFALL=1 node tools/ravens/rookery.mjs` takes the shots with it worn (`docs/samples/ravens-2/*-starfall-*.jpg`). It fails if the
flight does not wear it or the seal has no burst.

## What went

- **The tarot and the chamber's reveal.** `src/summonTarot.ts` keeps only what is reached:
  - the token a hero's raven carries home (`heroToken`, now from `classSigilOrder.ts`);
  - the arrivals' queue (`queueReveal`, `revealUnseen`, `revealing`);
  - `warmReveal`, which now warms the arrival's own painting and walking sprite (`warmArrival` in `earnedArrival.ts`).

  Gone: `firstReveal`, the cards (`tarotFace`, `tarotBack`, `heroCard`, `pullInfo`), the reveal's stylesheet, and the `__tarot` hook.
- **The summoning show.** Gone: `src/summonFx.ts`, `src/render/summonFxData.ts`, its Blender sheets `src/art/fx/summon/`, their tool
  `tools/blender-fx/summon/`, and its place in the service worker's list (`build.mjs`).
- **The hall's own altar show.** `SummoningHall.play` was reached only by a tool hook. Gone with it: the charge, the beam, the coins, the
  heroes rising on the circle, the ribbon and cards, its skip pad, and its back-button rule. `src/hall.ts` went from 1043 to 413 lines and
  keeps the room at rest: the painting, its life, the breathing circle, its sparks and the braziers. The old flip cards' styles left in
  its stylesheet went too.
- **The card rules.**
  - `src/render/summonRules.ts` keeps `drawOrder`, the arrival's `SKIP_GUARD_MS` and `HERO_ONWARD_MS`, and `flipAllTimes` (the Relic
    Altar's).
  - `src/render/hallSpots.ts` keeps the room's floor plan.
  - `src/summonFlip.css` keeps the stage and the Skip button.
- **The sheets with nothing left to draw them:**
  - the arcana atlas (`src/art/tarot/arcana.png`);
  - the summoning dais (`src/art/first-hour/summon-dais.webp`);
  - the light pillar (`src/art/hall/fx_light-pillar.png`);
  - the reveal frame (`src/art/ui/summon-reveal-frame.png`, 2.1 MB);
  - the tarot frame (`src/art/ui/tarot-frame.png`);
  - Starfall's card back (`src/art/starfall/cardback.webp`; the shop's picture of the product is its own, in `src/art/treasury/`).

  Their credits came out of `CREDITS.md` and `credits-map.json`.
- **Tools whose whole work was the old show:** `tools/summon-show/`, `tools/summon-tarot/`, `tools/summon-flip/`,
  `tools/summon-smooth/strip.mjs` and `tools/summoner/arrival-check.mjs`.

  Older shot tools that only passed through a reveal on the way to something else still name it: `bench-titles`, `cosmetics/shots.mjs`,
  `natsu-fix`, `recap-*`, `jrpg-recap`, `art-wire-7` and `new-player/play.mjs`. They are left as they were, for the record of their own work.

## What it saves

Measured on `out/web` built from 0.775.0, before and after:

| | 0.775.0 | RAVENS 2b |
|---|---|---|
| The offline download (the service worker's files) | 372.15 MB, 3292 files | 369.81 MB, 3278 files (2.34 MB less) |
| `game.js` | 9.38 MB | 9.33 MB (50 KB less) |
| `out/web` in all | 393.02 MB | 390.53 MB (2.50 MB less) |

Most of it is the reveal frame (2.1 MB). The summoning show's sheets were about 105 KB, and the other pictures about 100 KB.

## Checks

- `npm run typecheck` is clean and `npm run web` builds.
- `node tools/credits-now/audit.mjs`: every asset file has a credit, and no rule is left covering nothing.
- `node tools/summon-smooth/measure.mjs --runs 2` (4x throttle, 393) gives the same as RAVENS 2's flight, so nothing was lost or gained:
  - a ten-raven draw: 95th-percentile frame 17 to 33 ms, its first frame 267 to 367 ms as the stage is laid;
  - the arrivals: 17 ms;
  - a single: 17 ms.

  With Starfall worn (`--starfall`): a ten-raven draw at 95th percentile 33 ms with its first frame at 300 ms, and a single at 17 ms. Its
  bursts cost nothing that shows.
- Tests:
  - the tests of what went are gone: `summon-fx`, `summon-skip`, the show and the totals in `summon-show`, the cards' fit and hints in
    `summon-flip`, the flourishes in `summon-smooth`, and the fan and the timeline in `scenes`;
  - those of what stays are kept: `drawOrder`, `flipAllTimes`, the stage, Skip, reduced motion and the reveal holder;
  - `calm-idles`, `art-wire-7` and `ui-standard` were told the hall, the dais and the tarot are gone.
