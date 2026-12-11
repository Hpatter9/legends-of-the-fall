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
| 1 | **Foe sheet sharpened, sent back again: White Werewolf** (FOE-HIRES) | 1 sheet | [foe-hires, "Army foes"](notes/foe-hires-art-prompts.md#army-foes-artfoe-hires-army) | `art/foe-hires-army` | Painted twice and sent back (FOE-HIRES-WIRE): the second try's walk holds its height, but cels 7 to 11 are painted in another, paler and narrower look with soft half see-through edges, so the walk changes look as it loops. The prompt below ends with the fix. Until it lands, the werewolf keeps its old sheet |
| 1 | **The opening backdrop** (FIRST-HOUR-2) | 1 painting | [first-hour-2, "The title and king-pick backdrop"](notes/first-hour-2-art-prompts.md#the-title-and-king-pick-backdrop-artfirst-hour-2) | `art/first-hour-2` | Behind the title card, the king pick and the starter pick: the first screens a player sees. Until it lands, the pixel-art gate stands in |
| 2 | **The summoning's dais** (FIRST-HOUR-2) | 1 picture | [first-hour-2, "The summoning's dais"](notes/first-hour-2-art-prompts.md#the-summonings-dais-artfirst-hour-2) | `art/first-hour-2` | Under the new hero's sprite on the summoning's reveal. Until it lands, a grey pixel ring stands in |
| 1 | **The Gloaming Dealer** (LOOSE-ENDS) | 1 | [loose-ends, "The Gloaming Dealer"](notes/loose-ends-art-prompts.md#the-gloaming-dealer-artloose-ends) | `art/loose-ends` | His picture at Hester's stall is a flat code-drawn stand-in beside her painting |
| 2 | **Achievement medals** (LOOSE-ENDS) | 1 sheet | [loose-ends, "Achievement medals"](notes/loose-ends-art-prompts.md#achievement-medals-artloose-ends) | `art/loose-ends` | Eight themed medals, so the Achievements page's 21 rows are not one grey medal over and over |
| 2 | **Castle gates: the Summoning Sanctum, the Hall of Heroes and the Eidolon Shrine** (CASTLE-GATES) | 1 sheet | [castle-gates](notes/castle-gates-art-prompts.md#the-prompt-one-sheet-three-buildings) | `art/castle-gates` | The three new buildings that open a feature: their cards' paintings (the map's pieces are built in Blender). Until then the Sanctum wears the Library's look, the Shrine the Chapel's |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### The opening backdrop and the summoning's dais (`art/first-hour-2`)

FIRST-HOUR-2 ([first-hour-2-art-prompts.md](notes/first-hour-2-art-prompts.md)): two paintings for the first screens a player sees.

#### The title and king-pick backdrop

```text
Repo hpatter9/legends-of-the-fall, branch art/first-hour-2. Paint the backdrop for the game's opening screens: the last keep at dusk, seen from below its great gate, upright for a phone. A tall gothic gatehouse of dark weathered stone fills the lower two thirds, its portcullis half raised and warm firelight spilling from inside, torn green-and-gold banners of the keep hanging from the walls; above it a burning sunset sky of deep red, violet and gold, the smoke of a distant besieging army rising on the horizon. Keep the middle of the picture, from a quarter down to the foot, darker and quieter, so ornate cards laid over it read clearly. Save it as art-source/first-hour-2/opening-backdrop.png: one RGB PNG, exactly 1024 x 2048 px, painted edge to edge (no transparency). REFERENCES: src/art/release/starter-backdrop.webp (the place and the framing it replaces) and src/art/rulers/ash_empress-bust.webp (the painted style and palette of the cards that sit over it). STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes. No text, no letters, no logos, no watermark. Original work.
```

#### The summoning's dais

```text
Repo hpatter9/legends-of-the-fall, branch art/first-hour-2. Paint a small round summoning dais seen from the front and a little above, for a hero to stand on in front of their portrait: a low disc of dark green-veined marble rimmed in gilded brass, a ring of faint glowing emerald runes carved round its top face, soft green light rising from the runes, a few motes drifting up. Its top face is flat and plain in the middle where the hero's feet stand. Save it as art-source/first-hour-2/summon-dais.png: one RGBA PNG, exactly 512 x 192 px, the dais filling about 480 x 160 px and centred, a fully transparent background round it. REFERENCES: docs/samples/new-player-1/56-summoning-reveal-art.webp and 58-summoning-new-ally.webp (the reveal it stands in, and the ring it replaces) and src/art/altar/sanctuary.webp (the Summoning Sanctum's green, gold and marble). STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouette. No text, no letters, no logos, no watermark. Original work.
```

### Foe sheets sharpened: army foes (`art/foe-hires-army`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): the common foes of the first armies, in nearly every wave: they stand at two to three device pixels a sheet pixel in a fight, so they read blocky. Each sheet is painted again at twice the pixel density on the same grid. The rest of these landed and are wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`); the ones below came back with faults and are sent back, each prompt ending with what to fix; until each lands, the foe keeps its old sheet.

#### White Werewolf (the beasts)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the White Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_white.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_white.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-wolfWhite.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work. THIRD TRY, fix what the second came back with (FOE-HIRES-WIRE, docs/notes/foe-hires-wire.md; its contact sheet docs/samples/foe-hires-wire/check2-werewolf_white.webp): the walk's height and length now hold, but walk cels 7 to 11 were painted in another look from cels 1 to 6: shaggier and paler fur, no armour, 10 to 17 percent narrower, and with soft feathered edges (about 40 percent of their pixels half see-through, where every other cel of the sheet has none), so the walk changes look at cel 7 and back at cel 1. Paint the whole walk row in the one look of the idle, attack, hurt and dead rows, every cel with crisp hard edges (each pixel fully clear or fully solid), keeping the feet on row 177 and each cel's height and width as the sheet now has them, so the loop runs without a change. Keep everything else the second try got right.
```

## Done (kept for reference, nothing to paint)

**The kept relics, the Burning Boons, the relic pieces, the last calm idles and the last rear strip (PR #862, #873, #863, #872, #871), wired in
(ART-WIRE-6b, `docs/notes/art-wire-6b.md`):** the 17 kept relics' icons with their glow layers (no stand-in left; the glow breathes behind
each), the Hall's Bellows and the Fire Warden's Bucket, the Reliquary's painting (its building card), the Relic Altar (its card's head) and
the Unique frame's painted base; Ayame's and Edmund's calm idles (off the calmed list); the awakened Demon Swordsman's rear attack
in-betweens. The prompts stay in the notes.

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
### LOOSE-ENDS: The Gloaming Dealer (`art/loose-ends`)

His picture at Hester's stall is a flat code-drawn hooded shape with two dots for eyes. It sits in the same place as Hester's painting
(`src/art/shop/hester.webp`) and the caravan master's (`src/art/shop/caravan-master.webp`). Until it lands, the stand-in stays.

```
Repository: hpatter9/legends-of-the-fall. Branch: art/loose-ends. Save as art-source/shop/gloaming-dealer.png.
Canvas: 360 x 360 px, transparent background (no floor, no backdrop, no frame).
Paint the Gloaming Dealer, a travelling trader who comes to Hester's stall only on the evening a rift guardian falls: a tall, thin
figure in a deep violet hooded cloak edged with tarnished silver, the hood's shadow hiding all but two faint pale-violet eyes and a
knowing half-smile; long grey fingers holding up a small glowing rift shard; a belt of tiny bottles, chains and charms catching violet
light; a few motes of violet rift light drifting round him. Half-length, facing three-quarters to the left, framed exactly as Hester is
in the reference (head and shoulders in the upper half, hands at the lower third), so the two can stand in the same place.
Style: the game's own: dark gothic fantasy, hand-painted, rich colour with gilded and silver trim, soft rim light, clean silhouette
readable on a dark wood stall; no text, no logo, no watermark, original work.
References in the repo: src/art/shop/hester.webp and src/art/shop/caravan-master.webp (match their size, framing, brushwork and light).
```

### LOOSE-ENDS: Achievement medals (`art/loose-ends`)

Every row of the Achievements page wears one medal (`src/art/ui/release/achievement-medal.webp`, 128 px), greyed until it is earned.
Twenty-one rows of the same grey medal read as a placeholder. Eight medals by theme would let each achievement wear its own. The builder
maps each achievement to one of the eight when the sheet lands. Until then the single medal stays.

```
Repository: hpatter9/legends-of-the-fall. Branch: art/loose-ends. Save as art-source/ui/achievement-medals.png.
Canvas: 1024 x 512 px, transparent background: a sheet of 8 round medals in 2 rows of 4, each centred in its own 256 x 256 cell with
at least 16 px of clear space to the cell's edge, nothing crossing between cells.
Each medal: a round gilded brass medal with a raised rim and a small ribbon tab at the top, a coloured enamel field and an emblem in
relief. In this order, left to right, top row then bottom row:
1. Crossed swords on crimson (first wins, battles won)
2. A five-pointed star on deep blue (stars won)
3. A breaking wave on sea green (waves reached)
4. A crowned helm on royal purple (heroes: levels, ranks, the roster)
5. A shield with a heart on white (no hero lost)
6. A horned skull on dark red (bosses slain)
7. A sun over a calendar ring on gold (the daily, days in a row)
8. A goat's head with a tiny crown on green (Duchess the goat)
Style: the game's own: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes that read at
36 px across; no text, no numbers, no logo, no watermark, original work.
Reference in the repo: src/art/ui/release/achievement-medal.webp (match its metal, light and finish).
### Castle gates: three buildings (`art/castle-gates`)

CASTLE-GATES (`docs/notes/castle-gates-art-prompts.md`): the cards' paintings of the three buildings that open a feature. Until they land the cards show the Library's, the Hall of Legends' and the Chapel's.

```text
Repo hpatter9/legends-of-the-fall, branch art/castle-gates. Paint ONE sheet of three castle buildings for Legends of the Last Keep, a dark gothic fantasy auto-battler played as an upright phone web app. Save it as art-source/castle-gates/gate-buildings.png: one RGBA PNG, exactly 1536 x 512 px, a fully transparent background, three cells of 512 x 512 px side by side, touching, with no gutter; each building stands centred in its cell, its foot on a line 470 px down the cell, about 400 px wide at most, drawn in the same three-quarter view from slightly above as the other buildings. Cell 1, the SUMMONING SANCTUM: a tall gothic temple of pale stone with a great rose window of green and gold stained glass, a stair up to bronze doors, braziers of green flame either side, a gilded dome or spire; it is where summoning stones call new heroes. Cell 2, the HALL OF HEROES: a broad hall of warm stone with tall arched windows, banners of many colours hanging along its front (one for each hero), heroic statues either side of its doors, a slate roof with gilded ridges. Cell 3, the EIDOLON SHRINE: a circular shrine of dark stone ringed by six tall standing stones, each crowned with a small flame of its own colour (orange fire, pale blue ice, brown-green stone, violet lightning, gold light, deep purple shadow), a great war horn hung on a carved stand at its heart, faint mist at its foot. REFERENCES (open these files in the repository and match them): the other buildings' paintings in src/art/castle/ (the Chapel, the Library, the Hall of Legends, the Treasury: their view, size on the canvas, light from the upper left, gilded trim and line), the Summoning Sanctum's hall as the Recruit page paints it (docs/samples/castle-gates/06-recruit-open-393.jpg) for the Sanctum's green and gold, and src/art/keep-map/heroes-hall.webp for the Hall of Heroes as it stands on the Castle map now. STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes on the clear background, no ground plane beyond a little stone at each building's foot, no people, no text, no logos, no watermark. Original work.
```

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
