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
