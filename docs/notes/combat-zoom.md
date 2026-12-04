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

## What it leaves off the screen

Measured each second through a wave at 393, 360 and 412 (`shots.mjs` logs every fighter, and the king's disc, outside the screen above
the bench):

- **Once the lines have met, nothing:** every foe, every hero and the king's disc stay on the screen at all three widths.
- **The first three to five seconds:** the foes coming in from the far side are off the top until they are about four tiles away (the
  view frames the middle of everyone, at a zoom that cannot hold both lines), and for the first second the archer at the back as well;
  at 360 the king's disc is off for a moment at the start. Before, the follow zoomed out to a tenth of the width to hold both lines.
  If the owner wants the coming wave seen, the follow could widen until the lines meet and then settle to this zoom (ask the owner).

## Bosses and the Calamity

- **A boss wave** (the golems' 15th, the Forge Titan): the same zoom holds it, the Titan and the five with him on the screen throughout
  once the lines meet. Its first frames lean into a corner of the board under the HUD, on 0.711 as now: the boss wave's own camera,
  not this change. Recommendation: the same zoom (a big boss reads at it, and a wider one gives back what the owner asked to lose).
- **The Calamity's board** (10 x 13, `BIGGER-BOARD`): the same tile size keeps its fighters as large as an army's; the board's extra rows
  only mean more of it off the screen, and the foes come from further, so its first seconds miss more of the coming wave. Recommendation:
  the same zoom, with the widen-until-the-lines-meet above if the owner wants the coming wave seen there.

## Checked

- `npm run typecheck`, `npm run web`, and `npm test -- follow-cam fight-cam camera ult-camera march-stays march deployCam fight-hud`
  (71 pass; `follow-cam` has a new test for the zoom: a tile `COMBAT.TILE` of the room at each width, kept within the limits, held
  near and far while the follow pans).
- `node tools/combat-zoom/shots.mjs` (new; `--size`, `--army`, `--stage`, `--end`, `--at`, `--clip`, `--tag`; `ROOT=` for another
  build) on 0.711 (before) and this build (after) at 393 x 852, 360 x 780 and 412 x 915, no page errors:
  `docs/samples/combat-zoom/regular-<width>.webp` (4 s and 8 s into the golems' fourth wave, before and after). A clip of the wave at
  393 is on `claude/eidolon-clips` (`docs/samples/combat-zoom/combat-zoom-393.mp4`).
