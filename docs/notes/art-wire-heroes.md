# The heroes' new rears, rear in-betweens and calm idles (ART-WIRE heroes)

Two of ChatGPT's art pull requests, each touching only `art-source/`, merged into this branch and wired in. The PRs close with the release.

- **#836, `art/rear-art-2`** (REAR-ART 2, [rear-art-prompts.md](rear-art-prompts.md)): the rears of the Arc Blade (base and awakened),
  the awakened Astral Sphinx and Astrax drawn again to face away (28 cels each), and 47 rear attack in-between strips.
- **#837, `art/calm-idles`** (CALM-IDLES, [calm-idles-art-prompts.md](calm-idles-art-prompts.md)): 41 calm standing idles of four cels.

## How each was checked

`python3 tools/art-wire-heroes/check.py` holds every piece to its prompt before anything is packed, and writes contact sheets to
`out/art-wire-heroes/` to judge by eye:

- **Idles:** each cel the sheet's size; the feet on the prompt's row and the body the prompt's height (`tools/rear-audit/pack.py`'s
  measure); frame 1 the reference's pose; and calm by the calm-idles audit's own tests (`tools/calm-idles/audit.py`: no frame moving
  more than its limit, no feet moving, no weapon emptying or changing hands). By eye: the colours and build against the front.
- **Rear sets:** each cel the sheet's size, the feet on the old cel's row, the body's height against the old. By eye: truly facing away
  (no face or visor) and the colours and build.
- **Strips:** two cels of the sheet's size; once packed, each cel's feet on its neighbouring keys' row and its body between theirs. By
  eye: between the keys, facing away, and in the keys' colours.

## What landed

- **The four rear sets**, all facing away with no face or visor, the feet on the sheet's rows and the bodies the old height (scaled ×1.000):
  `python3 tools/rear-audit/pack.py arc-blade-base arc-blade-awakened astral-sphinx-awakened astrax`.
- **46 of the 47 rear in-between strips**, for 26 rear sheets. Each strip came at the cel's own size in the keys' place, as the prompts
  asked, so `tools/attack-redraw/pack-hero-inbetweens.py` now lays a strip of that shape (one sheet, two cels of its size) as drawn,
  rather than cutting and refitting it, which refused weapons that reach the cel's edge as the keys' do. It also takes the names of the
  rows to pack (`pack-hero-inbetweens.py <name> ...`), so a new strip never repacks the rest. Each strip's row is in
  `art-source/hero-attack-inbetweens/sources.json`; `register-inbetweens.py` wrote `src/render/attackInbetweenArt.ts`.
- **38 of the 41 calm idles**, laid into their sheets' idle rows, tone twins with them (`python3 tools/art-wire-heroes/lay-idles.py
  <sheet> ...`). Kian (the Mercenary) and Itzel (the Beastmaster), whom the owner named, are among them. The calm-idles audit now finds
  each steady, so all 38 came off the calmed list (`calmIdleData.ts`). They play all four painted frames, with no code-held steady frame
  and no breath in code. `idle-boxes.py` measured their idle boxes again.

## What was sent back

Each sheet sent back keeps its old art. Its prompt, in `docs/art-needed.md` and in the notes, now opens with what to fix.

- **Ayame, the Kunoichi (front idle, `hero_res_kunoichi`):** she holds one kunai instead of a blade in each hand, the long red scarf is
  largely missing, and the colours are darker than the sheet's.
- **Bataar, the Lancer (rear idle, `hero_res_lancer_back`):** the helmet is turned fully away while the sheet's walk and attack rows stay
  three-quarter, so the head would snap round between the idle and the walk.
- **Astrax (rear idle, `mythic_astrax_back`):** frame 4 swings the wings (its outline 0.43 from frame 1's against the audit's 0.28). Its
  rear is now REAR-ART 2's straight-away view, so the redraw should follow that sheet; the feet row and the body height are unchanged.
- **The awakened Demon Swordsman's rear attack in-betweens (`demon-swordsman-awakened-rear.png`):** a pale grey fringe round both
  figures, a dull cape without its holes, and a dark blade where the keys' sword glows red. Its alternate strip passed and is in.

Not delivered with the PRs, and still on the list: three strips (the Dhampir's rear attack, the Vampire Lord's rear attack2 and the
Werewolf red look's rear attack) and 16 idles.

## Samples

`docs/samples/art-wire-heroes/`:

- `<hero>.jpg`: a before-and-after sheet for each of the 34 heroes this touched, made by `python3 tools/art-wire-heroes/contact.py`.
  It shows each changed sheet's idle row (a rear set's walk and attacks too) as on `origin/main` and as now, and each new strip in its
  place between the keys.
- `field-<w>.webp`, `fight-<w>.webp` (and `fight-<w>-close`), `attack-<w>.webp` (and the hero's crop): the Heroes tab with the calm idles,
  a fight seen from behind, and an attack held on a drawn in-between, at 393 × 852, 360 × 780 and 412 × 915. To hold the attack, the
  fight is paused on the frame a hero's body shows a strip's cel (`node tools/art-wire-heroes/shots.mjs`).

## Checked

- `npm run typecheck` and `npm run web`.
- `npm test -- calm-idles hero-sheet-glitch hero-art heritage-looks awakened-forms mythic-heroes summon-smooth knight-sprite paladin-sprite art-wire-small release-art art-wire-heroes`.
- `calm-idles.test.ts` named Kian as a calmed hero. He is now painted calm, so the test checks that Kian and Itzel are off the list and
  play every frame, and it tests the breath on a hero still calmed (Ayame).
- The new `art-wire-heroes.test.ts` checks that every registered in-between strip is two cels of its sheet's size, for a row the sheet
  has, and that every strip on disk is registered. It also checks that the rear strips that passed are in and the one sent back is not.
- `node tools/art-wire-heroes/shots.mjs` at the three sizes held an in-between on screen at each (the Archer at 360, the Arc Blade at 393
  and 412), with no page errors.

## The second batch (PR #849, #850)

The rest came back: on `art/rear-art-2` the four strips (the awakened Demon Swordsman's redone; the Dhampir's, the Vampire Lord's and the
Werewolf red look's new), and on `art/calm-idles` 19 idles (the three sent back and the 16 still to come). Merged onto 0.725 and checked
the same way, the three sent back also against their named faults.

**Landed:**

- **Three strips:** the Dhampir's rear attack, the Vampire Lord's rear attack2 and the Werewolf red look's rear attack. Each has its
  feet on the keys' row and a body between the keys' heights.
- **17 idles.** Both of the earlier faults below are fixed:
  - Bataar (rear): the helmet now keeps frame 1's three-quarter facing.
  - Astrax (rear): the wings now stay still (the frames move 0.04 to 0.16 from frame 1), drawn to his new straight-away rear.
  - The other 15: the awakened Archer, Buccaneer, Gunslinger and Strigoi rears, the Gunslinger's rear, Kurogane, Seneb, Dorion's rear,
    the treant, Vladislav, the Werewolf's red look (front and rear), its brute look, Lovell's rear and Orrun.
  - The audit's pose check flagged three of them, and none is a fault:
    - The awakened Archer's rear and the red-look werewolf: repainted in the same stance, colours within a few hundredths of the
      sheet's.
    - Lovell's rear: drawn the way his walk row faces. The old idle's frame 1 was the mirror of his walk.

  All 17 are off the calmed list.

Only the hero rows of `idleBoxData.ts` whose art changed were updated (13 unit sheets). The script as it stands would also drop the foe
sheets that now have a second file of the same name under `src/art/units/hires/`, which is outside this work. The contact sheets for this
batch are in `docs/samples/art-wire-heroes/2/` (`OUT=... python3 tools/art-wire-heroes/contact.py`).

**Sent back:**

- **Ayame, the Kunoichi (front), a second time.** The blades are now one in each hand, which is right. But the long red scarf is still
  missing: a thin dark band and a small red tassel where the reference has a long bright scarf. Her colours are still darker than the
  sheet's (its bright reds came back maroon).
- **Edmund, the Tyrant (front, new).** He fails the audit: frames 2 and 3 move 0.38 and 0.39 from frame 1 against its 0.28 limit,
  because the whole figure, staff, cape and feet together, slides about 4 px left and back, so he shuffles on the spot. His armour also
  came back gold and grey rather than the sheet's red and black.
- **The awakened Demon Swordsman's rear attack strip, a second time.** The grey fringe is gone and the cape is bright now, both right. But
  the right cel's blade is still dark and thin, a different weapon from the broad sword glowing red in keys 3 and 4, and the cape still
  lacks its holes.

**Tests changed.** `calm-idles.test.ts` asked for at least ten calmed idles. With the painted idles in, two are left, so it now checks
that the calmed list is exactly the idles the audit flags, one for one. `art-wire-heroes.test.ts` also checks the three new strips.
`npm run typecheck`, `npm run web` and the same test files as above pass (51 tests).
