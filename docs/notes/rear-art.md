# REAR-ART: the owner's rear views wired in

The owner's PR #803 drew again the rears REAR-AUDIT found wrong ([rear-audit.md](rear-audit.md)):
- the six sets of "Rear views drawn again" ([rear-views-art-prompts.md](rear-views-art-prompts.md)): the Strigoi (both forms), the Corsair
  Surgeon (both), Astrax, and Orrun's rear alternate in-betweens;
- the 32 side-on sheets ([rear-audit-art-prompts.md](rear-audit-art-prompts.md));
- the Inquisitor's walk 7 and 8 (both forms).

925 cels in `art-source/rear-views/<set>/`, and one strip in `art-source/hero-attack-inbetweens/`. They are now each hero's view from
behind.

## How they are laid

- **`python3 tools/rear-audit/pack.py`** lays each set into its `*_back` sheet:
  - each cel goes in its place in the sheet's own grid (idle 4, walk 8 over two rows, an empty row, attack, hurt, dead, attack2);
  - the cels a set does not hold are kept: the Corsair Surgeons' attacks, hurt and dead; Astrax's hurt and dead; the Inquisitors'
    walk 1 to 6;
  - each cel is checked to be the sheet's cel size.

  It reads each sheet's body from the sheet as it was, so it runs once: `git checkout src/art` before running it again.
- **The base Strigoi** is laid by `tools/attack-redraw/pack-vampire-wings.py`:
  - its new idle and walk 1 to 4 join #771's cape-wing walk 5 to 8 and attacks, and #771's in-betweens;
  - the hold REAR-AUDIT put on that sheet is lifted;
  - #783's seven cels are not used.
- **Orrun's rear alternate in-betweens:** `"orrun-rear-alternate": ["mythic_orrun_back"]` is added to
  `art-source/hero-attack-inbetweens/sources.json` and packed by `pack-hero-inbetweens.py`, as its prompt asked.
  `register-inbetweens.py` wrote `render/attackInbetweenArt.ts` again.
- **The idle boxes** were measured again (`tools/summon-smooth/idle-boxes.py`).
- **Tone twins.** A sheet's tone twins beside it (`<sheet>_deep.png`, `_brown`, `_tan`, `_olive`) that are byte-for-byte copies of it are
  written again with it. Today that is only the Knight's `hero_soldier_back_deep.png`, which `test/knight-sprite.test.ts` holds identical.
  It was missed at first and copied by hand in 0.702. A truly recoloured twin is left alone.

## The scale: drawn smaller than asked

Every set but the two Strigoi ones came back drawn smaller than its prompt asked:
- the body (the audit's measure: boots to where a tenth of the painted area is left above, so a weapon's tip does not count) is 13 to 24%
  short of the sheet's own and of the front's;
- the Barbarian, for one, is 62 to 66 px where the prompt asked 75 to 79, as now;
- laid as drawn, most heroes would shrink by a fifth as they turned to walk away.

So `pack.py` scales each set as one:
- **The factor.** It is the sheet's mean body height in the idle and walk over the drawn cels' mean, ×1.12 to ×1.31. For the Inquisitor
  it is read from his walk 1 to 6, as his old walk 7 and 8 were another figure. Within 4% (the awakened Strigoi) a set is laid as drawn.
- **The method.** Nearest neighbour, as `fix.py` scaled the Brute's idle 4, about the middle of the feet, with the lowest row of the feet
  set exactly on the old baseline. So the feet stay planted and the hero keeps his size as he turns.
- **Wide poses.** A pose too wide for its cel once scaled (a long lunge, a body lying down) is scaled only as far as it fits, and slid
  back inside; no pixel is lost.
- **The switch.** `--as-drawn` lays them unscaled, should the owner want the art as painted.

## The rear attack in-betweens

- **Taken out.** The drawn in-betweens of the rear attacks were painted between the old rear keys: the side-on figures. Between the new
  keys they would flash the old figure. So the 50 strips of the sheets whose attack rows were drawn again are deleted, and their rear
  attacks play their four keys, as every attack did before the in-betweens.
- **Kept:** the strips of the Corsair Surgeons and the Inquisitors, whose attacks were not drawn again, and the base Strigoi's #771
  strips, which match their keys.
- **Not asked for here.** New in-betweens for those rear attacks would be new art.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- hero-sheet-glitch resonance-facing awakened-forms awaken summon-smooth summon-art store-credits attack sheet`: 53 pass.
- **`python3 tools/rear-audit/audit.py`**, against main's: no scale or baseline flag on any sheet. The base Strigoi's walk pops are gone.
  Its other flags (attack slides and pops, which a lunge makes) are as many as on main.
- **On a live board.** `NAME=rear-art node tools/rear-audit/film.mjs` with all 37 (18 base, 19 awakened) at 393 × 852: each walks away up
  the board in a real deploy, with no page errors. The film is in `docs/samples/rear-audit/rear-art-sheet-1.jpg` to `-4.jpg` and
  `rear-art-boards.jpg`.
- **The red look.** `werewolf@3` films the Brute, whose rear is unchanged. No grade reaches the Werewolf's red look today
  (`hero_res_werewolf_awakened_back`), so it is seen in the cels only.
- **Close up.** `python3 tools/rear-audit/cels.py` writes `rear-art-cels.jpg`: every new rear's idle and walk 1, 3, 5 and 7 beside its
  front.

## Facing on the live film

- **Read as walking away up the board:** the Strigoi (both), the Corsair Surgeon (both), the Inquisitor (both), the Barbarian (both), the
  Dhampir (both), the Kunoichi (both), the Knight (both), the Rifle Bot, the Werewolf (both), the Reaper, the Demon Swordsman (both), the
  Vampire Lord (both), the Dread Pirate (both), the Archer, and the awakened Buccaneer, Mercenary, Lancer, Plague Doctor, Time Witch and
  Banneret.
- **Still read three-quarter rather than from behind** (wired in as asked, flagged to the director):
  - **Arc Blade (both):** his back and cape face away, but the helmet is turned right, the visor's glow at its edge.
  - **The Astral Sphinx:** the base form reads as a rear three-quarter; the awakened one turns its head right, more side-on.
  - **Astrax:** his head is turned away now, but his long body still runs across the picture to the right.

## REAR-ART 2: the prompts for what is left

The director asked for prompts for both:
- **The rear attack in-betweens:** 44 strips on 23 rear sheets.
- **The three sets still three-quarter:**
  - the Arc Blade (both forms), its helmet turned away with no visor showing;
  - the awakened Astral Sphinx, its head turned away;
  - Astrax, his body running up and away rather than across.

  Each comes with its own in-between strips where its sheet had them: 6 more.

`python3 tools/rear-audit/prompts.py` writes them into [rear-art-prompts.md](rear-art-prompts.md):
- every cel size, baseline and body height measured from the sheets as they stand;
- each strip's two body heights set between its neighbouring keys';
- a firm word on keeping the size, after PR #803 came back about a fifth small.

All 54 are rows in `docs/art-needed.md` (`art/rear-art-2`) and copied in full under "The prompts".
