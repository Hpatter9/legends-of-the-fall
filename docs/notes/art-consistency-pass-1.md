# Art Consistency Pass 1 — UI Unification & Painted War Table Keeps

- **Branch:** `art/consistency-pass-1`
- **Scope:** Batch A (zero-new-art UI, typography and slot framing; its Equipment alcove change went with the gear in 0.737) and Batch B (six hand-painted 2D War Table Keep miniatures replacing the low-poly Blender keep-map renders on the War Table).

## Changes

### Batch A — UI & Typography Unification
- **Hero Equipment alcove:** dropped. The pass once put the hero's painted cutout in the Equipment panel's alcove (`equipView.ts`), but KEPT-RELICS 5 (0.737) deleted that panel with the rest of the gear, so the change did not survive the merge with main.
- **Spells Battle Slots & Passive Labels ([`src/kingPage.css`](../../src/kingPage.css)):** Framed `.kgSlot .spIcon` inside a consistent dark gilded circular socket so unframed icons match orb-framed spells; widened `.kgPassive` to `68px` (`max-width: 78px` on `.kgNodeName`) so longer labels such as "Quartermaster" fit cleanly.
- **Deploy & Combat HUD Polish ([`src/paintedDeployment.css`](../../src/paintedDeployment.css), [`src/spellFan.css`](../../src/spellFan.css), [`src/fightHud.css`](../../src/fightHud.css), [`src/unitInfo.css`](../../src/unitInfo.css), [`src/trophyWall.css`](../../src/trophyWall.css)):**
  - Hid the raw OS scrollbar on `#traits` while preserving horizontal touch scrolling.
  - Restyled `#spellBtn .sfMana` and `.sfNode .sfCost` from bright modern royal-blue pills to aged gothic sapphire-and-brass badges using `var(--body)`.
  - Replaced remaining `'Pixelify Sans'` and `'Press Start 2P'` font stragglers with `var(--body)` / `var(--display)` and updated `.fsCard` from pixel `ui/panel.png` to a smooth dark-slate brass-bordered surface.

### Batch B — Painted War Table Keep Miniatures (`src/art/war-table/keep-{0..5}.webp`)
- Generated six progressive hand-painted gothic stone keep miniatures (`keep-0.webp` through `keep-5.webp`, 340–436 × 440 px transparent RGBA WebP) matching the War Table's painted miniature style, lighting, and crimson-and-gold banners.
- Wired [`src/warTableView.ts`](../../src/warTableView.ts) to load `ui/war-table/keep-<stage>.webp` first (with fallback to `ui/keep-map/keep-<stage>.webp`). `build.mjs` automatically copies and caches all `src/art/war-table/*.webp` files in the offline service worker (`UI_FILES`).

## Checks Run
- `npm run typecheck` — passed.
- `npm run web` — passed (`out/web` built cleanly; `keep-{0..5}.webp` bundled and cached).
- `npm test -- ui-standard equip spell trophy` — 124/124 passed.
- `npm test -- war-table` — 10/10 passed.
- `npm test -- store-credits` — 6/6 passed.
- Live upright phone browser verification (`393×852`, `http://127.0.0.1:8766`) — passed with 0 page/console errors across War Table (new painted Keep), Spells (unified battle-slot sockets & full "Quartermaster" label), Deploy (raw scrollbar removed), and Combat HUD (sapphire-and-brass mana pills & smooth body typography).

---

## Pass 2 — Painted Battlefield Terrain, Liquid Tiles & 13 Foe Portraits

### Batch D1 — Battlefield Terrain Props & Liquid/Ice/Lava Tiles
- Replaced the 6 legacy pixel-pack terrain props (`src/art/terrain/barrel.png`, `wall1.png`, `wall2.png`, `wall3.png`, `crystal.png`, `planks.png`) and 3 liquid/ice tiles (`src/art/areas/common/water.png`, `ice.png`, `lava.png`) with hand-painted dark-gothic assets (`2×` crisp prop cutouts + `128×128` seamless painted tile surfaces).
- Updated [`src/render/boardView.ts`](../../src/render/boardView.ts) to scale the `2×` fallback props at `0.5×` (preserving exact world footprints) and keep smooth sampling enabled on painted bridge planks.

### Batch C1a — 13 Missing Painted Foe Portraits (`src/art/foe-faces/`)
- Painted and sliced 13 `192×192` WebP foe portraits (`boneVolley`, `forestBoss2`, `gorgon1`, `gorgon2`, `gorgon3`, `minotaur2`, `minotaur3`, `orcArcher`, `orcBrute`, `satyr2`, `satyr3`, `wolfBlack`, `wolfRed`) and registered them in [`src/foeFaceRules.ts`](../../src/foeFaceRules.ts) (`FACE_ONLY_FOES`: faces with no cine painting, kept apart from `PAINTED_FOES`, whose cine paintings the films and the boss intro card show), raising painted foe portrait coverage from `26/47` (`55%`) to `39/47` (`83%`). `build.mjs` automatically copies and caches all `src/art/foe-faces/*.webp` files for offline play.

### Remaining Queue (paused at image-generation rolling quota; ~24m cooldown)
- **Batch C1b (8 remaining foe faces):** `demon`, `ironGolem`, `crystalGolem`, `magmaGolem`, `yokaiWitch`, `yokaiCrow`, `yokaiSeer`, `yokaiMonk` (2 more 2×2 sheets → `47/47` / 100% painted foe portrait coverage).
- **Batch D2 (legacy pixel UI icons):** `src/art/rogue/` (9), `src/art/twists/` (14), and `src/art/talent/` (36).
- **Batch C2 (remaining `1×` foe battle sprite sheets):** 25 sheets (starting with `gorgon_1-3`, `minotaur_1-3`, `kitsune`/`yokai_*`, `golem_crystal/forge/sapphire`).

---

## Pass 3 — 100% Painted Foe Portraits & 59 Painted UI Icons

### Batch C1b — Final 8 Painted Foe Portraits (`src/art/foe-faces/`)
- Painted and sliced the final 8 `192×192` WebP foe portraits (`crystalGolem`, `demon`, `ironGolem`, `magmaGolem`, `yokaiCrow`, `yokaiMonk`, `yokaiSeer`, `yokaiWitch`) and registered them in [`src/foeFaceRules.ts`](../../src/foeFaceRules.ts) (`FACE_ONLY_FOES`: faces with no cine painting, kept apart from `PAINTED_FOES`, whose cine paintings the films and the boss intro card show), reaching **47/47 (100%)** painted foe portrait coverage across every foe in the game.

### Batch D2 — Replaced Legacy 16×16 / 32×32 Pixel Icons (`rogue/`, `twists/`, `talent/`)
- Replaced all **9** `src/art/rogue/*.png`, all **14** `src/art/twists/*.png`, and all **36** `src/art/talent/*.png` icons with `64×64` transparent hand-painted dark-gothic icons, saved as WebP at quality 90 (REVIEW-874: inlined in `game.js`, the 59 come to 180 KB, not the PNGs' 474 KB).
- Updated [`src/talents.css`](../../src/talents.css), [`src/twists.css`](../../src/twists.css), and [`src/rogue.css`](../../src/rogue.css) to use `image-rendering: auto` on those icons so the painted detail renders smoothly.
