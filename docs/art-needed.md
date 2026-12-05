# Art needed (the one list for ChatGPT)

This is the single place that lists every piece of art the game is still waiting for. The owner points ChatGPT (or Codex) at this file:
read it top to bottom, open each request's prompt and its references, paint, and open a pull request. Builders add new requests here
(see "Adding a request" at the end) and remove them once the art is wired in.

## How to work through this list (for ChatGPT / Codex)

1. Work in the repository `hpatter9/legends-of-the-fall`, from `main`.
2. Take the requests **in the order of the Priority column** (1 first). Within a request, do every image it lists.
3. For each image: copy its prompt from **The prompts** below (every open prompt is in this file, in full), attach or look at the **references** named there (they are files in this
   repository: open them), and paint exactly the canvas size, transparency and file name the prompt asks for.
4. Save each image under the `art-source/...` path the prompt names. Use **one branch per request** (the branch named in the table) and
   **one pull request per branch** ("Art: <request>"); add images to it in batches if you like. Change no other file.
5. The style is always the game's: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text,
   no logos, no watermark, original work. Match the reference pictures.
6. Never draw over or replace a file in `src/`; a builder wires the art in after the pull request is merged.

## The list

| Priority | Request | Images | Prompts (open these) | Branch | What it is for |
| --- | --- | --- | --- | --- | --- |
| 2 | **Rear attack in-betweens: the last four** (REAR-ART 2) | 4 strips of two cels: the Dhampir's attack, the Vampire Lord's attack2 and the Werewolf's red look's attack (not delivered with PR #836); the awakened Demon Swordsman's attack, **sent back**: a pale grey fringe round both figures, a dull cape without its holes and a dark blade where the keys' sword glows red | [rear-art-2, "The rear attack in-betweens"](notes/rear-art-prompts.md#the-rear-attack-in-betweens) | `art/rear-art-2` | The two drawn steps between each rear attack's keys. Until they land, those rear attacks play their four keys |
| 2 | **Calm standing idles: the last of the restless cast** (CALM-IDLES) | 19 idle strips of four cels: 16 not delivered with PR #837, and three **sent back**: Ayame (front: one kunai instead of a blade in each hand, the red scarf largely missing, colours darker than the sheet), Bataar (rear: the helmet turned fully away while the walk stays three-quarter, so the head snaps round) and Astrax (rear: frame 4 swings the wings; and match the new straight-away rear) | [calm-idles](notes/calm-idles-art-prompts.md) | `art/calm-idles` | The heroes the audit still flags. Until they land, each holds its steady frames and breathes in code |
| 1 | **Foe sheets sharpened, sent back: four army foes** (FOE-HIRES) | 4 sheets: Orc Archer, Bone Archer, White Werewolf, the first Grove Satyr | [foe-hires, "Army foes"](notes/foe-hires-art-prompts.md#army-foes-artfoe-hires-army) | `art/foe-hires-army` | Painted once and sent back (FOE-HIRES-WIRE): the Orc Archer's bow never raised in attack 4 and 5 and never strung; the Bone Archer's attack 6 to 9 with no bow, 10 to 15 with no string or arrow, the last cel smaller; the White Werewolf's walk 7 to 11 sinking, so the loop jumps; the satyr's dead 4 an upright close-up, not lying. Each prompt below ends with the fix. Until each lands, the foe keeps its old sheet |
| 1 | **Foe sheets sharpened, sent back: Nine-Tails** (FOE-HIRES) | 1 sheet | [foe-hires, "Bosses"](notes/foe-hires-art-prompts.md#bosses-artfoe-hires-bosses) | `art/foe-hires-bosses` | Painted once and sent back (FOE-HIRES-WIRE): attack 7 to 10 drawn half as large again, so she swells mid-attack, and the water spray of attack 9 and 10 mostly gone. The prompt below ends with the fix. Until it lands, she keeps her old sheet |
| 3 | **Boss entrance: the title card's banner** (BOSS-ENTRANCE) | 1 image | [boss-entrance, "The title card's banner"](notes/boss-entrance-art-prompts.md#the-title-cards-banner-artboss-entrance) | `art/boss-entrance` | A torn war banner behind a boss's name as it arrives on its wave. Until it lands, a dark wash drawn in CSS stands in |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### Rear art 2: the last rear attack in-betweens (`art/rear-art-2`)

REAR-ART ([rear-art.md](notes/rear-art.md)) wired in the rears of PR #803. PR #836 drew the three sets again and 47 of the 50 rear in-between strips; ART-WIRE heroes ([art-wire-heroes.md](notes/art-wire-heroes.md)) wired them in. Four strips are left: three that did not come with the PR, and one sent back (its prompt opens with what to fix). Each rear attack without its strip plays its four keys. Written from the sheets as they now stand (`python3 tools/rear-audit/prompts.py` measures every number).

Every number is in pixels of the native cel. **Keep the sizes:** most of PR #803 came back about a fifth smaller than asked and had to be scaled up (`tools/rear-audit/pack.py`). Once a request lands, a builder packs it (`tools/rear-audit/pack.py`, `tools/attack-redraw/pack-hero-inbetweens.py` with the strip's row added to `art-source/hero-attack-inbetweens/sources.json`, then `register-inbetweens.py`).

#### The rear attack in-betweens

##### Demon Swordsman (awakened)

The attack row (`demon-swordsman-awakened-rear.png`):

```text
SENT BACK (ART-WIRE heroes, from PR #836): both cels had a pale grey fringe round the figure, the cape was dull and without its holes, and the blade was dark where the keys' sword glows red. Match the keys' colours: the bright red tattered cape with its holes, the glowing red blade, crisp edges with no pale fringe. Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/demon-swordsman-awakened-rear.png: one row of two cels, each 174 × 128 transparent RGBA, side by side (348 × 128 in all). These are the awakened Demon Swordsman's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_demonSwordsman_back.png. REFERENCES (attach them): src/art/awakened/awakened_demonSwordsman_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_demonSwordsman.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 127 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 84 px tall in the left cel (between the keys' 92 and 75) and about 78 px in the right (between 76 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Dhampir

The attack row (`dhampir-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dhampir-base-rear.png: one row of two cels, each 144 × 105 transparent RGBA, side by side (288 × 105 in all). These are the Dhampir's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_dhampir_back.png. REFERENCES (attach them): src/art/units/hero_res_dhampir_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_dhampir.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 102 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 73 px tall in the left cel (between the keys' 73 and 73) and about 72 px in the right (between 72 and 73): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Vampire Lord

The attack2 row (`vampire-lord-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/vampire-lord-base-rear-alternate.png: one row of two cels, each 156 × 118 transparent RGBA, side by side (312 × 118 in all). These are the Vampire Lord's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_vampire_lord_back.png. REFERENCES (attach them): src/art/units/hero_res_vampire_lord_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_vampire_lord_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 83 px tall in the left cel (between the keys' 88 and 78) and about 84 px in the right (between 83 and 84): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Werewolf's red look

The attack row (`werewolf-the-red-look-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/werewolf-the-red-look-rear.png: one row of two cels, each 156 × 118 transparent RGBA, side by side (312 × 118 in all). These are the Werewolf's red look's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_werewolf_awakened_back.png. REFERENCES (attach them): src/art/units/hero_res_werewolf_awakened_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_werewolf_awakened.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 79 and 81) and about 84 px in the right (between 84 and 85): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

### Calm standing idles (`art/calm-idles`)

CALM-IDLES ([calm-idles.md](notes/calm-idles.md)) calmed 57 restless hero idles in code; PR #837 painted 41 of them and ART-WIRE heroes ([art-wire-heroes.md](notes/art-wire-heroes.md)) wired in 38. The 19 below are still calmed in code: 16 the PR did not bring, and three sent back (each prompt opens with what to fix). The calmed ones they play only their steady frames, or hold one, and breathe by a small squash and stretch. The real thing is painted: a calm standing idle of four frames for each, breathing, one blink (front views) and at most a small turn of the head, **the weapon in the same hand in every frame**. Every number is measured from the sheet's first idle frame (`python3 tools/calm-idles/prompts.py`): **keep the cel size and the baseline exactly**, or the hero jumps as the idle starts. (Kian and Itzel, whom the owner named, have landed.) The rest of the cast stands still enough already.

#### Astrax (astrax)

Astrax, the Last Star (rear, `mythic_astrax_back`):

```text
SENT BACK (ART-WIRE heroes, from PR #837): frame 4 swung the wings (its outline moved 43 per cent from frame 1's; the limit is 28). Keep the wings still in all four frames: only the breath, the tail tip and the crest may move. The rear sheet is now REAR-ART 2's, facing straight away up the board: match that sheet's idle frame 1 (src/art/units/mythic_astrax_back.png as it is now), not the old three-quarter view; the feet row and body height below are the same. Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Astrax, the Last Star (mythic_astrax_back). Save art-source/calm-idles/mythic_astrax_back/idle-1.png to idle-4.png: four PNGs, each 180 × 150 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/mythic_astrax_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 145 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 83 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Ayame (kunoichi)

Ayame, the Kunoichi (front, `hero_res_kunoichi`):

```text
SENT BACK (ART-WIRE heroes, from PR #837): she held one kunai instead of a blade in each hand, the long red scarf was largely missing, and the colours were darker than the sheet's. Keep the reference frame's two blades, one in each hand in every frame, the long red scarf trailing as in the sheet, and the sheet's own colours. Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Ayame, the Kunoichi (hero_res_kunoichi). Save art-source/calm-idles/hero_res_kunoichi/idle-1.png to idle-4.png: four PNGs, each 148 × 101 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_kunoichi.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 100 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 79 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Bataar (lancer)

Bataar, the Lancer (rear, `hero_res_lancer_back`):

```text
SENT BACK (ART-WIRE heroes, from PR #837): the helmet was turned fully away while the sheet's walk and attack rows stay three-quarter, so the head snapped round between the idle and the walk. Keep the reference frame 1's three-quarter facing of the head in all four frames. Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Bataar, the Lancer (hero_res_lancer_back). Save art-source/calm-idles/hero_res_lancer_back/idle-1.png to idle-4.png: four PNGs, each 160 × 118 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_lancer_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 117 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 78 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Dorion (satyr)

Dorion, the Satyr (rear, `hero_res_satyr_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Dorion, the Satyr (hero_res_satyr_back). Save art-source/calm-idles/hero_res_satyr_back/idle-1.png to idle-4.png: four PNGs, each 106 × 102 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_satyr_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 101 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 82 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Edmund (tyrant)

Edmund, the Tyrant (front, `hero_res_tyrant`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Edmund, the Tyrant (hero_res_tyrant). Save art-source/calm-idles/hero_res_tyrant/idle-1.png to idle-4.png: four PNGs, each 160 × 111 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_tyrant.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 110 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 69 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Kurogane (karasu)

Kurogane, the Karasu Tengu (front, `hero_res_karasu`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Kurogane, the Karasu Tengu (hero_res_karasu). Save art-source/calm-idles/hero_res_karasu/idle-1.png to idle-4.png: four PNGs, each 158 × 118 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_karasu.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 117 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 77 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Lovell (wolfBard)

Lovell, the Wolf Bard (rear, `hero_res_wolf_bard_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Lovell, the Wolf Bard (hero_res_wolf_bard_back). Save art-source/calm-idles/hero_res_wolf_bard_back/idle-1.png to idle-4.png: four PNGs, each 114 × 108 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_wolf_bard_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 107 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 82 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Maeve (gunslinger)

Maeve, the Gunslinger (rear, `hero_res_gunslinger_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Maeve, the Gunslinger (hero_res_gunslinger_back). Save art-source/calm-idles/hero_res_gunslinger_back/idle-1.png to idle-4.png: four PNGs, each 162 × 113 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_gunslinger_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 112 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 81 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Maeve, the awakened Gunslinger (rear, `awakened_gunslinger_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Maeve, the awakened Gunslinger (awakened_gunslinger_back). Save art-source/calm-idles/awakened_gunslinger_back/idle-1.png to idle-4.png: four PNGs, each 146 × 102 transparent RGBA, one native cel. REFERENCE (attach it): src/art/awakened/awakened_gunslinger_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 101 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 80 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Natsu (archer)

Natsu, the awakened Archer (rear, `awakened_archer_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Natsu, the awakened Archer (awakened_archer_back). Save art-source/calm-idles/awakened_archer_back/idle-1.png to idle-4.png: four PNGs, each 108 × 115 transparent RGBA, one native cel. REFERENCE (attach it): src/art/awakened/awakened_archer_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 114 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 77 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Orrun (orrun)

Orrun, the Worldroot (front, `mythic_orrun`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Orrun, the Worldroot (mythic_orrun). Save art-source/calm-idles/mythic_orrun/idle-1.png to idle-4.png: four PNGs, each 180 × 146 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/mythic_orrun.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 141 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 91 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Seneb (mummy)

Seneb, the Mummy (front, `hero_res_mummy`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Seneb, the Mummy (hero_res_mummy). Save art-source/calm-idles/hero_res_mummy/idle-1.png to idle-4.png: four PNGs, each 146 × 104 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_mummy.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 103 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 80 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Sorin (nightstalker)

Sorin, the awakened Strigoi (rear, `awakened_nightstalker_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Sorin, the awakened Strigoi (awakened_nightstalker_back). Save art-source/calm-idles/awakened_nightstalker_back/idle-1.png to idle-4.png: four PNGs, each 146 × 113 transparent RGBA, one native cel. REFERENCE (attach it): src/art/awakened/awakened_nightstalker_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 112 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 75 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Tiago (buccaneer)

Tiago, the awakened Buccaneer (rear, `awakened_buccaneer_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Tiago, the awakened Buccaneer (awakened_buccaneer_back). Save art-source/calm-idles/awakened_buccaneer_back/idle-1.png to idle-4.png: four PNGs, each 156 × 104 transparent RGBA, one native cel. REFERENCE (attach it): src/art/awakened/awakened_buccaneer_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 103 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 77 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Vladislav (vampireLord)

Vladislav, the Vampire Lord (front, `hero_res_vampire_lord`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Vladislav, the Vampire Lord (hero_res_vampire_lord). Save art-source/calm-idles/hero_res_vampire_lord/idle-1.png to idle-4.png: four PNGs, each 156 × 118 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_vampire_lord.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 116 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 75 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Druid's third treant form (druid)

the Druid's treant form (front, `hero_res_treant`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for the Druid's treant form (hero_res_treant). Save art-source/calm-idles/hero_res_treant/idle-1.png to idle-4.png: four PNGs, each 142 × 109 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_treant.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 108 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 80 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Werewolf's brute look (werewolf)

the Werewolf's brute look (front, `hero_res_werewolf_brute`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for the Werewolf's brute look (hero_res_werewolf_brute). Save art-source/calm-idles/hero_res_werewolf_brute/idle-1.png to idle-4.png: four PNGs, each 164 × 111 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_werewolf_brute.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 110 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 78 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

the Werewolf's red look (front, `hero_res_werewolf_awakened`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for the Werewolf's red look (hero_res_werewolf_awakened). Save art-source/calm-idles/hero_res_werewolf_awakened/idle-1.png to idle-4.png: four PNGs, each 156 × 118 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_werewolf_awakened.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 117 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 77 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

the Werewolf's red look (rear, `hero_res_werewolf_awakened_back`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for the Werewolf's red look (hero_res_werewolf_awakened_back). Save art-source/calm-idles/hero_res_werewolf_awakened_back/idle-1.png to idle-4.png: four PNGs, each 156 × 118 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_werewolf_awakened_back.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. No blink (no face shows); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 117 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 75 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

### Foe sheets sharpened: army foes (`art/foe-hires-army`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): the common foes of the first armies, in nearly every wave: they stand at two to three device pixels a sheet pixel in a fight, so they read blocky. Each sheet is painted again at twice the pixel density on the same grid. The rest of these landed and are wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`); the ones below came back with faults and are sent back, each prompt ending with what to fix; until each lands, the foe keeps its old sheet.

#### Orc Archer (the orcs)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Archer (the orcs) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_archer.png: one RGBA PNG, exactly 740 x 690 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 148 x 138 px (twice the 74 x 69 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 137 of the cel (the top row is 0) and the body is about 134 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_archer.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. SECOND TRY, fix what the first came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check-hk_orc_archer.webp): in attack cels 4 and 5 the bow was never raised or drawn (it stayed low, then pointed backwards): raise and draw it as the sheet now does, the arrow nocked and aimed to the right; and the bow had no string in any cel: string it in every cel, as the sheet now is. Keep everything else the first try got right.
```

#### Bone Archer and Bone Volley (the undead)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Bone Archer and Bone Volley (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_archer.png: one RGBA PNG, exactly 2700 x 750 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 15 cels, each cel 180 x 150 px (twice the 90 x 75 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 147 of the cel (the top row is 0) and the body is about 128 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_archer.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. SECOND TRY, fix what the first came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check-skeleton_archer.webp): in attack cels 6 to 9 the arms reached out with no bow in them: the bow must be in his hands in every attack cel; in attack cels 10 to 15 the bow was drawn with no string and no arrow, so the shot never read: draw the string back with the arrow nocked, then loose it, as the sheet now does; and the last attack cel was drawn smaller than the rest: keep him the same size in every cel. Keep everything else the first try got right.
```

#### White Werewolf (the beasts)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the White Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_white.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_white.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-wolfWhite.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. SECOND TRY, fix what the first came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check-werewolf_white.webp): walk cels 7 to 11 sank lower and stretched longer cel by cel, so the walk jumped as it looped from cel 11 back to cel 1: keep the feet on the same ground row and the body the same length through the whole walk, as the sheet now does, so it loops without a jump. Keep everything else the first try got right.
```

#### Grove Satyr (the wildwood)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_1.png: one RGBA PNG, exactly 1152 x 680 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 144 x 136 px (twice the 72 x 68 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 133 of the cel (the top row is 0) and the body is about 130 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_1.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-groveSatyr1.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. SECOND TRY, fix what the first came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check-satyr_1.webp): dead cel 4 was a large upright close-up of her head and body instead of her lying fallen: draw it as the sheet's dead cel 4 is, the whole figure lying on the ground at the same size as the other dead cels. (Her horns may follow her painting.) Keep everything else the first try got right.
```

### Foe sheets sharpened: bosses (`art/foe-hires-bosses`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): the armies' bosses, drawn half as large again as a foe: the smallest sheets stand at three to four device pixels a sheet pixel. Each sheet is painted again at twice the pixel density on the same grid. The rest of these landed and are wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`); the ones below came back with faults and are sent back, each prompt ending with what to fix; until each lands, the foe keeps its old sheet.

#### Nine-Tails (the yokai's boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Nine-Tails (the yokai's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/nine_tails.png: one RGBA PNG, exactly 2920 x 830 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 10 cels, each cel 292 x 166 px (twice the 146 x 83 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 163 of the cel (the top row is 0) and the body is about 164 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/nine_tails.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-nineTails.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. SECOND TRY, fix what the first came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check-nine_tails.webp): in attack cels 7 to 10 she was drawn about one and a half times her size, so she swelled mid-attack: keep her the same size as in the other cels; and the blue water spray at the right of attack cels 9 and 10 was mostly gone: keep it, as the sheet now has it. Keep everything else the first try got right.
```

### Boss entrance: the title card's banner (`art/boss-entrance`)

BOSS-ENTRANCE (`docs/notes/boss-entrance-art-prompts.md`): the backdrop behind a boss's name as it arrives on its wave; until it lands, a dark wash drawn in CSS stands in.

```text
Repo hpatter9/legends-of-the-fall, branch art/boss-entrance. Paint the backdrop of a boss's title card: a wide, torn war banner of dark crimson cloth hung flat across the picture, its edges ragged and burnt, its top and bottom hems bound in tarnished gilded brass, faint embroidered gothic scrollwork in dull gold along the hems, the middle of the cloth plain and dark so large pale lettering laid over it later reads clearly. A soft dark smoke curls off its torn ends; a few embers drift off its burnt edge. Save it as art-source/boss-entrance/title-banner.png: one RGBA PNG, exactly 1080 x 560 px, the banner filling about 1000 x 420 px in the middle, a fully transparent background round it. REFERENCES: src/art/ui/battle-crest.png (the brass and crimson of the game's crest: match its metal and its red) and docs/samples/boss-entrance/undead-card-393.webp (where the card sits, and the lettering it goes behind). STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, a clean silhouette. No text, no letters, no symbols in the middle, no logos, no watermark. Original work.
```

## Done (kept for reference, nothing to paint)

**Rear art 2 and the calm idles (REAR-ART 2, PR #836; CALM-IDLES, PR #837), wired in (ART-WIRE heroes, `docs/notes/art-wire-heroes.md`):** the
Arc Blade's rears (both forms), the awakened Astral Sphinx's and Astrax's, 28 cels each, laid by `tools/rear-audit/pack.py`; 46 rear attack
in-between strips (`pack-hero-inbetweens.py`, laid as drawn, then `register-inbetweens.py`); and 38 calm standing idles laid into their
sheets' idle rows (`tools/art-wire-heroes/lay-idles.py`), Kian and Itzel among them, off the calmed list. The prompts stay in
`docs/notes/rear-art-prompts.md` and `docs/notes/calm-idles-art-prompts.md`.

**Hero Field statues (HERO-ROW), painted (PR #842) and wired in (`docs/notes/hero-row.md`):** the plinth, the stone and the veiled statue in
`art-source/hero-row/`, packed by `tools/hero-row/pack.py` into `src/art/hero-field/statue-*.webp`.
**Foe sheets sharpened (FOE-HIRES), painted (PRs #839, #840, #841) and wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`):** 21 of the 26 sheets in `art-source/foe-hires/` checked by `tools/foe-hires/check.py` and packed by `tools/foe-hires/pack.py` into `src/art/units/hires/`: the Orc Grunt, Orc Brute, Skeleton, Skeleton Spearman, Black and Red Werewolves, the second and third Grove Satyrs, the Imp, the Alpha Werewolf, Boar King, Bone Captain, Devil Leader, Gorgon Queen, Orc Warlord, Minotaur Champion and Orc Chieftain, the three Golems and Vaelkhar. The other five are sent back (above).

**Rear views drawn again and the side-on rears (REAR-AUDIT), painted (PR #803) and wired in (REAR-ART, `docs/notes/rear-art.md`):** the 925
cels in `art-source/rear-views/` laid into 37 rear sheets by `tools/rear-audit/pack.py` (the base Strigoi's with #771's by
`tools/attack-redraw/pack-vampire-wings.py`), each set scaled as one to its sheet's body height about its feet, as most came back drawn
smaller than asked; the Inquisitor's walk 7 and 8; and Orrun's rear alternate in-betweens (`art-source/hero-attack-inbetweens/orrun-rear-alternate.png`,
packed by `tools/attack-redraw/pack-hero-inbetweens.py`). The rear attack in-betweens drawn for the old rear attacks were taken out. The
prompts stay in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`.

**Blinded, the new ailment (EIDOLON-RIDERS), painted (PR #815) and wired in:** the glare and the eye icon from `art-source/eidolon-riders/blind.png`, cut by `tools/status-fx/import-status-art.py` and laid in the status atlas's blind row in place of the gold stand-ins (`docs/notes/eidolon-riders.md`). The prompt stays in `docs/notes/eidolon-riders-art-prompts.md`.

**Landed and wired in (QUEST-BOARD-ART, `docs/notes/quest-board.md`):** the quest board's 18 paintings (PR #816): the village notice board, the six papers open and sealed (swapped in place as a paper is read), the seal (whole, cracked, broken), the nail and its flag, the stamp's frame (COMPLETE written over it in the game's letters) and the scraps, packed by `tools/quest-board/pack.py` to `src/art/quest-board/`. The prompts stay in `docs/notes/quest-board-art-prompts.md`.

**Painted on 3 December, being wired in:** Nivra's coil and spring (PR #792). Its prompts stay in `docs/notes/eidolon-epic-art-prompts.md`.

**Landed and wired in (BATTLE-VISTA, `docs/notes/battle-vista.md`):** the 17 views below the battlefield (PR #798), packed to `src/art/vista/` by `tools/battle-vista/pack.py` and laid locked to the board, each plateau measured (`tools/battle-vista/plateau.py`) and fitted under the board's tiles. Their prompts stay in `docs/notes/battle-vista-art-prompts.md`.

**The Hero Field's spirit plain and the quest notes (HERO-FIELD), painted (PR #799) and wired in:** the plain packed by
`tools/hero-field/pack.py` to `src/art/hero-field/field.webp`, the Heroes tab's background, with ALIVE life laid over it (its shafts
breathing, its rune ring's stars glowing in turn round the ring, its far stones glinting, mist and motes drifting); the note, its seal and
the board's bundle to `src/art/war-table/quest-*.webp`, pinned on the war table's map (`docs/notes/hero-field.md`). The prompts stay in
`docs/notes/hero-field-art-prompts.md`.

**Landed and wired in (ART-WIRE-5, `docs/notes/art-wire-5b.md`):** the kings' fuller sheets (PR #782, 60 sheets: cut by
`tools/combat-king/cut-art.py`, the 16-frame idles breathing slower and mirrored for the west views, each cast's light leaving the painted
hand), and the nine defeated armies' toppled war-table pieces (PR #787: packed by `tools/war-table/pack.py`, the topple ending on them).
**Landed, not used (REAR-AUDIT):** the Strigoi's seven rear cels facing away (PR #783) and Orrun's rear alternate (PR #784) came back
off-model; both were drawn again in PR #803 (below), and those are wired in. **Landed, being wired in (EIDOLON-EPIC 4):** the four Eidolon redraws with Askel's
in-breath and howl (PR #785).

**The six Eidolons' painted motions (EIDOLON-EPIC), landed (PR #775) and wired in:** the 30 strips, packed by `tools/eidolon-epic/pack_strips.py` to `src/art/eidolons/fx/motion-<id>-<beat>.webp` (6.2 MB) and played by `src/eidolonEpic.ts` from the beats in `src/eidolonEpicRules.ts` `MOTIONS` (`docs/notes/eidolon-epic.md`).

**Landed on 3 December, being wired in now:** the King First quest kings' five faces
and the three groups' crests (PR #767, wired: the faces on the quest cards, the stories and the Quest complete card, the crests on the group pick;
`tools/king-first/faces_crests.py`), and the king on the field's 80 sheets for ten rulers (PR #768, COMBAT-KING; wired by COMBAT-KING-ART: cut and lined up by
`tools/combat-king/cut-art.py`, each ruler on its own magic disc rendered in Blender, `docs/notes/combat-king-art.md`). The keep map
needs no fallback painting: its Blender castle stands.

**Landed and wired in (ART-WIRE-FINAL):** the last 24 alternate attack in-betweens (PR #770, ATTACK-INBETWEENS: 23 strips packed; Orrun's rear alternate left out, as its first cel turns the stag's head side-on, so that row keeps the shared lean) and the Blood Gargoyle's rear wings (PR #771, every cel). The Strigoi's rear sheet keeps its old art until seven cels are redrawn facing away (priority 2 above). See `docs/notes/attack-animation-review.md`, "Final alternates and rear wings".

### Merge flair: fire and dark flame (MERGE-FLAIR): landed and wired in

Every merge plays a short reaction by the hero's kind (`src/mergeFlairRules.ts`, `docs/notes/thumb-hud.md`); its effect strips are
rendered in Blender (`tools/blender-fx/merge/merge.py`, packed into `src/art/fx/merge/atlas.png`). Seventeen of the nineteen read well;
two do not: the dragons' ring of fire and the dark heroes' flame are hard cones in Blender. They were painted (`art-source/merge-flair/`, PR #731) and
are packed into the atlas in place of the renders (`PAINTED` in `tools/blender-fx/merge/pack.py`); the prompts are kept for reference. References: `src/art/fx/merge/atlas.png` (the strips as they are: one row each, `flame` is row 17, `shadow` row 19, 96 px
cells; see `atlas.json`), `docs/samples/thumb-hud/flair-dragon.png` and `flair-dark.png` (how they play on the board), and the aura
atlas `src/art/fx/aura/atlas.png` for the soft, glowing finish the effects share.

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/flame.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
A ring of fire bursting up round a small hero's feet (the hero is not drawn): seen a little from above, the ring lies flat as an ellipse
about 110 px wide at the bottom of each frame (its centre 154 px down), tongues of flame licking up from it, orange-gold at the roots
and white-yellow at the tips, rising to about 90 px high by frame 4 and falling back, thin embers drifting up; frame 1 a small flicker,
frame 10 a faint glowing ring. Soft-edged glowing flame (not cones, not cartoon spikes), as a painted fire effect in a dark gothic
fantasy game: rich colour, clean silhouette, no text, no logo, no watermark, original work. Match the soft glow of the effects in
src/art/fx/aura/atlas.png.
```

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/shadow.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
Dark flame rising round a small hero standing at the middle (the hero is not drawn; leave a clear upright gap about 50 px wide and
100 px tall above the point 154 px down): wisps of deep violet and black fire curling up on both sides and behind, edged with a thin
magenta-violet glow, from a dark pool of light on the ground; rising to about 120 px by frame 5, thinning to drifting smoke by frame 10.
Soft-edged, smoky and alive (not cones or spikes), as a painted effect in a dark gothic fantasy game: rich colour, clean silhouette,
no text, no logo, no watermark, original work. Match the soft glow of the effects in src/art/fx/aura/atlas.png.
```

Earlier prompt files whose art has all landed: army war room, the assault holds, battle polish, the Bloodtusk structures, the castle tab,
the royal hall, cosmetics, crown terraces, expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's
king's banner (PL1, PR #734), King First's eight emblem sheets, tree band, node frames, king's plate and king card (PR #732; wired in
KING-FIRST 7), and the 45 awakened heroes repainted at twice the size (HERO-HIRES, wired as HERO-HIRES-WIRE:
`docs/notes/hero-hires.md`). The castle remake and
the royal hall, cosmetics, crown terraces, the art sweep's coin, arrows, small icons, chests and tomes (ART-SWEEP A to G, wired in:
`notes/art-sweep.md`), expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's king's banner (PL1, PR #734), the war table (WAR-TABLE, PR #766: wired in by WAR-TABLE-ART). The castle remake and
the Bloodtusk weathering prompts are retired (the castle tab becomes the Keep map; the Assault was withdrawn).
- **Cutscene paintings** (CINE-PAINTED 1 to 55, [cine-painted](notes/cine-painted-art-prompts.md), the owner's PR #725): the 16 lands,
  the 28 foes, the 10 rulers and the Last Keep's title panel, wired by CINE-WIRE (`src/art/cine/`, `src/render/paintedArt.ts`); every
  story film now plays painted.

Wired by ART-WIRE-SMALL (`notes/art-wire-small.md`): the tutorial's pointing hand (FS1), the trait perks' summons, the battlefield
traps, life and set pieces (LAND-IDENTITY; its sheet 3's last row, the small creatures' frames, came back as specks and is not used),
the nemesis temperaments, the ground fire loop, Ilyra's guardian (frames 3 and 4 are cut by their cell's edge and are left out), the
stone golem and the Sort, Filter and pack-tab buttons.
## Adding a request (for builders)

When a change needs art that the packs and `src/art/` don't have:

1. Write the prompts in `docs/notes/<topic>-art-prompts.md` as CLAUDE.md says (one fenced prompt per image or sheet: the repo, the
   `art/<topic>` branch, the file under `art-source/`, the canvas size, a transparent background, the game's style, and a line naming
   the reference files in the repo to look at), and **copy each prompt in full into The prompts section of this file** too: the
   owner pastes from this one file.
2. Add one row to **The list** above: priority (1 = a player sees it all the time or a stand-in looks bad; 2 = often; 3 = rarely), the
   request's name, the image count, a link to the prompts, the branch, and one line on what it is for.
3. Use a plain stand-in in the game until the art lands, and say so in your note.
4. When the art is merged and wired in, move the row to **Done** and take its prompts out of **The prompts**.
