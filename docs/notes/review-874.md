# REVIEW-874: the art consistency pass, reviewed

PR #874 (`art/consistency-pass-1`, unrequested) is merged into `claude/review-874` from main 0.738. It changes 109 files.

## What ran

- `npm run typecheck`: clean.
- `npm run web`: built.
- Related tests: `war-table foe-face talent twist rogue ui-standard store-credits spell-fan trophy board terrain`, 121 pass.
- Before and after shots at 393x852, main against the review branch, from a save with every tutorial seen: `node tools/review-874/shots.mjs` (`ROOT=` the build, `TAG=before|after`). The pictures are in `docs/samples/review-874/`:
  - `pair-*.jpg`: before on the left, after on the right;
  - `zoom-*.jpg`: close-ups of the same, before above after (`zoom-ruin.jpg` before and after side by side);
  - `icons-*.jpg`: every replaced icon, old beside new;
  - `foe-faces.jpg`: the 21 new faces, with three existing faces first;
  - `keeps.jpg`: the six keeps.

## The six parts

| Part | Verdict | Shots |
|---|---|---|
| War Table keeps (6 paintings, `warTableView.ts`) | **Keep** | `pair-wartable.jpg`, `keeps.jpg` |
| Terrain props and water, ice, lava (`boardView.ts`, `src/art/terrain`, `areas/common`) | **Keep, with the fix below** | `pair-road-undead.jpg`, `zoom-ruin.jpg`, `zoom-ruin-fixed.jpg`, `pair-fight-*.jpg`, `zoom-ice.jpg` |
| 21 foe faces (`foeFaceRules.ts`) | **Keep** | `foe-faces.jpg` |
| 36 talent icons | **Keep** (four small notes) | `icons-talent.jpg`, `pair-talents.jpg` |
| 14 twist and 9 rogue icons | **Keep** | `icons-twists.jpg`, `icons-rogue.jpg` |
| CSS (fonts, sockets, badges, panels) and CREDITS | **Keep** | `pair-spellbook.jpg`, `pair-spellfan.jpg`, `zoom-hud.jpg`, `zoom-fan.jpg` |

### War Table keeps

- The painted keep sits on the table in the same hand as the army pieces. The Blender render looked foreign there.
- The six stages grow cleanly, from a single tower to a great castle.
- One thing to know: the Castle tab still draws the Blender keep, so the same keep now has two looks, painted on the table and rendered in the Castle. CLAUDE.md calls the table's keep "the KEEP-MAP keep at the castle's stage". That line wants updating if this is kept.

### Terrain props, water, ice and lava

- **Bug, fixed here:** `src/render/boardView.ts` draws `art.walls` in a second place, the ruin scenery along an army's road (the undead's, the labyrinth's...). The PR halved the ruined-wall tiles but not this one, so the new 2x painted walls stood at twice their size (`zoom-ruin.jpg`). This branch adds `r.scale.set(0.5)` there (`zoom-ruin-fixed.jpg`), after which they are right.
- **What it's worth:**
  - That ruin scenery is the one visible win. It was black, blobby pixel shapes on the undead's road and is now painted ruin. Its warm, mossy stone is a little warm for the undead's cold slabs.
  - Everywhere else the change is barely seen. Every land shot (swamp water, snow ice, volcano lava, ruins and shrine props) looks the same before and after, because those lands draw their own painted floor and set pieces. The common tiles and props are only their fallback.
  - The planks are now smoothed, not pixel-crisp.

### Foe faces

- The 21 faces match the existing painted faces' style and frame.
- The Fox Witch's face (`yokaiWitch`) looks very like the Nine-Tails Fox's (`yokaiFox`). They are distinct images, but easy to mix up in the codex.

### Talent, twist and rogue icons

- A clear step up from the 16 px pixel icons, in the game's painted style.
- Most keep their meaning. Four in the talents changed object:
  - "extra": a plus with coins became an ornate cross, nearly the same as "cross";
  - "fang": became a horn;
  - "reach": outward arrows became a halberd;
  - "nova": a star became a swirling orb.
- The twists and rogue icons all read as before.
- **Cost:** the icons are bundled into `game.js` as data URLs, and `game.js` grows from 9.83 MB to 10.41 MB (+580 KB, about 6%). The 59 PNGs grow from about 29 KB to about 474 KB. Saving them as WebP would cut most of that.

### CSS and CREDITS

- **Spellbook:** every battle slot in the same round socket, and "Quartermaster" in full.
- **Spell fan:** costs in darker sapphire-and-brass badges. Still readable, a little less bright.
- **Fight HUD:** the bars' numbers in the body font, not the pixel font.
- **Deploy:** no raw scrollbar on the trait row.
- All in keeping with the ornate standard.
- CREDITS names each new set as original art made for this game.
- The PR's own note still describes an Equipment alcove change (`equipView.ts`), which no longer exists: 0.737 took the gear out, and the merge dropped it.

## Not shot

- The Calamity's map, where the rogue and twist icons are drawn: the old UI tool's Calamity scenes fail on main and on the PR alike (a tool fault).
- The trophy wall's card: a tutorial covers it, and its change is a small CSS restyle.

The icons are judged from the contact sheets.
