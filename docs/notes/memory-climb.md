# MEMORY-CLIMB: what a long session keeps in graphics memory

PAINTED-MAGIC's probe found graphics memory climbing about 20 MB a fight on main. The owner asked for it found and fixed.

## How it was measured

`tools/memory-climb/climb.mjs` plays many fights in a row on a 393x852 page, CPU x4, with the Auto switches on. After each fight it
counts what the renderer holds on the graphics card: MB at four bytes a pixel, as FREEZE-FIX's soak counts it. It lists every texture
by what it is (a picture's file, a canvas, a decoded bitmap, a render target), with the page's canvases and the JS heap. It has three
modes:

- **same:** a new run each fight, the same party and army, and a trip to the camp and back between runs;
- **varied:** a new run each fight with a new party and army each time, the camp trip too;
- **waves:** one run's waves one after another, as a player goes on from the result.

## What grows, and what levels off

Before (0.764.0), MB after each fight:

| mode | MB after each fight |
|---|---|
| same | 105 132 150 152 152 153 154 149 156 157 162 168 169 170 172 168 |
| varied | 148 199 254 298 307 316 333 335 325 378 388 398 400 422 429 433 |
| waves | 257 265 266 268 269 269 270 269 270 271 271 272 273 274 278 279 |

Split by what holds it:

- **The board's baked sections: a leak, fixed.** A section of the road behind is made into one picture (a render target of about
  450x350, about 0.8 MB). Up to twenty are kept (`BAKED_MAX`, a long map being fifteen). A new run's road has boards of its own, so
  the last run's pictures were never shown again, yet stayed until the cap pushed them out. In the same mode they grew from 14 targets
  (1 MB) to 52 (15 MB) over sixteen fights, the only part still growing.
- **The kept sheets: by design, bounded.** These are the royal spell atlases (1536 wide, about 92 MB), drawn by every hero's painted
  ultimate as well as the king's spells, and the Blender effect sheets (about 2045 wide, about 68 MB). WAVE-DELAY keeps them ready
  (`texReady.ts`), handing one to the graphics card on each quiet frame outside a fight, and holds them while the board is up. They
  reach the card as the session gives them quiet frames: all by the first fight of a run of waves, over ten or more fights of fresh
  runs. They stop at the set's own size, 16 or 17 sheets, about 157 MB. That ceiling is the step in the same mode's curve after the fix
  (fights 11 and 12), and the varied mode's slower climb.
- **The fighters' sheets: bounded by Pixi's collector.** A new party and army bring their sheets (a hi-res foe sheet is up to 9 MB).
  Pixi unloads any texture not drawn for a minute (`gcMaxUnusedTime`, 60 s), and EIDOLON-SMOOTH's `keepGroup` lets a past fight's
  fighters go. In the varied mode they level off at about 150 to 167 MB from the fifth fight.
- **Steady, or levelling off:** the painted columns (canvases, capped by `COLUMN_ROOM` at 16 MB), the page's canvases (22, 8 MB), Pixi's
  pooled scratch targets (power-of-two sizes, barely moving) and the sheets loaded by file.
- **Not memory at all:** the "textures" count. Pixi leaves a null in its hash for each texture it unloads
  (`GCManagedHash.remove`), so `managedTextures`' length grows by about 550 a fight while the real textures stay at 600 to 750. FREEZE-FIX's
  soak counts that length; read its "textures" figure with that in mind.

## The fix

`bakedToDrop` in `render/boardWarmRules.ts` (pure), applied in `BoardView.setScenery`:

- **When a road is set**, every baked section not on it is let go, its picture destroyed on the graphics card too.
- **Within a run**, every baked section stays on the road behind (sections 0 to the host), so none goes.
- **An empty road** (no long map: the camp, a quest battle) lets nothing go, so a run left for the camp and come back to finds its
  pictures still there and nothing is baked again.
- `BAKED_MAX` stays behind it.

`test/memory-climb.test.ts` holds the rule.

The kept sheets are left as they are. They are what keeps a wave's first frames smooth (WAVE-DELAY), and the spell atlases are drawn by
the heroes' ultimates, not only by the king's spells. Keeping only a party's own would lower the ceiling, at the cost of a sheet's first
use in a fight being uploaded there; it is a trade for the owner, not part of this fix.

## After

| mode | MB after each fight |
|---|---|
| same | 107 134 148 148 148 148 152 152 158 163 202 226 226 226 229 225 |
| waves | 257 265 266 268 268 269 270 269 270 270 271 272 273 274 278 269 |
| varied (30 fights) | 148 198 253 293 303 285 260 286 299 313 322 336 322 354 354 364 346 357 329 348 354 365 362 353 368 388 370 405 407 413 |

- **Baked sections:** the same mode now holds 1 to 3 baked sections (about 2 MB) where it held 52 (15 MB). In the waves mode they grow
  through the run's road (16 at fight 15) and drop to 3 as a new run begins (fight 16).
- **The same mode's step at fights 11 and 12** is the kept sheets reaching the card (bitmaps 9 to 14). Flat at about 226 MB after.
- **The waves mode** is flat from its second fight, all the kept sheets up.
- **The varied mode** settles round 330 to 365 MB from about its fourteenth fight. Its last step (fights 26 to 28) is the kept set's
  last two Blender sheets reaching the card (bitmaps 15 to 17, +26 MB), the same 17 sheets and 161 MB as before the fix and the waves
  mode. Once they are up, the varied mode sits at about 410 MB: the kept set 161, fighters 130 to 170 (no trend), sheets by file about 55,
  canvases 28, baked sections 4. Before, the baked sections alone had reached 17 MB at the sixteenth fight and were still growing.

## The timing tools, before and after (0.764.0 against this branch)

**MARCH-STUTTER**, `measure.mjs --waves 4` (412x915 x3, CPU x6):

| | before | after |
|---|---|---|
| frames over 33 ms | 5 | 12 |
| frames over 50 ms | 4 | 4 |
| frames over 100 ms | 4 | 4 |
| worst frame | 295 ms | 265 ms |
| long animation frames | 47 | 58 |
| page errors | 0 | 0 |

The same within its run-to-run spread; no frame of a hand-over bakes a section that was let go.

**WAVE-DELAY**, `delays.mjs --real --cpu 4 --waves 6` (auto1, auto2, hand1, hand2):

| | before | after |
|---|---|---|
| stops ≥ 250 ms | 0, 0, 28, 12 | 0, 0, 12, 9 |
| frames carrying a large picture | 15, 14, 46, 35 | 16, 13, 37, 40 |
| atlas releases | none | none |

The hand configs' long stretches are the tool's own tap opening the live stats (ULT-BAR's pause), on both builds.

## Checks

- tsc is clean.
- `test/memory-climb.test.ts`, wave-delay and the march tests pass.
- The full `npm test` passes: 3733 of 3733.
