# FIXES3 — the walk between waves, the Paladin's colours

Branch: `claude/fixes-map-walk-paladin`. Two owner fixes (a third concerned a mode since removed).

## 1. "Make the heroes the same fast speed at the end of round when they go to the next section"

The walk between waves is drawn only (`render/chainView.ts`; the sim knows one section at a time), so no fight changes.
- **The same brisk pace for everyone:** a step takes `WALK_STEP_MS` (230 ms, `render/dropRules.ts`) for every hero. It was
  `stepMs(moveMs)`, the hero's own pace (230 to 420 ms a tile), so a Knight or Paladin took nearly twice as long as a
  Kunoichi.
- **Climbing costs nothing extra:** `walkAcross` (`sim/chain.ts`) is now the fewest tiles (a plain breadth-first walk, the
  directions in a fixed order, so the same every time) with a stride of `WALK_JUMP` (`FLY_JUMP - 1`: any hill, never deep
  water or scenery). It was the combat walk's cheapest path for the hero's own `jump`, which sent slow climbers the long way
  round the hills. The combat walk (`path.ts walkFrom`, `canStep`) is unchanged.
- Tests (`test/long-map.test.ts`): the rule "a walk step lasts a hero's own pace" was replaced, on the owner's ask, by
  "every hero walks between waves at the same brisk pace"; new: "the walk between waves takes the fewest tiles: a hill in
  the way is walked over, not round" (never longer than the old jump-2 walk, a tile at a time, never on deep water or
  scenery, and some walks climb steps a jump-2 walker could not). Identity tests are untouched (no sim rule changed).

## 2. "Paladin is off in colour too"

**What was off:** his plain sheet was another man. The game bundles `hero_res_paladin_olive.png`: a pale, blond, blue-eyed
anime youth that the heritage tool had re-toned to olive skin and brown hair, which left a greyish, muddy face and hair.
He awakens into (and his painted portrait shows) a bearded man with dark brown hair and warm olive skin, in gold plate.
The same mismatch the Knight had before 0.265.0.

**The fix, as the Knight's:** `python3 tools/paladin/plain.py [--preview DIR]` makes the plain front and back sheets from
`src/art/awakened/awakened_paladin(_back).png`, frame for frame:
- the gold plate, trim, belt and mace (and the mace's orange glow) become plain steel, each pixel keeping its lightness;
- the head is kept exactly as painted: the hair (the largest solid patch of dark brown in the frame) and the face and
  beard grown from it within a face's reach (the skin's hues are the gold plate's too, so it is found by where it lies);
- the gold sign on the shield (and on the cape from behind) stays gold: the gold inside the shield's blue field;
- the blue and white cloth is unchanged.

It reuses the Knight tool's helpers (`tools/knight/plain.py`). The sheets take the awakened grid: `hero_res_paladin` and
`_back` in `src/art/units/sheets.json` are 138 x 127 cells (were 162 x 120), with the same rows, frame counts and figure
(96), so he stands the same size. The `_olive` copies the game bundles are the plain sheets (the awakened sheets carry his
tone already), and `tools/heritage/recolour.py` now skips him (`DRAWN_IN_TONE`). The portrait is unchanged: it already
shows this man. Test: `test/paladin-sprite.test.ts`.

Review: [front, before / after / awakened](../samples/fixes3-paladin-front.png),
[back](../samples/fixes3-paladin-back.png), in the game at
[393x852](../samples/fixes3-paladin-393.png), [360x780](../samples/fixes3-paladin-360.png),
[412x915](../samples/fixes3-paladin-412.png).
