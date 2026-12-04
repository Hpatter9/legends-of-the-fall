# Rear audit (REAR-AUDIT)

The director asked for every hero's view from behind (the art a hero shows walking up the board) to be checked against its front: wrong facing, off-model, scale or baseline jumps, mixed builds, cels that pop or slide, and alternates off their keys.

- **The audit.** `python3 tools/rear-audit/audit.py` pairs each hero sheet with its `_back` twin (`src/art/units/sheets.json`, the awakened manifest, and the mythic heroes through `rear`). For each pair it measures every idle, walk and attack cel's baseline, body height and foot, and flags scale, baseline, pop, slide and copy faults. It also writes a strip of each pair (front over rear) for the eye, which judges the facing and the build. It wrote the contact sheet `docs/samples/rear-audit/flagged.png` (and `flagged-small.jpg`) and the list of the rest, `fine.md`: 137 of 149 pairs fine, with the 5 guests left out.
- **Seven flagged.** The director agreed all seven:
  1. The Strigoi's base rear mixes the old build (idle and walk 1 to 4) with #771's cape wings.
  2. The awakened Strigoi's rear faces the viewer.
  3. The Corsair Surgeon's rear shows his face.
  4. The awakened Corsair Surgeon's rear faces the viewer.
  5. Astrax's head is side-on.
  6. Orrun's rear alternate in-betweens (#784) are off-model.
  7. The Werewolf Brute's rear idle 4 is drawn about 5% small.
- **Fixed in code: the Brute.** `python3 tools/rear-audit/fix.py` scales the rear idle 4 by width (×1.055, nearest neighbour) to match idle 1 to 3 on their baseline and foot. The front's idle 4 is a deliberate crouch, so the height stays lower. The fix is idempotent. `render/idleBoxData.ts` was written again (`idle-boxes.py`).
- **Art for the other six.** One prompt per hero is in [rear-views-art-prompts.md](rear-views-art-prompts.md), on `art/rear-views`, and copied into `docs/art-needed.md`. Each names the reference cels, the cel size, the measured baseline row and the body height. Until each set lands, the hero keeps its current art. #783 and #784 stay held back.
- **Checks.** `npm run typecheck` and `npm test -- hero-sheet-glitch summon`.
- **On a live board.** `npm run web && node tools/rear-audit/film.mjs [kind | awakened:kind ...]` takes the audit's "fine" rears into a real deploy at 393 × 852, three at a time, on the plainest columns. Each hero faces away and walks three tiles up the board, drawn by the game's own sprite and renderer. It writes `docs/samples/rear-audit/live-sheet.jpg` (one row a hero, eight crops through one step) and `live-boards.jpg` (each batch's whole board), via `film-sheet.py`. The first twelve:
  - **Read as walking away:** the Paladin, Vael, the Ranger, the Wizard, Nyxara, the Cleric, and the awakened Satyr and Illusionist.
  - **Read side-on, walking right:** the Barbarian, whose head is in profile with his face showing; the awakened Dhampir, also in profile; and the awakened Buccaneer, whose body is side-on.
  - **Borderline:** the Kunoichi, side-on with her hair trailing.
  - The audit's numbers cannot see a rear drawn as a profile.
- **The side-on sweep.** The director asked for the side-on rears to be found among all of them. No measure of the cut sheets parts them: feet, silhouettes, symmetry and colour against the front were each tried on the twelve. The connected vision APIs had no quota. So every rear walk was looked over by eye against the twelve. The candidates were filmed with `NAME=side-on node tools/rear-audit/film.mjs <picks>` (`film.mjs` takes `awakened:kind` and `kind@grade`, and batches so a kind and its awakened form never meet). The verdicts are in `docs/samples/rear-audit/side-on.md`, the film in `side-on-sheet-1.jpg` to `-4.jpg` and `side-on-boards.jpg`.
- **The side-on prompts.** The director confirmed 32 sheets from the film: the 23 firm ones and 9 of the doubtful. They make 20 sets in [rear-audit-art-prompts.md](rear-audit-art-prompts.md), on `art/rear-views`, each copied into `docs/art-needed.md` with its own row. Each set gives the cel size, the baseline row and the body height measured from its current sheet, and its front as the reference. Where a sound rear of the same hero exists (another form's), that is named for the facing. The Inquisitor's set redraws only walk 7 and 8 of both rears, to the figure of walk 1 to 6.
