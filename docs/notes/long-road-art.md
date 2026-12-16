# LONG-ROAD-ART: the owner's paintings for the Long Road, wired in

The owner's eight paintings for the Long Road (PR #900, branch `art/long-road`, the prompts in `long-road-art-prompts.md`) merged into
`claude/long-road-art` with their commit kept, cut and laid where the stand-ins were. Branch `claude/long-road-art`.

## What went where

`python3 tools/long-road/pack.py` cuts `art-source/long-road/` into `src/art/long-road/<name>.webp`; the build lists every file there as
`__ROAD_ART__`, copies it to `ui/long-road/` and adds it to the service worker's `FILES` (`build.mjs`), so all of it plays offline.

| Painting | Cut | Where it shows |
|---|---|---|
| `signpost.png` | `signpost` (cut to its edges, 148 px tall) | The Long Road's slot on the Battle Overlook (`home.ts`, `.cpRoadSign.painted`, drawn smooth), and the road page's "Start from stage …" row (`roadView.ts` `START_ICON`). New in `pack.py`. |
| `scroll.png` | `scroll` (1024 x 2048, opaque) | The road map's parchment, repeated up the road (`roadMapView.ts` `drawScroll`). Its top meets its bottom: the join's rows differ by 5.7 on average, as two rows inside it do (6.1). The painting has its own burnt edges, so the dark side bands the stand-in had are the stand-in's alone now. |
| `waystone.png` | `waystone-unlit`, `waystone-lit` | The map's waystones, unreached and reached. |
| `pins.png` | `pin-stage`, `pin-boss`, `pin-you` | The map's stage pins, mid-boss pins and the player's place. |
| `medals.png` | `medal-wayfarer`, `-roadwarden`, `-farstrider`, `-walker` | The marks won, over the road page's map (`markPictures`). |
| `achievement-medal.png` | `achievement-medal` (128 px tall) | The road's five achievements (`roadMedalUrl`). |
| `waystone-reached.png` | `waystone-arrival` (768 x 432, opaque) | Over the waystone's card as it pays (`roadView.ts` `showWaystone`, `.roadArrival`). New in `pack.py`. |
| `art-source/kept-relics/gravesong-glow.png` | `src/art/relics/gravesong-glow.webp` | Behind Gravesong in the Reliquary and its reveal. `python3 tools/long-road/gravesong-relic.py` already took the painted glow over the one it made, on the painting's own crop. |

`roadPicture` (`roadMapRules.ts`) gives the signpost's and the arrival's address once landed, null before, so the pixel sign still stands in
for a build without them. The row in `docs/art-needed.md` and its prompts are moved to its Done list: no request is open.

## Checks

At 393x852, 360x780 and 412x915:

- `node tools/long-road/map.mjs`: the map with the scroll, waystones and pins (`docs/samples/long-road-2/`).
- `node tools/long-road/overlook.mjs`: the Overlook with the signpost (`docs/samples/long-road-3/overlook-*`).
- `node tools/long-road/relic.mjs`: Gravesong's glow in the Reliquary and its reveal (`docs/samples/long-road-3/reliquary4-*`, `reveal-*`).
- `node tools/long-road/prizes.mjs`: the road page's medals and the waystone cards with the arrival scene (`docs/samples/long-road-4/`).
- `node tools/long-road/art.mjs` (new): the signpost close up and the Achievements page's road medals, lit and dim
  (`docs/samples/long-road-art/`). It fails unless the sign is the painting and has loaded, the road's five wear the painted medal (three lit),
  or on a page error.
