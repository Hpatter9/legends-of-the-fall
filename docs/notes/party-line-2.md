# PARTY-LINE 2: the War Council, second round

The owner's six asks on the party screen (`docs/notes/party-line.md` is the first round), and what was built. Pictures:
`docs/samples/party-line-2/contact-sheet.png` (before and after at 393x852, 360x780 and 412x915, a drag across the grid, and the ready
poses), the single shots beside it (`before-*`, `after-*`, `after-calm-full-393.png` with reduced motion, `poses-*`, `drag-*`).

## 1. The links say why

Each soft link on the bar is coloured by the trait it stands for, as before, and now carries its words once a trait: "Holy ×3" in a small
dark plate rimmed in that colour, over the middle link of the trait's chain (`linkLabels`), stepped up a line where two would overlap.
The footer's line adds the key whenever a link is drawn: "5 of 5 ready · Lines join heroes who share a trait" (`LINK_KEY`). Readable at
360 wide.

## 2. Ready poses

Once the party is set and "Ready!" has flashed, each hero holds a ready pose by the class on its card (`POSES`, `poseOf`), in a small loop:

| Class | Pose (the attack row's wind-up, held) | The loop |
| --- | --- | --- |
| Guardian, Fighter | the weapon readied (30% into the swing) | a glint flashes on the blade now and then |
| Shooter | the arrow drawn (half way) | a gleam at the arrow's head, breathing |
| Mage | a spell gathering (35%) | a charge swelling at the hands, motes drawn in |
| Support | holy light raised (35%) | a soft shaft of light and a halo over the head |

All of them breathe a pixel up and down (`poseBob`). Everything comes from the heroes' own battle sheets (the held frame) and light drawn
by code (`poseGlow`, `glowSpot`, `PartyLine.drawPose`), so no new art was needed and nothing was added to `docs/art-needed.md`. A party
opened already full stands in its poses at once (no flash: the beat is for the last hero picked). Taking a hero out drops the others back
to their idle. Reduced motion: the held frame and a steady light, no breath, no glint. The loop runs at the line's slow rate (twelve
frames a second, COOL-RUN), not the full rate.

## 3 and 4. A grid that slides, compact tiles

The list is a grid of compact tiles, three or four across with as many rows as the room holds (`gridShape`); the tiles stretch to fill
it. The pages stand side by side on a strip that follows a finger sideways and settles on a page (past a fifth of the page, or a flick:
`dragOffset`, `dragSettle`); the arrows and dots still turn it; nothing scrolls. A tile shows the portrait, the rank stars, the level and
the class sigil, with the weakness mark (▲/▼) and the chosen mark (◆, or a padlock for a quest's cast) in its corners.

**A call made:** a tap still adds or takes out the hero (the screen's main act), and the hero's detail is given on that tap in the hint
line ("Vuk · Fighter · Power 3,383 · ▲ the army is weak to them"); a hold opens the hero's full card, as before.

## 5. The Satchel and the Plan are gone

The pack's drawer, its pull tab, its one line of what was packed and all their code are deleted (`partyPack.ts`, `partyPackRules.ts`,
their CSS in `ornateMenus.css`, the painted pull tab `ui/buttons/pack-tab*.webp` and its cut in `tools/art-wire-small/cut.py`,
`Party.setOrders`, `Settings.planChosen`). The director's calls, for the owner:

- **The Satchel fills itself.** Every run carries the best remedies owned, the strongest first, within the satchel's room and one Elixir
  (`satchelFor`). A pick an older save remembers (`Meta.satchelPick`) is still read from the save but no longer used: with the drawer
  gone it could never be changed again.
- **The March orders are not chosen any more.** A march once any order is open takes the default orders for the party marching
  (`defaultPicks`: a plain march, the Chapel's Shielded Vigil, Far Sight's first road, the Master's Mark on the first hero). The orders'
  card (`openMarchOrders`) and rules (`marchCard.ts`) are kept but nothing opens the card; the owner said they don't add much, so they
  are not moved elsewhere.
- Tools updated: `tools/ui-consistency/shots.mjs` (the party-orders and march-orders scenes), `tools/heroes-filter/shots.mjs` (the
  satchel and plan scenes), `tools/gear-build/rune-shots.mjs` (the satchel shot), `tools/art-wire-small/shots.mjs` (the tab scene).
  Tests updated to the new requirement: `test/heroes-filter.test.ts` (the pack's tests become one that it is gone and the satchel fills
  itself), `test/remedies.test.ts` (the automatic satchel), `test/art-wire-small.test.ts` (no pull tab). No tutorial step pointed at
  the pack.

## 6. The whole screen

The grid takes whatever height is left between the tools and the pager, and its tiles stretch to fill it, so the screen is filled at
393x852, 360x780 and 412x915 with no dead band and nothing that scrolls (`tools/party-line/shots.mjs` checks for a scroll and a page
wider than the screen at each size).

## The director's three tweaks

1. **Bigger figures in the tiles.** A tile shows the hero's whole idle figure (`wholeFigure`) at a whole number of device pixels to an
   art pixel, the one nearest 70% of the tile's height that still fits the room the stars and level leave (`wholeScale`, `TILE_CHROME`).
   On a 3x phone (393x852, 360x780) that is about 70% and crisp. On a 2x screen the big sheets only have one step that fits, about half
   the tile; where even one step would not fit (a 1x screen), the figure is shrunk to fit rather than cut. The shots are taken at each
   phone's own density (`--dpr`: 3 for 393 and 360, 2.625 for 412).
2. **A taller bar, bigger heroes.** The stage is 128px (from 92), the heroes 70px tall (from 46, half as big again), the banner and the
   far host scaled with them, and the line spread a little wider (`LINE`). The room came from the grid: every phone now shows three rows
   of four (`gridShape`, three rows at most; 360x780 had two), and the Weak to / Resists line was tightened so it fits one line at 360.
3. **The plates lie low.** Each trait's plate lies between the two heroes it joins, at their feet, on one of two rows (the second just
   above the first, only where two would meet); the strongest come first, and one that finds no room is counted on the last plate drawn
   ("Arcane ×2 +1") (`layPlates`). The faces and "Ready!" stay clear.

The poses were filmed at 2x: at 3x the container's software renderer loses its graphics context mid-film (the game then reloads, by
design). That is the test machine, not the page.

## Checks

- `npm run typecheck`; `npm test -- party-line heroes-filter art-wire-small remedies ui-standard painted-buttons hero-sheet-glitch
  settings store-credits`; the full `npm test`; `npm run web`.
- `node tools/party-line/shots.mjs out/web docs/samples/party-line-2 --tag=after --poses` (and `--tag=before` on main's build,
  `--tag=after-calm --calm`): no page errors, nothing wider than the page, nothing scrolling, every hero poised after the beat, and a
  finger's drag turning the grid one page. `python3 tools/party-line/sheet2.py` lays out the contact sheet.
