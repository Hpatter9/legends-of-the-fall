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
| 1 | TWO-RULERS: the Ember Sovereign and the Starlit Empress, one person each | 2 | below, under TWO-RULERS | `art/two-rulers` | Each was painted as two different people. The owner's word: he is the older, bearded man of the Terrace and the battlefield; her hair is silver everywhere |
| 3 | DUCHESS-COSTUMES 2: the Shop's three costumes on the new Duchess | 3 | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) (18 to 20) | `art/duchess-costumes-2` | The Regalia, the Knight and the Lantern, painted on the goat she used to be; until these land she goes without and the Shop does not sell them |
| 2 | STAMINA: the stamina icon, and the Shop's picture of a refill | 2 | [stamina-art-prompts.md](notes/stamina-art-prompts.md) | `art/stamina` | Stamina's own icon beside the crowns and ravens (a lightning bolt from the fight stands in); the refill's picture for the paid Shop, which is held |
| 3 | HERO-WINDOWS: the chapel's stone arch and wall | 2 | [hero-windows-art-prompts.md](notes/hero-windows-art-prompts.md) | `art/hero-windows` | The stone round every hero's stained-glass window (a cut from the throne hall painting stands in) |

Every other request has landed and is wired in (the last, the 45 newer royal spells, by KF-SPELLS). New rows go above. The kings' floating discs are made in Blender (the owner's call), not painted.

**Not wanted any more:** the paintings for the intro film and the Eidolon films. The films are remade as shadow plays, which need no paintings.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

<!-- stamina -->
### STAMINA (`art/stamina`, files under `art-source/stamina/`)

#### 1. The stamina icon, for the top bar, the buttons and the card (`stamina.png`, 1024 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/stamina. Save as art-source/stamina/stamina.png, exactly 1024 x 1024 px. A fully
transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: src/art/ui/sweep/crown.webp, src/art/ui/sweep/stone.webp and src/art/ui/sweep/rested.webp (the finish, the light
and the weight of line to match: it stands in a row with them).
STAMINA: a small round-bellied travelling flask of dark leather bound in brass, its stopper out, a warm gold light burning inside it and rising
from the neck as one bright curl. It is drawn at 18 to 36 px in the game, so: one bold shape filling the canvas to 40 px of every edge, a
strong bright outline against dark green and dark gold, three or four tones at most, no fine detail. It must not read as a health potion:
no red, no glass bottle.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, gilded brass, rich colour, a clean silhouette. No text, no logo, no
frame, no watermark; original work.
```

#### 2. The Shop's picture of a stamina refill (`shop_stamina.png`, 1024 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/stamina. Save as art-source/stamina/shop_stamina.png, exactly 1024 x 1024 px. A fully
transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/stamina/stamina.png (the flask: match it exactly) and src/art/treasury/shop_crowns_2.webp (the framing,
the light and the richness to match: it stands on the same shelf).
A STAMINA REFILL: three of the same brass-bound leather flasks standing close together on a folded dark green cloth, the middle one open and
glowing gold, a loaf and a sprig of green herb beside them. The whole group inside the canvas, nothing touching an edge.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, gilded brass, rich colour, deep shadow, a clean silhouette. No text, no
logo, no frame, no watermark; original work.
```

<!-- two-rulers -->
### HERO-WINDOWS (`art/hero-windows`, files under `art-source/hero-windows/`)

```text
Repository: hpatter9/legends-of-the-fall. Branch: art/hero-windows. Save as: art-source/hero-windows/chapel-arch.png
Canvas: 1324 x 1894 px, PNG with a transparent background.
Look at: src/art/hero-windows/arch.webp (the stand-in, whose shape this must keep), art-source/castle-remake/throne-hall.png (the stone's
hand and colour).
Paint one gothic chapel window's stone surround, seen dead straight on, for an upright phone game. A tall pointed arch of old, blue-grey
carved stone with slim columns at both sides, small capitals where the arch springs, a little tracery in the two upper corners, and a plain
flat stone ledge across the foot. The opening inside the arch is EMPTY: fully transparent, no glass, no bars. Keep the opening exactly
where the stand-in has it, at twice its size. The left and right edges are cut straight through the middle of a shared column, so that
the same picture set side by side makes one unbroken row of windows. Soft light from above, dark in the hollows, no bright gold.
Dark gothic fantasy, hand-painted, clean silhouette. No text, no letters, no figures, no logo, no watermark, original work.
```

```text
Repository: hpatter9/legends-of-the-fall. Branch: art/hero-windows. Save as: art-source/hero-windows/chapel-wall.png
Canvas: 1200 x 960 px, PNG, opaque.
Look at: src/art/hero-windows/wall.webp (the stand-in), and chapel-arch.png above (the same stone).
Paint a plain chapel wall of large, old, blue-grey dressed stone blocks at night, seen dead straight on, very dark and quiet, so that
windows and words can lie over it. It must tile: the left edge meets the right, and the top meets the foot, with no seam. Even light, no
vignette, no windows, no ornament. Dark gothic fantasy, hand-painted. No text, no letters, no logo, no watermark, original work.
```

### TWO-RULERS (`art/two-rulers`, files under `art-source/two-rulers/`)

#### 1. The Ember Sovereign, for the story scenes and his badge (`ruler-ember_sovereign.png`, 1024 x 1536)

```text
Repository hpatter9/legends-of-the-fall, branch art/two-rulers. Save as art-source/two-rulers/ruler-ember_sovereign.png, exactly 1024 x 1536
px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: src/art/crown-terrace/ruler-ember_sovereign.webp (THE MAN: match his face, age, beard, hair, crown, armour and
burning cloak exactly) and art-source/cine/ruler-ember_sovereign.png (only the pose, the framing and the finish; not this man's face).
THE EMBER SOVEREIGN: the older king of the first reference, about sixty, broad and stern, with a full grey beard, long swept-back grey hair,
a heavy brow and a weathered face. An iron crown tipped with small flames; dark iron armour with lines of molten gold; a ragged, feathered cloak
whose edges burn like embers; a deep red tabard. Full length, head to boots, standing in the second picture's pose: his right hand resting on the
hilt of his glowing greatsword, its point on the ground, his left arm raised and open towards the right, his face in three-quarter view
looking right. Boots on a line 40 px above the bottom, the whole figure inside the canvas, nothing touching an edge. The face must be sharp and
well lit: a round badge is cut from it.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette. No text, no logo, no
frame, no watermark; original work.
```

#### 2. The Starlit Empress, for the Crown Terrace (`terrace-ruler-starlit.png`, 1080 x 1410)

```text
Repository hpatter9/legends-of-the-fall, branch art/two-rulers. Save as art-source/two-rulers/terrace-ruler-starlit.png, exactly 1080 x 1410
px (three times the size of the picture it replaces). A fully transparent background (real alpha, no checkerboard), no ground, no cast shadow.
References to open first: art-source/cosmetics/terrace-ruler-starlit.png (THE PICTURE TO REPAINT: the same pose, gown, staff, halo of
stars, framing and place on the canvas) and art-source/cine/ruler-starlit_empress.png (her face and the silver of her hair).
THE STARLIT EMPRESS: repaint the first picture with one change: her hair is SILVER, a pale, cool silver-white with soft lilac shadows, from root to
tip, long and flowing as it is now, with small stars caught in it. No dark violet or black hair anywhere. Her face is the calm, grown woman's of
the second reference. Everything else stays: the lavender and deep violet gown sewn with stars, the crescent crown, the ring of small stars
behind her head, the tall staff with its ringed star, her bare arm held out to the right.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, a clean silhouette. No text, no logo, no frame, no
watermark; original work.
```

<!-- duchess-eidolon -->
### DUCHESS-COSTUMES 2 (`art/duchess-costumes-2`, files under `art-source/duchess-eidolon/`; the reasoning in `docs/notes/duchess-eidolon-art-prompts.md`)

#### 1. Her costume: the Royal Regalia (`costume-regalia.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-costumes-2. Save as art-source/duchess-eidolon/costume-regalia.png, exactly 1536
x 1024 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (this very sheet: paint over it, cel for cel),
src/art/duchess/duchess_regalia.png (the costume as it is sold today: what it is, not how the goat under it looks).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, and nothing on her but what is told next.
The sheet look-3.png again, the same goat in the same 24 poses, WEARING a deep red velvet cape with an ermine edge, fastened at the neck and
lying over her back, and a small old gold crown between her horns.
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

#### 2. Her costume: the Little Knight (`costume-knight.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-costumes-2. Save as art-source/duchess-eidolon/costume-knight.png, exactly 1536
x 1024 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (this very sheet: paint over it, cel for cel),
src/art/duchess/duchess_knight.png (the costume as it is sold today: what it is, not how the goat under it looks).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, and nothing on her but what is told next.
The sheet look-3.png again, the same goat in the same 24 poses, WEARING a plain steel helm, polished, open at the face, her horns and ears
coming out through it, with a short dark red plume.
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

#### 3. Her costume: the Lantern (`costume-lantern.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-costumes-2. Save as art-source/duchess-eidolon/costume-lantern.png, exactly 1536
x 1024 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (this very sheet: paint over it, cel for cel),
src/art/duchess/duchess_lantern.png (the costume as it is sold today: what it is, not how the goat under it looks).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, and nothing on her but what is told next.
The sheet look-3.png again, the same goat in the same 24 poses, WEARING a little brass lantern hung on a cord from her near horn, its candle
lit, throwing a small warm light on her cheek and neck.
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```
<!-- /duchess-eidolon -->


## Done (kept for reference, nothing to paint)

**Duchess, all seventeen, wired in (DUCHESS-EIDOLON, `docs/notes/duchess-eidolon.md`):** the turnaround; her four looks; her face; the great beast's figure and card, and its three strips; the
seventh place, bare and filled; the five things she carries; the beast and the goat on the board; the garland, the ribbon and the bell. Behind a switch that is still off. The prompts stay in
`docs/notes/duchess-eidolon-art-prompts.md`.

**The Iron Stag, Raiden's hands, the Treasury's raven packs and the Boon pick's four, wired in (ART-22, `docs/notes/art-22.md`):** the
white-bearded king in red in the story scenes, on the king's badge, the King page and the king's pick, so he is one man everywhere; Raiden's
painting and cut-out with both hands right, and his War Council face cut from it again; the store builds' four packs as ravens with sealed
letters; the Boon pick's two card frames, the king's seal and its backdrop. Nothing of these is left to paint. The prompts stay in
`docs/notes/owner-list-d-art-prompts.md` and `docs/notes/long-road-5-art-prompts.md`.

**The Rookery's tower and the ravens, wired in (ROOKERY-TOWER, `docs/notes/rookery-tower.md`):** the loft's sky, wall, desk and cage; the
ravens perched, lifting off, flying and with a letter; the king's seal pressed; the letters, sealed and open; the thirteen tokens; the
horizon, its far campfire and the thirteen far figures. The prompts stay in `docs/notes/rookery-tower-art-prompts.md` and
`docs/notes/ravens-art-prompts.md`.

**The Long Road's eight (PR #900), wired in (LONG-ROAD-ART, `docs/notes/long-road-art.md`):** the signpost on the Battle Overlook and on
the road's way to start from a waystone; the road map's parchment scroll, its waystones unreached and reached and its three stage pins; the
four waystone medals and the road's achievement medal; the waystone's moment over its card; Gravesong's glow behind its relic. The prompts
stay in `docs/notes/long-road-art-prompts.md`.

**The Gloaming Dealer, the achievement medals, the castle gates' three buildings, the opening backdrop, the summoning's dais and the White
Werewolf's sheet (PR #884, #883, #882, #869), wired in (ART-WIRE-7, `docs/notes/art-wire-7b.md`):** the Dealer at Hester's stall; eight
themed medals, one for each achievement; the Summoning Sanctum, the Hall of Heroes and the Eidolon Shrine on their cards and on the Castle
map; the backdrop behind the title card, the king pick and the starter pick; the dais under the new hero on the summoning's reveal; the
White Werewolf at twice the density on the board (its third try, passed by `tools/foe-hires/check.py`). The prompts stay in the notes.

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
