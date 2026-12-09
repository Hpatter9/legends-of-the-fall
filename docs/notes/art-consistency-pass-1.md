# Art Consistency Pass 1 — UI Unification & Painted War Table Keeps

- **Branch:** `art/consistency-pass-1`
- **Scope:** Batch A (zero-new-art UI, typography, slot framing, and Equipment alcove unification) and Batch B (six hand-painted 2D War Table Keep miniatures replacing the low-poly Blender keep-map renders on the War Table).

## Changes

### Batch A — UI, Typography & Equipment Alcove Unification
- **Hero Equipment alcove ([`src/equipView.ts`](../../src/equipView.ts), [`src/equip.css`](../../src/equip.css)):** Replaced the pixel battle sprite (`portrait(UNITS[kind].sheet, 96)`) inside the gothic stone alcove with the hero's full-body painted cutout (`heroArtwork(kind, false, awakenedOf(meta, kind))`) styled with smooth scaling and a soft drop shadow.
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
- Live upright phone browser verification (`393×852`, `http://127.0.0.1:8766`) — passed with 0 page/console errors across War Table (new painted Keep), Hero Equipment (painted cutout alcove), Spells (unified battle-slot sockets & full "Quartermaster" label), Deploy (raw scrollbar removed), and Combat HUD (sapphire-and-brass mana pills & smooth body typography).
