# The owner's zoom for regular combat (COMBAT-ZOOM)

The owner's ask: "i like this zoom level as the auto height for regular combat", with a phone shot (0.708, 393 wide) of a fight on the
crystal caverns: each tile's top about 15% of the screen's width (about 58 css px), six or seven tiles across, the fight a little below
the middle, the king's disc at the lower left.

## What camera it was

Measured on 0.711 (`node tools/combat-zoom/shots.mjs`, the golems' fourth wave on their crystal land, 393 x 852), the fight camera's
follow (`followView`, BATTLE-POLISH and BIGGER-BOARD) never held one zoom: it fitted the fighters in combat.

| Moment | Zoom (x the layout's scale 0.583) | A tile on the screen |
| --- | --- | --- |
| The deploy's close view | 1.45 | 54 px, 13.8% |
| The fight's first seconds, before the lines meet (everyone framed) | 1.06 to 1.18 | 40 to 44 px, 10 to 11% |
| The lines met (the hot fighters framed, up to its ceiling `FOLLOW_IN` 2.1) | 2.1 | 78 px, 20% |

The owner's 15% lies between them: the follow passing through it as it eases from the deploy's view, or a fight spread just wide enough
for the fit to land there. No zoom of its own held it.

## The change

`COMBAT.TILE` (`src/render/followCamRules.ts`, 0.154 of the safe rectangle's width, which is a little narrower than the screen) and
`combatZoom`: in a regular fight the follow holds that one zoom, a tile 14.8% of the screen's width on every phone (58 px at 393, 53
at 360, 61 at 412), within its old limits (the board's width, `FOLLOW_IN`). It no longer zooms to fit the fighters; it still looks at
their heat-weighted middle and is set down on the board as before (`seatView`), so it pans to the fight.

Left as they were: the deploy's view and the march (their own cameras); ultimates', Eidolons' and spells' framing (ULT-CAMERA), which
end by gliding back to the follow, so to this zoom; a duel, which keeps its own fit of the two and the crowd round the ring; the
player's pinch and pan, which the follow takes back to this zoom a few seconds after the last touch.

## The opening: wide until the lines meet

The director's follow-up: the opening must not lose the coming wave, a hero at the back or the king's disc. Until the lines meet (no
fighter in a fight or struck, `followFrame`'s own test) the follow may widen as far as the board's width to frame everyone
(`combatRange`: `[lo, z]`); once they meet it holds the combat zoom (`[z, z]`). The camera's zoom eases between them (`settle` and the
zoom's ease), so the tile grows from about a tenth of the width to 14.8% over a second or so, with no snap. The same for a boss wave and
the Calamity; a duel keeps its own fit.

## What it leaves off the screen

Logged each second through a wave (the golems' fourth) at the three widths (`shots.mjs` lists every fighter, and the king's disc,
outside the screen above the bench):

| Width | Opening (0.4 to 3.5 s) | The settle (4.5 s) | The fight (5.5 s on) |
| --- | --- | --- | --- |
| 393 | tile 10 to 11%; one iron golem off at 0.4 s, coming on under the top bar | 14.3%; a magma golem off | 14.8%; nothing off |
| 360 | tile 10 to 11%; nothing off | 14.3%; a magma golem off | 14.7%; nothing off |
| 412 | tile 10 to 11%; nothing off | 14.4%; a magma golem off | 14.8%; nothing off |

The king's disc is on the screen throughout at every width. The magma golem at 4.5 s is a straggler behind its line, not yet in the
fight, so the follow (which frames the fighters in the fight) leaves it for the second it takes to come up; the old follow lost it from
4.5 to 6.5 s at its closer zoom.

## Bosses and the Calamity

- **A boss wave** (the golems' 15th, the Forge Titan, 393): nothing off the screen at any second; the tile widens to a tenth at the start
  and settles to 14.8% by 4 s. Its first frames lean into a corner of the board under the HUD, on 0.711 as now: the boss wave's own
  camera, not this change, and left alone (the director's word).
- **The Calamity's board** (10 x 13): not measured in a fight; a Calamity fight is reached only through its hero pick and its map, and the
  page has no hook to start one. It runs the same follow: its layout's scale is set by its own board, and the combat zoom is worked from
  that scale, so its tiles are the same 14.8% of the screen and its fighters as large as an army's; the opening widens to the whole board
  as an army's does, so its coming waves, from further off, are framed until the lines meet.

## Checked

- `npm run typecheck`, `npm run web`, and `npm test -- follow-cam fight-cam camera ult-camera march-stays march deployCam fight-hud`
  (with `duel`, 100 pass; `follow-cam` has new tests for the zoom, a tile `COMBAT.TILE` of the room at each width, kept within the
  limits, held near and far while the follow pans, and for `combatRange`, wide until the lines meet).
- `node tools/combat-zoom/shots.mjs` (new; `--size`, `--army`, `--stage`, `--end`, `--at`, `--clip`, `--tag`; `ROOT=` for another
  build) on 0.711 (before) and this build (after) at 393 x 852, 360 x 780 and 412 x 915, no page errors:
  `docs/samples/combat-zoom/regular-<width>.webp` (4 s and 8 s into the golems' fourth wave, before and after). A clip of the wave at
  393 is on `claude/eidolon-clips` (`docs/samples/combat-zoom/combat-zoom-393.mp4`).
