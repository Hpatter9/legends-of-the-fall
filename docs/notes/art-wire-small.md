# ART-WIRE-SMALL: eight landed art requests wired in

The owner's ChatGPT art for eight requests landed on `main` under `art-source/` (PRs #727 to #737). Each is cut by
`tools/art-wire-small/cut.py` (one function a piece: `python3 tools/art-wire-small/cut.py [piece ...]`), following its own prompt file in
`docs/notes/`, and wired in place of its stand-in. The traps and the field's creatures go through the importer LIVING-FIELDS left for
them (`tools/living-fields/import-art.py traps|life`), which needed no code change. Credits: `CREDITS.md`, "ART-WIRE-SMALL", and one
line in the in-app Credits' original-art entry. `docs/art-needed.md`: the eight rows are under Done, and two redo rows were added
(below).

| Request | Source | In the game | Wired |
| --- | --- | --- | --- |
| The tutorial's pointing hand (FS1) | `first-steps/coach-hand.png` | `src/art/ui/coach-hand.webp`, 96 x 96 | `.coHand`'s background in `firstSteps.css` in place of the CSS brass arrow, 46 x 46, the fingertip (the picture's bottom centre) on the spot; the drag and the point-up turns kept. `build.mjs` now also serves the `.webp` files kept in `src/art/ui` (`ui/coach-hand.webp`, in the service worker's list) |
| The sentry turret | `trait-perks/sentry_turret.png` | `src/art/units/summon_sentry.png` | The painting's two rows of 128 x 192 cut at the tripod's feet (128 x 172, its soft ground shadow mostly left out) and brought to three quarters: 96 x 129 cells, rows `deploy` (the unfolding), `attack` (row 2), `idle` (the unfolded pose and its steam), `hurt` (a flash and a jolt of the idle frame), `dead` (folding back into its crate). `units.ts` scale 0.55 to 0.36 (it stands as tall as before); its muzzle `[33, 53]` on attack frame 1 (`FOE_EMIT`, `anchors.json`, checked by `tools/emit-points/check.py`); `reachData.ts` and `idleBoxData.ts` made again by their tools |
| The ghost ship | `trait-perks/ghost_ship.png` | `src/art/ult-show/pirate-ghost-ship.webp`, `-fire.webp` | The two 512 x 512 frames trimmed to their shared box, 256 wide, in place of ROUND4-WIRE's ship; the Broadside's beat is unchanged |
| The crown mark | `trait-perks/crown_mark.png` | `src/art/fx/marks/crown.png` | The same two 64 x 64 frames, in place of the PixelLab crown |
| Burning ground | `fx/ground-fire-loop.png` | `src/art/fx/ground-fire.webp` | A fire wall that is not the king's (the Fire Wizard's Wall of Fire, a kit's fire wall) now burns low on its tile's ground (`Fx.groundFire`, on the tile's ground row, so it sorts under a fighter standing in it) in place of the tall `wall-fire` loop; still for reduced motion. The king's wall keeps its Blender loop. Data: `render/wiredStripRules.ts` (`GROUND_FIRE`) |
| Ilyra's guardian | `fx/ilyra-guardian.png` | `src/art/fx/ilyra-guardian.webp` | Death Denied's strike now also brings a guardian of light down behind each friend it holds (`Fx.guardianOver`, in the friend's own layer under the body, so the friend is seen in front of it), as the light reaches them; it holds the catching pose, then fades. Its frames 3 and 4 as painted sit off their cells' middles and the cells cut their left wings (a straight edge down the wing, a scrap of wing in the next cell); mirroring the whole side over gave the figure two heads, so they are left out and six frames play (`GUARDIAN`). Reduced motion: the catching pose only |
| The eight temperaments | `nemesis-depth/temperaments.png` | `src/art/nemesis-temper/<temper>.png`, 128 x 128 | `TEMPER_ICON` points at them (Old Hand is `veteran`); the PixelLab eight (`src/art/nemesis-traits/temper-*.png`) are removed |
| Sort, Filter, the pull tab | `ui/buttons/sort.png`, `filter.png`, `pack-tab.png`, `pack-tab-ready.png` | `src/art/ui/buttons/sort.webp`, `filter.webp` (96 x 96, cut as the painted kit's singles), `pack-tab.webp`, `pack-tab-ready.webp` (trimmed to their paint, 56 x 224) | The roster's Sort and Filter wear their own medallions (in place of `g-down` and `auto-pick`); the War Council's tab on the page's edge is its own painting, 28 x 112, lit when something is new, its word kept for the screen reader (`aria-label`); its twin on the drawer's edge keeps the plaque, its chevron pointing back. `PB_ICONS` names the four |
| Traps, hazards and props | `land-identity/traps.png` | `src/art/living-fields/traps.png`, `.json` | The importer's forty cells; `trapArt.ts` stands each on its tile and the stand-ins step aside |
| The field's creatures | `land-identity/life.png` | `src/art/living-fields/life.png`, `.json` | The importer's 48 frames (rabbit, crow, songbird, frog, fish, butterfly); `boardLife.ts` plays them |
| The lands' set pieces | `land-identity/lands.png` | `src/art/land-identity/lands.webp`, `render/landPiecesData.ts` | Rows 1 to 7 (84 pieces) packed into one atlas, bundled. A rim names one as `land:<name>` (`holdSprites.ts` loads it with the hold's sheet). `landRimRules.ts` `PICKS`: date palms in the oasis where the acacia and olive stood in, cacti, bones, dunes and a perched vulture on the dunes, wildflowers, hedgerows, a fence, haystacks, a windmill and sheep on the meadows, maples, birches, leaf piles and a stag in the autumn wood, headstones and crosses in the graveyard, columns, an ivied arch and a statue in the ruins and the temple, cherry trees, stone lanterns (lit), a torii and a fox in the shrine, a red war tent, a banner and a camp fire in the war camp, charred trees, lava vents and ash in the ashlands, cobwebbed pillars, candles and sarcophagi in the crypt, anvils, chains, a furnace and steam pipes in the forge, mangroves, moss-hung cypresses and cattails in the mire, young oaks, ferns, bluebells and a doe in the wood, frozen trees, drifts and icy boulders on the snows. Row 8 (the small creatures' frames) came back as specks and is not used; nor are the stalactites yet (they hang, and the cave walls have no place for them) |
| The stone golem | `licence-replace/golem_stone.png` | `src/art/units/golem_stone.png` | The same canvas and grid, so the file only; the sheet it replaces (batareya's poses, licence unconfirmed) is gone |

## Redo requests

Two pieces came back unusable in part, and have prompts and rows in `docs/art-needed.md`: sheet 3's row 8 (`land-identity-art-prompts.md`,
section 4) and Ilyra's guardian's frames 3 and 4 (`ilyra-art-prompts.md`, "Redo").

## Tests

`test/art-wire-small.test.ts`: the ground fire's and the guardian's frames and timing (`wiredStripRules.ts`), the sentry's rows, the
lands' pieces and their feet, the traps and creatures painted, the buttons and the hand wired, the temperaments' files. Changed with the
art: `land-identity` (a rim piece may be one of the lands' own, `land:`), `living-fields-traps` and `living-fields-life` (the atlases
were held empty until painted; now every cell the board asks for is in them), `emit-points` (the sentry's fallback reason).

## Samples

`docs/samples/art-wire-small/`: `contact.jpg` (every piece before, on `main` at 0.650.0, and after, at 393 x 852, with the after at
360 x 780 and 412 x 915 beside it) and one `pair-<n>.jpg` a piece. Made with `tools/art-wire-small/shots.mjs` (the hand, the sentry,
the crown, the ghost ship, the ground fire, Ilyra, the roster, the War Council, the golem), `tools/nemesis/shotsDepth.mjs` (the
Council) and `tools/living-fields/shots.mjs` (the lands), each run on a build of `main` (`ROOT=`) and on this branch;
`python3 -I tools/art-wire-small/sheet.py` joins them. The raw shots are not kept (about 136 MB).

What the shots showed, and what was done about it:

- **Ilyra's guardian** was drawn at first at 0.42, so small that it stood wholly behind the friend it held. It is now 1.4: the figure
  stands about a hero and a half tall, its wings out past the friend. In the real cast it comes as Death Denied's strike is at its
  brightest, so at the strike's peak it is faint under that light (row 4); drawn on its own mid-fight (the last picture in the row) it
  reads clearly. If it should stand out more, it could come in a little later, as the strike's light fades: the owner's call.
- **The War Council's pull tab is not on the page's edge on `main` either.** PARTY-LINE's rule that stands the page's pieces in its
  flow (`#party.pl > :not(#plGround):not(#ptSheet) { position: relative; }`, `partyLine.css`) takes the tab with it, so it lies below
  the page's foot. The painting is wired and draws (row 6b is the tab scrolled to); putting it back on the edge is PARTY-LINE's layout,
  not this change, and is left for the director.
- Fixed in the tools on the way: `tools/nemesis/shotsDepth.mjs` clicked a `#hmCouncil` the camp no longer has, did not wait for the
  game to load, and its save had no king (KING-FIRST stops at the king's choice); all three are mended.
