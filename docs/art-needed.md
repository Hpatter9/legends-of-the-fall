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
| 1 | **Rear views still three-quarter: Arc Blade** (REAR-ART 2) | 2 rear sheets, 56 cels, and 4 in-between strips | [rear-art-2, "Arc Blade"](notes/rear-art-prompts.md#arc-blade) | `art/rear-art-2` | Seen from behind as he walks up the board: today his helmet is turned right with the visor's glow at its edge. Until it lands, the hero keeps PR #803's art |
| 1 | **Rear view still three-quarter: Astral Sphinx (awakened)** (REAR-ART 2) | 1 rear sheet, 28 cels | [rear-art-2, "Astral Sphinx (awakened)"](notes/rear-art-prompts.md#astral-sphinx-awakened) | `art/rear-art-2` | Seen from behind as she walks up the board: today her head is turned right, nearly side-on. Until it lands, the hero keeps PR #803's art |
| 1 | **Rear view still three-quarter: Astrax** (REAR-ART 2) | 1 rear sheet, 28 cels, and 2 in-between strips | [rear-art-2, "Astrax"](notes/rear-art-prompts.md#astrax) | `art/rear-art-2` | Seen from behind as he walks up the board: today his long body runs across the picture rather than up and away. Until it lands, the hero keeps PR #803's art |
| 2 | **Rear attack in-betweens** (REAR-ART 2) | 44 strips of two cels, 23 rear sheets | [rear-art-2, "The rear attack in-betweens"](notes/rear-art-prompts.md#the-rear-attack-in-betweens) | `art/rear-art-2` | The two drawn steps between each rear attack's keys, for the rears PR #803 drew again (the old in-betweens fitted the old keys and were taken out). Until they land, those rear attacks play their four keys |
| 1 | **Blinded, the new ailment** (EIDOLON-RIDERS) | 1 sheet: `blind.png`, 2 rows (a 6-frame halo, an icon) | [eidolon-riders](notes/eidolon-riders-art-prompts.md) | `art/eidolon-riders` | Foes blinded by Aurelan's call: a glare over the eyes and its chip's icon. Until it lands, the silence's ring and the curse's eye stand in, recoloured gold |
| 1 | **The quest board** (QUEST-BOARD) | 18: the village notice board, six papers open and six sealed, the seal (whole, cracked, broken), the nail, its flag, the stamp, the scraps | [quest-board](notes/quest-board-art-prompts.md) | `art/quest-board` | The quest menu is a medieval village notice board (weathered planks between two posts under a little roof, iron nails and straps) with aged, torn parchment papers nailed to it (parchment, a torn notice, a letter, a wanted poster, a scroll, a slip), each sealed until read and open once taken up: a Complete stamp on a paper done, a nail and a scrap left when one is torn down. Until it lands the board and papers are drawn in CSS |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### Rear art 2: the rear attack in-betweens and three sets drawn again (`art/rear-art-2`)

REAR-ART ([rear-art.md](notes/rear-art.md)) wired in the rears of PR #803. Two things are left, both written from the sheets as they now stand (`python3 tools/rear-audit/prompts.py` measures every number):

- **The rear attack in-betweens.** The rear sheets whose attacks were drawn again lost their drawn in-betweens, which were painted between the old keys; their rear attacks play their four keys. One prompt a strip below.
- **Three sets drawn again**, which still read three-quarter rather than from behind on the live film (`docs/samples/rear-audit/rear-art-sheet-*.jpg`): the Arc Blade (both forms), the awakened Astral Sphinx and Astrax. Each set's prompt comes with its in-between strips, as its keys change again.

Every number is in pixels of the native cel. **Keep the sizes:** most of PR #803 came back about a fifth smaller than asked and had to be scaled up (`tools/rear-audit/pack.py`). Once a request lands, a builder packs it (`tools/rear-audit/pack.py`, `tools/attack-redraw/pack-hero-inbetweens.py` with the strip's row added to `art-source/hero-attack-inbetweens/sources.json`, then `register-inbetweens.py`).

#### Three sets drawn again

##### Arc Blade

Its rear sheet (`src/art/units/hero_res_arc_blade_back.png`). Its 28 cels, then its in-between strips.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Redraw the rear view of the Arc Blade so it reads as walking away up the board, seen from behind. Today his back and cape face away, but his helmet is turned to the right with its glowing visor at its edge, so he still reads three-quarter. Turn the helmet AWAY with the body: we see the back of the helmet and its crest, never the visor or its glow. Save under art-source/rear-views/arc-blade-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 184 × 117 transparent RGBA, one native cel; these take the place of the cels now in that folder. REFERENCES (attach them): src/art/units/hero_res_arc_blade.png (the front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_arc_blade_back.png (the current rear: each cel's pose, timing, size and place in the cel; its facing is what to fix). SCALE AND BASELINE (keep exactly): the feet stand on pixel row 116 of the cel (the top row is 0) in every standing cel; the body is 76 to 81 px tall from crown to soles in the idle and walk (a weapon's or a wing's tip not counted), the same as the current rear sheet's cels and the front's. The last set came back about a fifth smaller than asked and had to be scaled up: draw it at this size. The hurt and dead rows keep the same ground line. FACING: in the rear-right three-quarter view the board's camera sees a hero walking away: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance up the board. No face, no eyes, no visor or muzzle, no chest. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Arc Blade: the attack row's in-betweens, drawn between the NEW keys once they land (the numbers below are the current keys'; keep the new keys' size and place).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/arc-blade-base-rear.png: one row of two cels, each 184 × 117 transparent RGBA, side by side (368 × 117 in all). These are the Arc Blade's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_arc_blade_back.png. REFERENCES (attach them): src/art/units/hero_res_arc_blade_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_arc_blade.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 86 px tall in the left cel (between the keys' 90 and 83) and about 78 px in the right (between 77 and 78): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Arc Blade: the attack2 row's in-betweens, drawn between the NEW keys once they land (the numbers below are the current keys'; keep the new keys' size and place).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/arc-blade-base-rear-alternate.png: one row of two cels, each 184 × 117 transparent RGBA, side by side (368 × 117 in all). These are the Arc Blade's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_arc_blade_back.png. REFERENCES (attach them): src/art/units/hero_res_arc_blade_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_arc_blade_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 86 px tall in the left cel (between the keys' 87 and 85) and about 77 px in the right (between 74 and 80): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Arc Blade (awakened)

Its rear sheet (`src/art/awakened/awakened_arcBlade_back.png`). Its 28 cels, then its in-between strips.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Redraw the rear view of the awakened Arc Blade so it reads as walking away up the board, seen from behind. Today his back and cape face away, but his helmet is turned to the right with its glowing visor at its edge, so he still reads three-quarter. Turn the helmet AWAY with the body: we see the back of the helmet and its crest, never the visor or its glow. Save under art-source/rear-views/arc-blade-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 158 × 119 transparent RGBA, one native cel; these take the place of the cels now in that folder. REFERENCES (attach them): src/art/awakened/awakened_arcBlade.png (the front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_arcBlade_back.png (the current rear: each cel's pose, timing, size and place in the cel; its facing is what to fix). SCALE AND BASELINE (keep exactly): the feet stand on pixel row 118 of the cel (the top row is 0) in every standing cel; the body is 72 to 74 px tall from crown to soles in the idle and walk (a weapon's or a wing's tip not counted), the same as the current rear sheet's cels and the front's. The last set came back about a fifth smaller than asked and had to be scaled up: draw it at this size. The hurt and dead rows keep the same ground line. FACING: in the rear-right three-quarter view the board's camera sees a hero walking away: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance up the board. No face, no eyes, no visor or muzzle, no chest. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Arc Blade (awakened): the attack row's in-betweens, drawn between the NEW keys once they land (the numbers below are the current keys'; keep the new keys' size and place).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/arc-blade-awakened-rear.png: one row of two cels, each 158 × 119 transparent RGBA, side by side (316 × 119 in all). These are the awakened Arc Blade's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_arcBlade_back.png. REFERENCES (attach them): src/art/awakened/awakened_arcBlade_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_arcBlade.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 118 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 83 px tall in the left cel (between the keys' 88 and 78) and about 81 px in the right (between 80 and 82): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Arc Blade (awakened): the attack2 row's in-betweens, drawn between the NEW keys once they land (the numbers below are the current keys'; keep the new keys' size and place).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/arc-blade-awakened-rear-alternate.png: one row of two cels, each 158 × 119 transparent RGBA, side by side (316 × 119 in all). These are the awakened Arc Blade's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_arcBlade_back.png. REFERENCES (attach them): src/art/awakened/awakened_arcBlade_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_arcBlade_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 118 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 91 px tall in the left cel (between the keys' 91 and 91) and about 80 px in the right (between 80 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Astral Sphinx (awakened)

Its rear sheet (`src/art/awakened/awakened_astralSphinx_back.png`). Its 28 cels.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Redraw the rear view of the awakened Astral Sphinx so it reads as walking away up the board, seen from behind. Today her body faces away, but her head is turned to the right, nearly side-on, her face showing. Turn the head AWAY with the body, up the board: we see the back of her head and crown and the backs of her wings, never her face. Save under art-source/rear-views/astral-sphinx-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 150 × 128 transparent RGBA, one native cel; these take the place of the cels now in that folder. REFERENCES (attach them): src/art/awakened/awakened_astralSphinx.png (the front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_astralSphinx_back.png (the current rear: each cel's pose, timing, size and place in the cel; its facing is what to fix). SCALE AND BASELINE (keep exactly): the feet stand on pixel row 127 of the cel (the top row is 0) in every standing cel; the body is 73 to 75 px tall from crown to soles in the idle and walk (a weapon's or a wing's tip not counted), the same as the current rear sheet's cels and the front's. The last set came back about a fifth smaller than asked and had to be scaled up: draw it at this size. The hurt and dead rows keep the same ground line. FACING: in the rear-right three-quarter view the board's camera sees a hero walking away: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance up the board. No face, no eyes, no visor or muzzle, no chest. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Astrax

Its rear sheet (`src/art/units/mythic_astrax_back.png`). Its 28 cels, then its in-between strips.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Redraw the rear view of Astrax so it reads as walking away up the board, seen from behind. Today his head is turned away, but his long body still runs across the picture to the right. Turn the WHOLE beast to run up and away: the body foreshortened into the distance, the haunches and tail nearest us, the back and the neck leading up the board, the head and antler crown seen from behind at the far end; never side-on. Save under art-source/rear-views/astrax/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 180 × 150 transparent RGBA, one native cel; these take the place of the cels now in that folder. REFERENCES (attach them): src/art/units/mythic_astrax.png (the front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/mythic_astrax_back.png (the current rear: each cel's pose, timing, size and place in the cel; its facing is what to fix). SCALE AND BASELINE (keep exactly): the feet stand on pixel row 145 of the cel (the top row is 0) in every standing cel; the body is 83 to 94 px tall from crown to soles in the idle and walk (a weapon's or a wing's tip not counted), the same as the current rear sheet's cels and the front's. The last set came back about a fifth smaller than asked and had to be scaled up: draw it at this size. The hurt and dead rows keep the same ground line. FACING: in the rear-right three-quarter view the board's camera sees a hero walking away: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance up the board. No face, no eyes, no visor or muzzle, no chest. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Astrax: the attack row's in-betweens, drawn between the NEW keys once they land (the numbers below are the current keys'; keep the new keys' size and place).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/astrax-rear.png: one row of two cels, each 180 × 150 transparent RGBA, side by side (360 × 150 in all). These are Astrax's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/mythic_astrax_back.png. REFERENCES (attach them): src/art/units/mythic_astrax_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/mythic_astrax.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 145 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 91 px tall in the left cel (between the keys' 86 and 96) and about 91 px in the right (between 93 and 89): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

Astrax: the attack2 row's in-betweens, drawn between the NEW keys once they land (the numbers below are the current keys'; keep the new keys' size and place).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/astrax-rear-alternate.png: one row of two cels, each 180 × 150 transparent RGBA, side by side (360 × 150 in all). These are Astrax's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/mythic_astrax_back.png. REFERENCES (attach them): src/art/units/mythic_astrax_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/mythic_astrax_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 145 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 98 px tall in the left cel (between the keys' 98 and 98) and about 96 px in the right (between 101 and 92): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### The rear attack in-betweens

##### Archer

The attack row (`archer-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/archer-rear.png: one row of two cels, each 138 × 104 transparent RGBA, side by side (276 × 104 in all). These are the Archer's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_samurai_archer_back.png. REFERENCES (attach them): src/art/units/hero_samurai_archer_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_samurai_archer.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 76 px tall in the left cel (between the keys' 76 and 77) and about 76 px in the right (between 76 and 76): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`archer-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/archer-rear-alternate.png: one row of two cels, each 138 × 104 transparent RGBA, side by side (276 × 104 in all). These are the Archer's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_samurai_archer_back.png. REFERENCES (attach them): src/art/units/hero_samurai_archer_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_samurai_archer_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 76 px tall in the left cel (between the keys' 75 and 77) and about 76 px in the right (between 77 and 76): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Astral Sphinx

The attack row (`astral-sphinx-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/astral-sphinx-base-rear.png: one row of two cels, each 204 × 125 transparent RGBA, side by side (408 × 125 in all). These are the Astral Sphinx's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_astral_sphinx_back.png. REFERENCES (attach them): src/art/units/hero_res_astral_sphinx_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_astral_sphinx.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 123 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 60 px tall in the left cel (between the keys' 51 and 68) and about 64 px in the right (between 66 and 63): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`astral-sphinx-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/astral-sphinx-base-rear-alternate.png: one row of two cels, each 204 × 125 transparent RGBA, side by side (408 × 125 in all). These are the Astral Sphinx's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_astral_sphinx_back.png. REFERENCES (attach them): src/art/units/hero_res_astral_sphinx_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_astral_sphinx_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 123 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 94 px tall in the left cel (between the keys' 88 and 99) and about 94 px in the right (between 100 and 89): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Barbarian

The attack row (`barbarian-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/barbarian-base-rear.png: one row of two cels, each 154 × 133 transparent RGBA, side by side (308 × 133 in all). These are the Barbarian's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_barbarian_back.png. REFERENCES (attach them): src/art/units/hero_res_barbarian_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_barbarian.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 132 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 96 px tall in the left cel (between the keys' 94 and 98) and about 80 px in the right (between 83 and 77): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Barbarian (awakened)

The attack row (`barbarian-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/barbarian-awakened-rear.png: one row of two cels, each 152 × 122 transparent RGBA, side by side (304 × 122 in all). These are the awakened Barbarian's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_barbarian_back.png. REFERENCES (attach them): src/art/awakened/awakened_barbarian_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_barbarian.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 121 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 100 px tall in the left cel (between the keys' 99 and 100) and about 76 px in the right (between 72 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`barbarian-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/barbarian-awakened-rear-alternate.png: one row of two cels, each 152 × 122 transparent RGBA, side by side (304 × 122 in all). These are the awakened Barbarian's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_barbarian_back.png. REFERENCES (attach them): src/art/awakened/awakened_barbarian_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_barbarian_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 121 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 102 px tall in the left cel (between the keys' 97 and 107) and about 89 px in the right (between 98 and 80): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Buccaneer (awakened)

The attack row (`buccaneer-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/buccaneer-awakened-rear.png: one row of two cels, each 156 × 104 transparent RGBA, side by side (312 × 104 in all). These are the awakened Buccaneer's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_buccaneer_back.png. REFERENCES (attach them): src/art/awakened/awakened_buccaneer_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_buccaneer.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 84 px tall in the left cel (between the keys' 84 and 83) and about 81 px in the right (between 81 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`buccaneer-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/buccaneer-awakened-rear-alternate.png: one row of two cels, each 156 × 104 transparent RGBA, side by side (312 × 104 in all). These are the awakened Buccaneer's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_buccaneer_back.png. REFERENCES (attach them): src/art/awakened/awakened_buccaneer_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_buccaneer_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 84 px tall in the left cel (between the keys' 84 and 84) and about 84 px in the right (between 84 and 83): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Demon Swordsman

The attack row (`demon-swordsman-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/demon-swordsman-base-rear.png: one row of two cels, each 192 × 116 transparent RGBA, side by side (384 × 116 in all). These are the Demon Swordsman's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_demon_swordsman_back.png. REFERENCES (attach them): src/art/units/hero_res_demon_swordsman_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_demon_swordsman.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 75 px tall in the left cel (between the keys' 81 and 69) and about 78 px in the right (between 80 and 75): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`demon-swordsman-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/demon-swordsman-base-rear-alternate.png: one row of two cels, each 192 × 116 transparent RGBA, side by side (384 × 116 in all). These are the Demon Swordsman's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_demon_swordsman_back.png. REFERENCES (attach them): src/art/units/hero_res_demon_swordsman_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_demon_swordsman_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 85 px tall in the left cel (between the keys' 85 and 85) and about 73 px in the right (between 66 and 80): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Demon Swordsman (awakened)

The attack row (`demon-swordsman-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/demon-swordsman-awakened-rear.png: one row of two cels, each 174 × 128 transparent RGBA, side by side (348 × 128 in all). These are the awakened Demon Swordsman's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_demonSwordsman_back.png. REFERENCES (attach them): src/art/awakened/awakened_demonSwordsman_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_demonSwordsman.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 127 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 84 px tall in the left cel (between the keys' 92 and 75) and about 78 px in the right (between 76 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`demon-swordsman-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/demon-swordsman-awakened-rear-alternate.png: one row of two cels, each 174 × 128 transparent RGBA, side by side (348 × 128 in all). These are the awakened Demon Swordsman's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_demonSwordsman_back.png. REFERENCES (attach them): src/art/awakened/awakened_demonSwordsman_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_demonSwordsman_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 127 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 97 px tall in the left cel (between the keys' 92 and 102) and about 88 px in the right (between 81 and 95): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Dhampir

The attack row (`dhampir-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dhampir-base-rear.png: one row of two cels, each 144 × 105 transparent RGBA, side by side (288 × 105 in all). These are the Dhampir's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_dhampir_back.png. REFERENCES (attach them): src/art/units/hero_res_dhampir_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_dhampir.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 102 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 73 px tall in the left cel (between the keys' 73 and 73) and about 72 px in the right (between 72 and 73): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`dhampir-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dhampir-base-rear-alternate.png: one row of two cels, each 144 × 105 transparent RGBA, side by side (288 × 105 in all). These are the Dhampir's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_dhampir_back.png. REFERENCES (attach them): src/art/units/hero_res_dhampir_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_dhampir_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 86 px tall in the left cel (between the keys' 86 and 86) and about 84 px in the right (between 83 and 84): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Dread Pirate

The attack row (`dread-pirate-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dread-pirate-base-rear.png: one row of two cels, each 176 × 104 transparent RGBA, side by side (352 × 104 in all). These are the Dread Pirate's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_dread_pirate_back.png. REFERENCES (attach them): src/art/units/hero_res_dread_pirate_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_dread_pirate.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 76 px tall in the left cel (between the keys' 79 and 74) and about 74 px in the right (between 76 and 71): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`dread-pirate-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dread-pirate-base-rear-alternate.png: one row of two cels, each 176 × 104 transparent RGBA, side by side (352 × 104 in all). These are the Dread Pirate's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_dread_pirate_back.png. REFERENCES (attach them): src/art/units/hero_res_dread_pirate_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_dread_pirate_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 84 px tall in the left cel (between the keys' 86 and 82) and about 78 px in the right (between 80 and 77): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Dread Pirate (awakened)

The attack row (`dread-pirate-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dread-pirate-awakened-rear.png: one row of two cels, each 124 × 104 transparent RGBA, side by side (248 × 104 in all). These are the awakened Dread Pirate's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_dreadPirate_back.png. REFERENCES (attach them): src/art/awakened/awakened_dreadPirate_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_dreadPirate.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 82 px tall in the left cel (between the keys' 83 and 81) and about 80 px in the right (between 79 and 82): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`dread-pirate-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/dread-pirate-awakened-rear-alternate.png: one row of two cels, each 124 × 104 transparent RGBA, side by side (248 × 104 in all). These are the awakened Dread Pirate's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_dreadPirate_back.png. REFERENCES (attach them): src/art/awakened/awakened_dreadPirate_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_dreadPirate_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 80 and 80) and about 86 px in the right (between 87 and 84): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Knight

The attack row (`knight-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/knight-base-rear.png: one row of two cels, each 152 × 116 transparent RGBA, side by side (304 × 116 in all). These are the Knight's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_soldier_back.png. REFERENCES (attach them): src/art/units/hero_soldier_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_soldier.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 81 px tall in the left cel (between the keys' 76 and 86) and about 78 px in the right (between 79 and 76): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`knight-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/knight-base-rear-alternate.png: one row of two cels, each 152 × 116 transparent RGBA, side by side (304 × 116 in all). These are the Knight's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_soldier_back.png. REFERENCES (attach them): src/art/units/hero_soldier_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 89 px tall in the left cel (between the keys' 88 and 90) and about 76 px in the right (between 71 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Knight (awakened)

The attack row (`knight-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/knight-awakened-rear.png: one row of two cels, each 152 × 116 transparent RGBA, side by side (304 × 116 in all). These are the awakened Knight's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_knight_back.png. REFERENCES (attach them): src/art/awakened/awakened_knight_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_knight.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 85 px tall in the left cel (between the keys' 79 and 91) and about 84 px in the right (between 84 and 84): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`knight-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/knight-awakened-rear-alternate.png: one row of two cels, each 152 × 116 transparent RGBA, side by side (304 × 116 in all). These are the awakened Knight's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_knight_back.png. REFERENCES (attach them): src/art/awakened/awakened_knight_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_knight_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 89 px tall in the left cel (between the keys' 88 and 90) and about 84 px in the right (between 75 and 93): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Kunoichi

The attack row (`kunoichi-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/kunoichi-base-rear.png: one row of two cels, each 148 × 101 transparent RGBA, side by side (296 × 101 in all). These are the Kunoichi's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_kunoichi_back.png. REFERENCES (attach them): src/art/units/hero_res_kunoichi_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_kunoichi.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 100 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 82 and 78) and about 78 px in the right (between 78 and 79): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`kunoichi-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/kunoichi-base-rear-alternate.png: one row of two cels, each 148 × 101 transparent RGBA, side by side (296 × 101 in all). These are the Kunoichi's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_kunoichi_back.png. REFERENCES (attach them): src/art/units/hero_res_kunoichi_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_kunoichi_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 100 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 79 px tall in the left cel (between the keys' 79 and 79) and about 78 px in the right (between 78 and 77): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Kunoichi (awakened)

The attack row (`kunoichi-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/kunoichi-awakened-rear.png: one row of two cels, each 126 × 105 transparent RGBA, side by side (252 × 105 in all). These are the awakened Kunoichi's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_kunoichi_back.png. REFERENCES (attach them): src/art/awakened/awakened_kunoichi_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_kunoichi.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 104 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 78 px tall in the left cel (between the keys' 77 and 78) and about 75 px in the right (between 75 and 75): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`kunoichi-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/kunoichi-awakened-rear-alternate.png: one row of two cels, each 126 × 105 transparent RGBA, side by side (252 × 105 in all). These are the awakened Kunoichi's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_kunoichi_back.png. REFERENCES (attach them): src/art/awakened/awakened_kunoichi_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_kunoichi_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 104 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 78 and 82) and about 80 px in the right (between 81 and 78): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Lancer (awakened)

The attack row (`lancer-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/lancer-awakened-rear.png: one row of two cels, each 142 × 126 transparent RGBA, side by side (284 × 126 in all). These are the awakened Lancer's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_lancer_back.png. REFERENCES (attach them): src/art/awakened/awakened_lancer_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_lancer.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 125 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 85 px tall in the left cel (between the keys' 89 and 81) and about 79 px in the right (between 77 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`lancer-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/lancer-awakened-rear-alternate.png: one row of two cels, each 142 × 126 transparent RGBA, side by side (284 × 126 in all). These are the awakened Lancer's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_lancer_back.png. REFERENCES (attach them): src/art/awakened/awakened_lancer_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_lancer_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 125 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 82 px tall in the left cel (between the keys' 81 and 82) and about 85 px in the right (between 92 and 78): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Mercenary (awakened)

The attack row (`mercenary-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/mercenary-awakened-rear.png: one row of two cels, each 162 × 112 transparent RGBA, side by side (324 × 112 in all). These are the awakened Mercenary's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_mercenary_back.png. REFERENCES (attach them): src/art/awakened/awakened_mercenary_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_mercenary.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 111 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 86 px tall in the left cel (between the keys' 88 and 84) and about 84 px in the right (between 81 and 88): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`mercenary-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/mercenary-awakened-rear-alternate.png: one row of two cels, each 162 × 112 transparent RGBA, side by side (324 × 112 in all). These are the awakened Mercenary's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_mercenary_back.png. REFERENCES (attach them): src/art/awakened/awakened_mercenary_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_mercenary_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 111 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 82 px tall in the left cel (between the keys' 81 and 82) and about 90 px in the right (between 93 and 86): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Reaper

The attack row (`reaper-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/reaper-rear.png: one row of two cels, each 160 × 106 transparent RGBA, side by side (320 × 106 in all). These are the Reaper's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_reaper_back.png. REFERENCES (attach them): src/art/units/hero_res_reaper_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_reaper.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 105 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 76 px tall in the left cel (between the keys' 79 and 74) and about 70 px in the right (between 60 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`reaper-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/reaper-rear-alternate.png: one row of two cels, each 160 × 106 transparent RGBA, side by side (320 × 106 in all). These are the Reaper's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_reaper_back.png. REFERENCES (attach them): src/art/units/hero_res_reaper_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_reaper_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 105 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 83 and 77) and about 80 px in the right (between 83 and 77): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Rifle Bot

The attack row (`rifle-bot-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/rifle-bot-rear.png: one row of two cels, each 140 × 107 transparent RGBA, side by side (280 × 107 in all). These are the Rifle Bot's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_rifle_bot_back.png. REFERENCES (attach them): src/art/units/hero_res_rifle_bot_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_rifle_bot.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 106 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 82 px tall in the left cel (between the keys' 81 and 82) and about 80 px in the right (between 81 and 80): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`rifle-bot-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/rifle-bot-rear-alternate.png: one row of two cels, each 140 × 107 transparent RGBA, side by side (280 × 107 in all). These are the Rifle Bot's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_rifle_bot_back.png. REFERENCES (attach them): src/art/units/hero_res_rifle_bot_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_rifle_bot_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 106 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 82 px tall in the left cel (between the keys' 85 and 80) and about 80 px in the right (between 80 and 80): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Time Witch (awakened)

The attack row (`time-witch-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/time-witch-awakened-rear.png: one row of two cels, each 146 × 100 transparent RGBA, side by side (292 × 100 in all). These are the awakened Time Witch's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_timeWitch_back.png. REFERENCES (attach them): src/art/awakened/awakened_timeWitch_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_timeWitch.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 99 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 78 px tall in the left cel (between the keys' 76 and 79) and about 80 px in the right (between 80 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`time-witch-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/time-witch-awakened-rear-alternate.png: one row of two cels, each 146 × 100 transparent RGBA, side by side (292 × 100 in all). These are the awakened Time Witch's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_timeWitch_back.png. REFERENCES (attach them): src/art/awakened/awakened_timeWitch_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_timeWitch_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 99 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 82 and 79) and about 84 px in the right (between 85 and 82): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Vampire Lord

The attack row (`vampire-lord-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/vampire-lord-base-rear.png: one row of two cels, each 156 × 118 transparent RGBA, side by side (312 × 118 in all). These are the Vampire Lord's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_vampire_lord_back.png. REFERENCES (attach them): src/art/units/hero_res_vampire_lord_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_vampire_lord.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 74 px tall in the left cel (between the keys' 76 and 73) and about 74 px in the right (between 71 and 76): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`vampire-lord-base-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/vampire-lord-base-rear-alternate.png: one row of two cels, each 156 × 118 transparent RGBA, side by side (312 × 118 in all). These are the Vampire Lord's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_vampire_lord_back.png. REFERENCES (attach them): src/art/units/hero_res_vampire_lord_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_vampire_lord_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 83 px tall in the left cel (between the keys' 88 and 78) and about 84 px in the right (between 83 and 84): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Werewolf

The attack row (`werewolf-base-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/werewolf-base-rear.png: one row of two cels, each 172 × 114 transparent RGBA, side by side (344 × 114 in all). These are the Werewolf's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_werewolf_back.png. REFERENCES (attach them): src/art/units/hero_res_werewolf_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_werewolf.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 113 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 85 px tall in the left cel (between the keys' 85 and 85) and about 79 px in the right (between 81 and 77): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Werewolf (awakened)

The attack row (`werewolf-awakened-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/werewolf-awakened-rear.png: one row of two cels, each 150 × 118 transparent RGBA, side by side (300 × 118 in all). These are the awakened Werewolf's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_werewolf_back.png. REFERENCES (attach them): src/art/awakened/awakened_werewolf_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_werewolf.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 82 px tall in the left cel (between the keys' 85 and 80) and about 79 px in the right (between 79 and 79): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`werewolf-awakened-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/werewolf-awakened-rear-alternate.png: one row of two cels, each 150 × 118 transparent RGBA, side by side (300 × 118 in all). These are the awakened Werewolf's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/awakened/awakened_werewolf_back.png. REFERENCES (attach them): src/art/awakened/awakened_werewolf_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_werewolf_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 90 px tall in the left cel (between the keys' 86 and 93) and about 90 px in the right (between 93 and 88): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

##### Werewolf's red look

The attack row (`werewolf-the-red-look-rear.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/werewolf-the-red-look-rear.png: one row of two cels, each 156 × 118 transparent RGBA, side by side (312 × 118 in all). These are the Werewolf's red look's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/units/hero_res_werewolf_awakened_back.png. REFERENCES (attach them): src/art/units/hero_res_werewolf_awakened_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_werewolf_awakened.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 80 px tall in the left cel (between the keys' 79 and 81) and about 84 px in the right (between 84 and 85): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

The attack2 row (`werewolf-the-red-look-rear-alternate.png`):

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/werewolf-the-red-look-rear-alternate.png: one row of two cels, each 156 × 118 transparent RGBA, side by side (312 × 118 in all). These are the Werewolf's red look's alternate attack (attack2) in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/hero_res_werewolf_awakened_back.png. REFERENCES (attach them): src/art/units/hero_res_werewolf_awakened_back.png: its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/hero_res_werewolf_awakened_attack2.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 94 px tall in the left cel (between the keys' 94 and 94) and about 90 px in the right (between 92 and 89): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

### The quest board (`art/quest-board`)

The quest menu is a village notice board with papers nailed to it (`docs/notes/quest-board.md`). The owner wants it "rustic, made of wood, like a quest board would really look in medieval times. The papers should look like parchment, with some damage to the edges, worn like old paper." Until this art lands, everything here is drawn in CSS (`src/questBoard.css`). Each image below replaces one stand-in.

Every image goes on the branch `art/quest-board`, under `art-source/quest-board/`. Each is a single PNG with a transparent background, in the game's style: dark gothic fantasy, hand-painted, warm candlelit colour, original work. Paint no text, letters or numbers on any of them: the game writes the quest's words over each paper in its own hand-lettered type.

Each paper comes in two states, because the owner wants to see at a glance whether a paper has been looked at:

- **Sealed:** not yet read. It is closed its kind's way:
  - a letter's wax seal unbroken;
  - a scroll tied with a ribbon and sealed;
  - a slip folded;
  - the rest with a corner folded over.
- **Open:** read and taken up, the paper flat. The game draws the broken seal and the nail's small flag over it.

The two versions of a paper have the same canvas, edges, colour and light, so they swap in place. The papers are seen straight on and untilted (the game tilts and nails them). Each keeps a clear, plain middle where the words go.

For the mood, see `src/art/war-table/quest-note.webp` and `src/art/war-table/quest-bundle.webp`.

#### The board

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/board.png, 1080 × 1560 px, PNG with a transparent background around the board. A medieval village notice board seen straight on and upright, as it would really stand in a village square. Two rough-hewn wooden posts, one on each side, running from the bottom of the canvas up to a small pitched roof of weathered wooden shingles, with a carved header beam under the roof. Between the posts, a panel of rough, weathered vertical planks with visible grain, knots, splits and uneven seams. Two dark iron straps run across the planks, held with square iron nails. Old nail holes and a few torn scraps of earlier notices are still nailed to the wood. There is weather staining, and a little green moss at the foot of the planks and the posts. The middle of the panel is clear of anything large: the game nails its own papers there. Soft warm light from the upper left. Dark gothic fantasy, hand-painted, rich colour, matching the war table's painted pieces (src/art/war-table/quest-note.webp). No text, no papers with writing, no logos. Original work.
```

#### The papers open (read and taken up)

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-parchment.png, 600 × 780 px, PNG with a transparent background. One sheet of aged parchment seen flat and straight on: yellowed and stained, foxed with small brown spots, darker towards its edges. Its edges are torn, nicked and uneven, one corner dog-eared and curled a little, with soft creases where it was once folded. A small hole at its top middle where a nail goes. Its middle is plain and even so the game can write a quest over it: no text, no seal. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-notice.png, 600 × 740 px, PNG with a transparent background. A torn public notice of thin, aged parchment seen flat and straight on: its bottom edge ragged where it was torn from a larger sheet, its sides nicked, a crease down its middle, water stains, foxing spots and a faint grubby thumbprint. A small hole at its top middle where a nail goes. Its middle is plain and even so the game can write over it: no text, no ruled lines. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-letter.png, 640 × 560 px, PNG with a transparent background. An opened letter of heavy aged parchment seen flat and straight on: two fold creases across it, worn and slightly torn edges, foxing spots and a tea-coloured stain at one corner. At its bottom middle, the mark where its red wax seal sat (the game draws the broken seal over it). A small hole at its top middle where a nail goes. Leave its upper two thirds plain and even so the game can write the letter: no text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-wanted.png, 560 × 800 px, PNG with a transparent background. A wanted poster on coarse, fibrous, yellow-brown paper seen flat and straight on: a dark printed double border, nail-torn and nicked corners, a little scorch at one edge, foxing and grime. A small hole at its top middle where a nail goes. Leave a space for a heading at the top and all the inside plain, so the game writes the WANTED heading and the quest itself: no letters, no portrait. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-scroll.png, 760 × 600 px, PNG with a transparent background. An aged parchment scroll unrolled and seen flat and straight on. Its top and bottom are rolled round dark, worn wooden rods. The parchment between them is yellowed, slightly wavy and foxed, its side edges worn and nicked. At its middle, the mark where its ribbon and seal were (the game draws the broken seal over it). The unrolled middle is plain and even so the game can write over it: no text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-card.png, 520 × 420 px, PNG with a transparent background. A small torn slip of aged parchment seen flat and straight on, as a passer-by might leave: torn roughly on every side, a crease across its middle where it was folded, a few foxing spots and a grubby edge. A small hole at its top middle where a nail goes. Its middle is plain so the game can write over it: no text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

#### The papers sealed (not yet read)

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-parchment-sealed.png, 600 × 780 px, PNG with a transparent background. The same aged parchment as art-source/quest-board/paper-parchment.png (the same torn, stained edges, foxing and light), but not yet read: its top right corner folded down towards the viewer, showing the paper's paler, rougher back. Keep the middle plain so the game can write the title over it. No text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-notice-sealed.png, 600 × 740 px, PNG with a transparent background. The same torn parchment notice as art-source/quest-board/paper-notice.png, but not yet read: its top right corner folded down towards the viewer, showing the rougher back of the paper. Keep the middle plain so the game can write over it. No text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-letter-sealed.png, 640 × 560 px, PNG with a transparent background. The same aged parchment letter as art-source/quest-board/paper-letter.png, but folded shut and not yet read: seen straight on as a folded letter, its top flap folded down over the front, closed with an unbroken red wax seal pressed with a small crest at its middle. Worn, slightly torn edges and foxing as on the open letter. Leave the plain front above the seal so the game can write the title on it. No text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-wanted-sealed.png, 560 × 800 px, PNG with a transparent background. The same coarse wanted poster as art-source/quest-board/paper-wanted.png, with its dark printed double border, nicked corners and grime, but not yet read: its top right corner folded down towards the viewer. Keep the inside plain so the game writes the heading and the quest. No letters, no portrait. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-scroll-sealed.png, 760 × 600 px, PNG with a transparent background. The same aged parchment scroll and worn wooden rods as art-source/quest-board/paper-scroll.png, but tied shut and not yet read: a faded red ribbon tied round its middle, with an unbroken red wax seal on the knot. Leave a plain band of parchment above the ribbon so the game can write the title. No text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-card-sealed.png, 520 × 420 px, PNG with a transparent background. The same small torn parchment slip as art-source/quest-board/paper-card.png, but folded shut and not yet read: its top half folded down over its front along the crease, the fold's edge lifting a little and casting a soft shadow. Leave its front plain so the game can write the title. No text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

#### The seal, the nail and its flag, the stamp and the scraps

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/seal.png, 384 × 128 px, PNG with a transparent background. Three red wax seals in a row, each about 110 px across, with clear gaps between them. On the left, a whole seal, unbroken, pressed with a small crest of a keep's tower. In the middle, the same seal cracked across with a jagged break but still in one piece. On the right, the same seal broken into two halves, pulled a little apart and tilted, with a few crumbs of wax between them. Deep red, slightly dusty old wax with a soft highlight at the upper left and a soft shadow. Dark gothic fantasy, hand-painted. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/nail.png, 96 × 96 px, PNG with a transparent background. One hand-forged iron nail seen from above and a little to the front, driven in: its square-ish, hammered head dark grey with a little rust at its rim and a dull highlight at the upper left, and a small soft shadow falling down and to the right. Centred, filling about half the canvas. Dark gothic fantasy, hand-painted. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/nail-flag.png, 96 × 96 px, PNG with a transparent background. A small, frayed triangular scrap of green cloth, about 40 × 28 px, tied to a short thread, as if hung from a nail to mark a quest taken up. Its tip points right, with a little ripple in the cloth. Placed so its tied end is at the left middle of the canvas. Dark gothic fantasy, hand-painted, soft warm light from the upper left. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/stamp.png, 640 × 240 px, PNG with a transparent background. A rubber-stamp impression in deep red ink, seen flat and straight on (the game tilts it): a rectangular double-ruled border with worn, uneven, slightly blotted ink, thinner at one corner as an old stamp prints on rough parchment. The inside of the border is left empty so the game writes the word "Complete" in it. No letters. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/scraps.png, 960 × 240 px, PNG with a transparent background. A row of four small torn scraps of aged parchment, each about 200 × 140 px with clear gaps between them. Each is the jagged top corner left under a nail when a paper is ripped off a notice board: one of yellowed parchment, one of thin notice parchment, one of coarse wanted-poster paper, one of heavy letter parchment. Each has a nail hole near its top middle, ragged torn edges below, foxing and stains. Dark gothic fantasy, hand-painted, soft warm light from the upper left. No text. Original work.
```

### Blinded, the new ailment (`art/eidolon-riders`)

Aurelan's call now blinds the foes it leaves standing, a new ailment with no painted look yet; the silence's ring and the curse's eye stand in, recoloured gold. Its sheet follows the other ailments' sheets (`docs/notes/status-fx-art-brief.md`). References: `src/art/fx/status/atlas.png`, rows 7 and 10 (a halo's size and placing, and the soft painted loop to match).

```text
Repo Hpatter9/legends-of-the-fall, branch art/eidolon-riders. Save one sprite sheet, art-source/eidolon-riders/blind.png: 1536 x 512 px, a grid of square 256 x 256 cells on a FULLY TRANSPARENT background, two rows. Cinematic hand-painted fantasy game visual effect, the same painted style as a high-end mobile RPG's spell effects: soft painterly brushwork, glowing cores, crisp readable silhouettes, luminous colour, bold shapes that read at a small size. Viewed from a 3/4 isometric angle (camera about 30 degrees above the ground), matching small pixel-art fighters about 40 to 60 px tall on the phone. Each effect centred in its cell with about 8% clear margin. ROW 1 (six cells, a seamless loop, played at about 120 ms a frame): "Blinded", a halo that sits over a fighter's eyes and brow: a dazzling band of gold-white sunlight across where the eyes would be, with two or three short rays flaring out at each side and small bright motes swirling round it, pulsing brighter and softer through the loop so it reads as a glare that will not clear. Keep it open and light, never a solid bar: the fighter's head shows through it. ROW 2 (one cell, the first cell of the row; leave the other five empty): the icon, drawn about 14 px across inside a dark round chip with a gold rim (the game draws the chip): a single bold symbol filling the cell, an open eye with a starburst of white-gold light striking across it, with a dark edge so it reads at that size. Palette: dawn gold #ffe08a, white-gold core #fff6d8, warm amber #d89a2a, soft dark edge. No characters, no ground, no background, no text, no frame borders. Original work.
```

## Done (kept for reference, nothing to paint)

**Rear views drawn again and the side-on rears (REAR-AUDIT), painted (PR #803) and wired in (REAR-ART, `docs/notes/rear-art.md`):** the 925
cels in `art-source/rear-views/` laid into 37 rear sheets by `tools/rear-audit/pack.py` (the base Strigoi's with #771's by
`tools/attack-redraw/pack-vampire-wings.py`), each set scaled as one to its sheet's body height about its feet, as most came back drawn
smaller than asked; the Inquisitor's walk 7 and 8; and Orrun's rear alternate in-betweens (`art-source/hero-attack-inbetweens/orrun-rear-alternate.png`,
packed by `tools/attack-redraw/pack-hero-inbetweens.py`). The rear attack in-betweens drawn for the old rear attacks were taken out. The
prompts stay in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`.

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
