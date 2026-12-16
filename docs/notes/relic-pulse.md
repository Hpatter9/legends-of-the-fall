# RELIC-PULSE: a relic's trigger pulses the seal and counts

The owner: "When a relic procs in combat, it doesn't need to appear over the units heads. Just have it pulse once up top and the number
count goes up".

## What changed in a fight

- **Nothing shows on the board when a relic acts.** The flourish is gone: the relic's icon and name over the king's disc, and its flight
  into the seal. `src/relicFlourish.ts` is deleted, and `main.ts` no longer makes or drives it.
- **The king's seal pulses once** (`krSealPulse` in `keptRelics.css`): a quick swell and glow in the rarity's colour of the first relic
  that fired that tick (`--krCol`), about 0.42 s (`PULSE_MS`).
- **The badge counts the triggers this fight, the three relics together** (`procTotal`). It starts at 0 and rises by however many fired
  in a tick; many triggers in one tick make one pulse (`procsIn`). It starts again at 0 with each fight (each wave).
- **The badge used to show the number carried (3).** I chose to make it the trigger count, as the owner's words ask. The three carried
  are still named in the seal's label for screen readers ("The king's relics: … · 3 acted this fight") and listed on its card.
- **The start relics never pulse or count.** The Squire's Signet, Barracks Quilt, Ember of the Great Hall, Royal Scribe's Inkwell and
  Kinship Cord (`AT_START`) act once as the fight starts, setting their numbers for the whole fight. Their card line stays
  "Since the start".
- **With reduced motion there is no pulse**; the number just changes. The pulse also stops on the battery saver's still list.
- **The seal's card is as it was:** each relic with what it did this fight ("Since the start", "Once", "×3", "Not yet"), and the fight
  waits while it is up.
- **No change to the sim.** It reads the fight's own `{ kind: 'kept' }` events, as before.

## Removed and kept

**Removed:**

- `src/relicFlourish.ts`, and its `#relicFlourish` / `.krFlourish` styles and keyframes.
- From `relicSealRules.ts`: `flourishSpot`, `FLOURISH_HOLD_MS`, `FLOURISH_FLY_MS`, `FLOURISH_MS`, `FLOURISH_RISE`, `FLOURISH_PX`,
  `FLOURISH_SAFE` and `FLOURISH_STEP`.
- From `relicSeal.ts`: `landed` and `rect` (the flight's target); `krSealHit` became `krSealPulse`.
- From RELIC-FX's moments, which were only played by the fight's flourish:
  - the `trigger`, `rewind`, `shade` and `decree` moments;
  - the `ripple`, `wisp` and `flare` strips, in `relicFxRules.ts` (`MomentStrip`, `PEAK`, `DEFAULT_FRAMES`, `momentPlan`).
- From the art and its tools:
  - the three strips' rows of the atlas: `src/art/fx/relic/moments.webp` is cut from 7 rows to 4 (2304 x 1008 to 2304 x 576, 200 KB to
    84 KB), and `relic.json` lists the four;
  - their Blender renders in `tools/blender-fx/relics/relics.py`, and their names in `pack.py`;
  - their buttons in `tools/relic-fx/preview.ts`.

**Kept:**

- `relicFrame` (every relic's animated rarity frame) and the frames' atlas.
- `relicMoment` for the moments still played outside a fight: `set` (a socket's set-flash), `rankUp` and `unlock` (the reveals), and the
  strips they use (`pulse`, `ring`, `burst`, `crack`).
- The first-relic introduction as the Reliquary is built (`gateCard.ts`), untouched.

## Tests and tools

- **`test/kept-relics-ui.test.ts`:** the flourish's test became the pulse's:
  - start relics neither pulse nor count;
  - three triggers in one tick are one pulse and a count of three, in the first's colour;
  - the card's counts;
  - the label;
  - nothing of the flourish left;
  - the pulse still under reduced motion.
- **`test/relic-fx.test.ts`:** the moments are `set`, `rankUp` and `unlock`, and the atlas holds four strips.
- **`tools/castle-gates/shots.mjs` (step 23) and `tools/kept-relics/shots.mjs`:** they check that nothing shows on the board, and that
  the seal pulses and counts.
- **`node tools/relic-pulse/shots.mjs`:** real fights with real triggers (the Blooded Whetstone counts each foe felled) at 393x852,
  360x780 and 412x915. The shots are in `docs/samples/relic-pulse/`:
  - `rest-<w>.jpg`: the seal at rest, badge 0, the start relics not counted;
  - `pulse-<w>.jpg`: mid-pulse, the swell held at its height for the picture, the badge risen to 1;
  - `card-<w>.jpg`: the card after three triggers (Whetstone ×3 = the badge, the Signet and the Quilt "Since the start", the fight waiting).
  
  It also checks a reduced-motion fight: the count rises with no animation.
