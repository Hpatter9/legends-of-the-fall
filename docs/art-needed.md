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
| 1 | **Blinded, the new ailment** (EIDOLON-RIDERS) | 1 sheet: `blind.png`, 2 rows (a 6-frame halo, an icon) | [eidolon-riders](notes/eidolon-riders-art-prompts.md) | `art/eidolon-riders` | Foes blinded by Aurelan's call: a glare over the eyes and its chip's icon. Until it lands, the silence's ring and the curse's eye stand in, recoloured gold |
| 1 | **The quest board** (QUEST-BOARD) | 18: the village notice board, six papers open and six sealed, the seal (whole, cracked, broken), the nail, its flag, the stamp, the scraps | [quest-board](notes/quest-board-art-prompts.md) | `art/quest-board` | The quest menu is a medieval village notice board (weathered planks between two posts under a little roof, iron nails and straps) with aged, torn parchment papers nailed to it (parchment, a torn notice, a letter, a wanted poster, a scroll, a slip), each sealed until read and open once taken up: a Complete stamp on a paper done, a nail and a scrap left when one is torn down. Until it lands the board and papers are drawn in CSS |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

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
