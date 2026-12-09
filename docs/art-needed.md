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
| 2 | **Rear attack in-betweens: the awakened Demon Swordsman's attack** (REAR-ART 2) | 1 strip of two cels, **sent back twice**: the right cel's blade is still dark and thin where the keys' broad sword glows red, and the cape still lacks its holes (the grey fringe and the dull cape were fixed) | [rear-art-2, "Demon Swordsman (awakened)"](notes/rear-art-prompts.md#demon-swordsman-awakened) | `art/rear-art-2` | The two drawn steps between the keys of his rear attack. Until it lands, that attack plays its four keys (his attack2's strip is in) |
| 2 | **Calm standing idles: Ayame and Edmund** (CALM-IDLES) | 2 idle strips of four cels, **sent back**: Ayame (front, the second time: the long red scarf still missing and the colours still darker than the sheet; the blades are right now) and Edmund the Tyrant (front: frames 2 and 3 slide the whole figure about 4 px left; and the armour came back gold and grey, not the sheet's red and black) | [calm-idles](notes/calm-idles-art-prompts.md) | `art/calm-idles` | The two heroes the audit still flags. Until they land, each holds its steady frame and breathes in code |
| 1 | **Foe sheet sharpened, sent back again: White Werewolf** (FOE-HIRES) | 1 sheet | [foe-hires, "Army foes"](notes/foe-hires-art-prompts.md#army-foes-artfoe-hires-army) | `art/foe-hires-army` | Painted twice and sent back (FOE-HIRES-WIRE): the second try's walk holds its height, but cels 7 to 11 are painted in another, paler and narrower look with soft half see-through edges, so the walk changes look as it loops. The prompt below ends with the fix. Until it lands, the werewolf keeps its old sheet |
| 3 | **Two new Burning Boons: the Hall's Bellows and the Fire Warden's Bucket** (KEPT-RELICS 5) | 2 icons | [kept-relics-5](notes/kept-relics-5-art-prompts.md) | `art/burning-boons` | The run's two new Boons in Chapter III, The Burning, in place of the Phoenix Feather and the Ember (folded into the king's kept relics). Until they land, each is another Boon's painting recoloured |
| 2 | **The kept relics' icons** (KEPT-RELICS, RELIC-FX) | 17 icons, each with an optional glow layer | [relic-fx, "The 17 relic icons"](notes/relic-fx-art-prompts.md#the-17-relic-icons-artkept-relics) | `art/kept-relics` | The kept relics' pictures, layerable (the object alone, its glow apart) to sit in the animated rarity frames. Until they land, each relic is its frame round a stand-in |
| 3 | **The Reliquary, the Relic Altar and the Unique frame's base** (RELIC-FX) | 3 (the frame's base optional) | [relic-fx](notes/relic-fx-art-prompts.md#the-reliquary-artrelic-fx) | `art/relic-fx` | The Reliquary building's reference painting (the Armoury's render stands in), the Summoning Sanctum's second altar (the heroes' altar stands in), and an optional painted base for the Unique's round Blender frame |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### Rear art 2: the last rear attack in-between (`art/rear-art-2`)

REAR-ART ([rear-art.md](notes/rear-art.md)) wired in the rears of PR #803. PR #836 and #849 drew the three sets again and every rear in-between strip; ART-WIRE heroes ([art-wire-heroes.md](notes/art-wire-heroes.md)) wired them in, all but one: the awakened Demon Swordsman's attack strip, sent back twice (its prompt opens with what to fix). Until it lands, that attack plays its four keys.

Every number is in pixels of the native cel. **Keep the sizes:** most of PR #803 came back about a fifth smaller than asked and had to be scaled up (`tools/rear-audit/pack.py`). Once a request lands, a builder packs it (`tools/rear-audit/pack.py`, `tools/attack-redraw/pack-hero-inbetweens.py` with the strip's row added to `art-source/hero-attack-inbetweens/sources.json`, then `register-inbetweens.py`).

#### The rear attack in-betweens

##### Demon Swordsman (awakened)

The attack row (`demon-swordsman-awakened-rear.png`):

```text
SENT BACK TWICE (ART-WIRE heroes, from PR #836 and #849): the grey fringe is gone and the cape is bright now, which is right, but the right cel's blade is still dark and thin, a different weapon from the broad sword glowing red in keys 3 and 4; and the cape in both cels still lacks the holes the keys' cape has. Draw the same broad red-glowing blade the keys hold, and the cape with its holes. Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/demon-swordsman-awakened-rear.png: one row of two cels, each 174 × 128 transparent RGBA, side by side (348 × 128 in all). These are the awakened Demon Swordsman's attack in-betweens, seen from BEHIND exactly as in the attack row of src/art/awakened/awakened_demonSwordsman_back.png. REFERENCES (attach them): src/art/awakened/awakened_demonSwordsman_back.png: its attack row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. src/art/attack-inbetweens/awakened_demonSwordsman.png is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row 127 of the cel (the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about 84 px tall in the left cel (between the keys' 92 and 75) and about 78 px in the right (between 76 and 81): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond the motion. One opaque pose per cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

### Calm standing idles (`art/calm-idles`)

CALM-IDLES ([calm-idles.md](notes/calm-idles.md)) calmed 57 restless hero idles in code; PR #837 and #850 painted every one, and ART-WIRE heroes ([art-wire-heroes.md](notes/art-wire-heroes.md)) wired in 55. The two below are still calmed in code, sent back (each prompt opens with what to fix). The calmed ones play only their steady frames, or hold one, and breathe by a small squash and stretch. The real thing is painted: a calm standing idle of four frames for each, breathing, one blink (front views) and at most a small turn of the head, **the weapon in the same hand in every frame**. Every number is measured from the sheet's first idle frame (`python3 tools/calm-idles/prompts.py`): **keep the cel size and the baseline exactly**, or the hero jumps as the idle starts. (Kian and Itzel, whom the owner named, have landed.) The rest of the cast stands still enough already.

#### Ayame (kunoichi)

Ayame, the Kunoichi (front, `hero_res_kunoichi`):

```text
SENT BACK TWICE (ART-WIRE heroes, from PR #837 and #850): the blades are now one in each hand, which is right, but the long red scarf is still missing (a thin dark band at the neck and a small red tassel at the left hand, where the reference has a long bright red scarf round the neck and trailing out to her right), and she is still darker and duller than the sheet: the reference's bright reds came back maroon. Keep the reference frame's long red scarf and its bright colours exactly, and its wide, low stance. Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Ayame, the Kunoichi (hero_res_kunoichi). Save art-source/calm-idles/hero_res_kunoichi/idle-1.png to idle-4.png: four PNGs, each 148 × 101 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_kunoichi.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 100 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 79 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

#### Edmund (tyrant)

Edmund, the Tyrant (front, `hero_res_tyrant`):

```text
SENT BACK (ART-WIRE heroes, from PR #850): frames 2 and 3 slide the whole figure about 4 px to the left (staff, cape and feet together) and frame 4 slides it back, so he shuffles on the spot. Keep the feet and the body in exactly frame 1's place in all four frames: only the breath, a blink and the cape's hem may move. Keep the sheet's own colours too: the reference's armour is red and black, not gold and grey. Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for Edmund, the Tyrant (hero_res_tyrant). Save art-source/calm-idles/hero_res_tyrant/idle-1.png to idle-4.png: four PNGs, each 160 × 111 transparent RGBA, one native cel. REFERENCE (attach it): src/art/units/hero_res_tyrant.png: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose swings): do not copy them. The hero simply stands there, facing as frame 1 of the reference: the same three-quarter front view. MOTION: a slow, gentle breathing loop: the chest and shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or two, and back. The weapon stays in the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep exactly): the feet stand on pixel row 110 of the cel (the top row is 0) in all four frames, planted, never moving; the body is 69 px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure sits where that frame puts it in the cel. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully transparent background. No guides, floor shadows, text or effects beyond the hero's own. Original work.
```

### Foe sheets sharpened: army foes (`art/foe-hires-army`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): the common foes of the first armies, in nearly every wave: they stand at two to three device pixels a sheet pixel in a fight, so they read blocky. Each sheet is painted again at twice the pixel density on the same grid. The rest of these landed and are wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`); the ones below came back with faults and are sent back, each prompt ending with what to fix; until each lands, the foe keeps its old sheet.

#### White Werewolf (the beasts)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the White Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_white.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_white.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-wolfWhite.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. THIRD TRY, fix what the second came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check2-werewolf_white.webp): the walk's height and length now hold, but walk cels 7 to 11 were painted in another look from cels 1 to 6: shaggier and paler fur, no armour, 10 to 17 percent narrower, and with soft feathered edges (about 40 percent of their pixels half see-through, where every other cel of the sheet has none), so the walk changes look at cel 7 and back at cel 1. Paint the whole walk row in the one look of the idle, attack, hurt and dead rows, every cel with crisp hard edges (each pixel fully clear or fully solid), keeping the feet on row 177 and each cel's height and width as the sheet now has them, so the loop runs without a change. Keep everything else the second try got right.
```

### Two new Burning Boons (`art/burning-boons`)

KEPT-RELICS 5 ([kept-relics-5-art-prompts.md](notes/kept-relics-5-art-prompts.md)): the Hall's Bellows and the Fire Warden's Bucket, two run Boons in The Burning.

```text
Repository hpatter9/legends-of-the-fall, branch art/burning-boons. Paint art-source/relics/bellows.png: 256 x 256 pixels, transparent background.
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as the hand-painted relic icons in src/art/relics/ (look at src/art/relics/warDrum.webp and src/art/relics/dragonScale.webp and match them). The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, lit warmly as if by candlelight in a reliquary, with a faint ember red-orange glow behind it. Subject: a great hall's hearth bellows, dark oiled wood boards carved with a small gilded keep, cracked leather folds between them, a scorched brass nozzle with a few live sparks at its tip, a worn leather strap on the handles. Dark gothic fantasy, gilded brass and gold trim. No text, no letters, no frame, no hands, no background scene, no other objects. Original work, no logos, no watermark. 256 x 256.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/burning-boons. Paint art-source/relics/fireBucket.png: 256 x 256 pixels, transparent background.
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as the hand-painted relic icons in src/art/relics/ (look at src/art/relics/warDrum.webp and src/art/relics/dragonScale.webp and match them). The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, lit warmly as if by candlelight in a reliquary, with a faint ember red-orange glow behind it. Subject: a fire warden's leather water bucket, stitched and riveted, banded with blackened iron hoops and a gilded brass rim, the keep's crest painted small on its side and half scorched away, a coiled rope handle, a little water still trembling at its lip catching the ember light. Dark gothic fantasy, gilded brass and gold trim. No text, no letters, no frame, no hands, no background scene, no other objects. Original work, no logos, no watermark. 256 x 256.
```

### The kept relics' icons (`art/kept-relics`)

KEPT-RELICS and RELIC-FX ([relic-fx-art-prompts.md](notes/relic-fx-art-prompts.md)): seventeen relic icons, each the object alone on transparency (the game's animated frame lights it) with an optional glow layer apart.

The prompts of `docs/notes/kept-relics-art-prompts.md` (KEPT-RELICS), each asked for **layerable**: the object alone on transparency, with
no glow, halo or motes round it (the game's living frame lights it), and an **optional** second layer, `<id>-glow.png`, of the glow alone,
so the game can breathe it on its own. Three relics reuse their run relic's painting (Ember of the Great Hall, Phoenix Feather and, until
the owner wants it new, Crown of the First King). Until they land, a relic is its rarity's frame round a stand-in.

#### 1. Squire's Signet (`squireSignet`, Common)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a plain steel signet ring with a small engraved shield on its face, a knight's first ring, slightly scuffed. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/squireSignet.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/squireSignet-glow.png, paint only the object's soft soft warm white glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 2. Barracks Quilt (`barracksQuilt`, Common)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a folded patchwork quilt of red, cream and blue squares, hand-stitched, tied with a twine bow. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/barracksQuilt.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/barracksQuilt-glow.png, paint only the object's soft soft warm white glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 3. Royal Scribe's Inkwell (`scribeInkwell`, Common)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a squat brass inkwell with a crown on its lid, a white quill standing in it, a faint blue shimmer in the ink. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/scribeInkwell.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/scribeInkwell-glow.png, paint only the object's soft soft warm white glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 4. Scout's Ledger (`scoutLedger`, Common)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a small battered leather notebook held shut by a strap, a red ribbon bookmark and a pencil tucked in its spine. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/scoutLedger.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/scoutLedger-glow.png, paint only the object's soft soft warm white glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 5. Mourning Bell (`mourningBell`, Common)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a small dark iron hand bell with a black ribbon on its handle and a white lily engraved on its side. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/mourningBell.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/mourningBell-glow.png, paint only the object's soft soft warm white glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 6. Rune-Setter's Loupe (`runeLoupe`, Rare)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a jeweller's brass loupe on a short chain, a glowing carved rune stone seen magnified through its lens. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/runeLoupe.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/runeLoupe-glow.png, paint only the object's soft clear sapphire blue glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 7. Astrologer's Lens (`astroLens`, Rare)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a round lens in an engraved silver frame of star signs and orbits, tiny constellations glittering inside the glass. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/astroLens.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/astroLens-glow.png, paint only the object's soft clear sapphire blue glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 8. Gravecaller's Bell (`graveBell`, Rare)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a bone-handled bronze bell with a wolf's tooth for a clapper, ghostly green-blue wisps curling from its mouth. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/graveBell.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/graveBell-glow.png, paint only the object's soft clear sapphire blue glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 9. Herald's Horn (`heraldHorn`, Rare)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a long straight brass herald's trumpet with a small royal-blue banner hanging from it, fringed in gold. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/heraldHorn.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/heraldHorn-glow.png, paint only the object's soft clear sapphire blue glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 10. Last Light Lantern (`lastLantern`, Rare)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a dented iron watch lantern with one small but fierce flame burning inside, its glass cracked. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/lastLantern.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/lastLantern-glow.png, paint only the object's soft clear sapphire blue glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 11. Blooded Whetstone (`bloodWhetstone`, Rare)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a dark grey whetstone worn into a curve, streaked with dark red, five notches cut in its edge, bound with a leather thong. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/bloodWhetstone.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/bloodWhetstone-glow.png, paint only the object's soft clear sapphire blue glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 12. Kinship Cord (`kinshipCord`, Epic)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a braided cord of five coloured threads (red, blue, gold, green, white) tied in an endless knot, a small gold bead at each end. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/kinshipCord.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/kinshipCord-glow.png, paint only the object's soft rich violet glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 13. Spellwoven Crown (`spellCrown`, Epic)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a slender circlet of woven silver threads, glowing violet runes running along the weave like stitched light. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/spellCrown.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/spellCrown-glow.png, paint only the object's soft rich violet glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 14. Codex of Weakness (`weakCodex`, Epic)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a thick black leather tome with iron corners, a cracked red eye set in its cover, many coloured tabs sticking out of its pages. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/weakCodex.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/weakCodex-glow.png, paint only the object's soft rich violet glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 15. Marrow Chalice (`marrowChalice`, Epic)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, a wax seal or a scrap of ribbon where it fits, lit warmly as if by candlelight in a reliquary. Subject: a chalice carved from pale bone with a gold rim and stem, filled with a glowing red-violet draught. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/marrowChalice.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/marrowChalice-glow.png, paint only the object's soft rich violet glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 18. Karnok's Hourglass (`karnokHourglass`, Unique)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is ancient and legendary, a trophy of a slain calamity: a tall hourglass in a frame of black obsidian and molten-orange cracks, its sand flowing upwards. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/karnokHourglass.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/karnokHourglass-glow.png, paint only the object's soft shifting pearl and crimson glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

#### 19. The Lich King's Phylactery (`lichPhylactery`, Unique)

```text
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as a set of hand-painted RPG equipment icons. The object is ancient and legendary, a trophy of a slain undead king: a small sealed glass jar in a cage of blackened silver and tiny bones, a pale green-white soul swirling inside. No text, no letters, no frame, no hands, no background scene, no other objects. LAYERS: paint the object alone, with nothing round it on the transparency: no glow, no halo, no light spill, no motes, no cast shadow (the game draws the rarity's frame and its living light round it). Its own lit edges and any light inside it (a flame, a gem, a soul) stay. 256 x 256, transparent RGBA. Save as art-source/kept-relics/lichPhylactery.png on branch art/kept-relics of hpatter9/legends-of-the-fall. OPTIONAL SECOND LAYER: on a second 256 x 256 transparent PNG laid exactly over the first, art-source/kept-relics/lichPhylactery-glow.png, paint only the object's soft shifting pearl and crimson glow, a blurred aura following its silhouette and reaching about 20 px beyond it, nothing of the object itself, so the game can pulse it on its own. References (attach them): src/art/relics/phoenix.webp, src/art/relics/hourglass.webp and src/art/relics/dragonSigil.webp for the painted style, and docs/samples/relic-fx/frames-393.webp for the frames the icon will sit in. Original work.
```

### The Reliquary, the Relic Altar and the Unique frame's base (`art/relic-fx`)

RELIC-FX ([relic-fx-art-prompts.md](notes/relic-fx-art-prompts.md)). The frame's base is optional: the Blender frame stands as it is.

#### The Unique frame's painted base (optional, `art/relic-fx`)

The Unique's frame is round (an eclipse), rendered in Blender, and it stands as it is. This is an optional painted base under it, if the
owner wants the obsidian ring painted rather than rendered: the turning corona and the sparks are still drawn over it.

```text
A painted base for a game item's ROUND frame, the rarest of five rarity frames, seen straight on: an eclipse. A ring of polished black obsidian, 26 px wide, its outer edge a thin bright pearl line and its inner edge a finer one, set with three tiny crimson gems a third of the way round from each other; behind and round the ring, a soft corona of pearl light with faint bands of every colour of a rainbow in it, fading out to nothing at the canvas's edge. The ring's inner circle is 180 px across, centred, and FULLY TRANSPARENT inside (the relic's own icon shows through it); the ring's outer edge is 216 px across. Nothing moves in it: the game draws the corona's turning light and the orbiting sparks over it. 288 x 288, transparent RGBA. Dark gothic fantasy, hand-painted, matching the game's painted relic icons. No text, no other objects. Repo hpatter9/legends-of-the-fall, branch art/relic-fx. Save as art-source/relic-fx/frame-unique.png. References (attach them): docs/samples/relic-fx/frames-393.webp (the Blender frames: the round one, the Unique's, is this frame's shape and size), src/art/relics/hourglass.webp for the painted style. Original work.
```

#### The Reliquary (`art/relic-fx`)

The design puts the Reliquary in the Armoury's place on the Castle map, a Blender look of the castle's kit in phase 3; the Armoury's render
stands in. A reference painting to model it from:

```text
A reference painting of a building for a castle map seen from above at an angle: the Reliquary, a small gothic chapel-like treasury of pale grey stone, a steep slate roof with a lantern turret, tall narrow stained-glass windows glowing warm gold and violet from within, iron-bound double doors under a pointed arch with a carved relic casket over it, two stone braziers at the door and a wrought-iron fence of spikes round a small forecourt. It stands on the plot where the Armoury stands, and is about the Armoury's size. Painted in the same three-quarter view from above, the same light (the sun from the upper left), the same scale and footprint as the reference renders. 1024 x 1024, transparent RGBA, the building alone, centred, its footprint's foot at the canvas's lower third. Dark gothic fantasy, hand-painted, rich colour, gilded trim, clean silhouette, no text, no logos. Repo hpatter9/legends-of-the-fall, branch art/relic-fx. Save as art-source/relic-fx/reliquary.png. References (attach them): src/art/keep-map/b-armoury-3.webp and src/art/keep-map/b-armoury-6.webp (the view, the light, the scale and the plot), src/art/keep-map/b-chapel-3.webp (the castle's gothic kit). A builder models the game's building after it in Blender (KEEP-MAP 3); until then the Armoury's render stands in. Original work.
```

#### The Relic Altar (`art/relic-fx`)

The second altar in the Summoning Sanctum (the design's section 4). Until it lands, the heroes' altar stands in.

```text
A painting for a summoning sanctuary: the Relic Altar, a waist-high plinth of carved dark stone and old gold, its sides carved with small reliquary niches, holding on its top an open gilded reliquary casket lined with crimson velvet, out of which rise a few drifting motes and a soft column of pale gold light. Three small candles burn on the plinth's step; a faint circle of runes is carved on the floor round its foot. Seen straight on and a little from above, as the heroes' altar is in the sanctuary painting. 768 x 768, transparent RGBA, the altar alone, centred, its foot on the canvas's lower edge. Dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouette, no text. Repo hpatter9/legends-of-the-fall, branch art/relic-fx. Save as art-source/relic-fx/relic-altar.png. References (attach them): src/art/altar/sanctuary.webp (the sanctuary it stands in: its light, its palette, its painted finish) and src/art/altar/patrons-atlas.webp. Original work.
```

## Done (kept for reference, nothing to paint)

**The rest of rear art 2 and the calm idles (PR #849, #850), wired in (ART-WIRE heroes 2, `docs/notes/art-wire-heroes.md`):** three
rear in-between strips (the Dhampir's attack, the Vampire Lord's attack2, the Werewolf red look's attack) and 17 calm idles, Bataar's and
Astrax's rears among them on their second try; off the calmed list. The prompts stay in the notes.

**Boss entrance: the title card's banner (BOSS-ENTRANCE, PR #851), wired in:** the torn crimson war banner behind a boss's name as it
arrives, packed to `src/art/ui/boss-banner.webp` and laid 9-sliced behind the card's words (`docs/notes/boss-entrance.md`). The prompt
stays in `docs/notes/boss-entrance-art-prompts.md`.

**Rear art 2 and the calm idles (REAR-ART 2, PR #836; CALM-IDLES, PR #837), wired in (ART-WIRE heroes, `docs/notes/art-wire-heroes.md`):** the
Arc Blade's rears (both forms), the awakened Astral Sphinx's and Astrax's, 28 cels each, laid by `tools/rear-audit/pack.py`; 46 rear attack
in-between strips (`pack-hero-inbetweens.py`, laid as drawn, then `register-inbetweens.py`); and 38 calm standing idles laid into their
sheets' idle rows (`tools/art-wire-heroes/lay-idles.py`), Kian and Itzel among them, off the calmed list. The prompts stay in
`docs/notes/rear-art-prompts.md` and `docs/notes/calm-idles-art-prompts.md`.

**Hero Field statues (HERO-ROW), painted (PR #842) and wired in (`docs/notes/hero-row.md`):** the plinth, the stone and the veiled statue in
`art-source/hero-row/`, packed by `tools/hero-row/pack.py` into `src/art/hero-field/statue-*.webp`.
**Foe sheets sharpened (FOE-HIRES), painted (PRs #839, #840, #841, and the second tries #847, #848) and wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`):** 25 of the 26 sheets in `art-source/foe-hires/` checked by `tools/foe-hires/check.py` and packed by `tools/foe-hires/pack.py` into `src/art/units/hires/`: the Orc Grunt, Orc Archer, Orc Brute, Skeleton, Bone Archer, Skeleton Spearman, Black and Red Werewolves, the three Grove Satyrs, the Imp, the Alpha Werewolf, Boar King, Bone Captain, Devil Leader, Gorgon Queen, Nine-Tails, Orc Warlord, Minotaur Champion and Orc Chieftain, the three Golems and Vaelkhar. The White Werewolf is sent back again (above).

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
