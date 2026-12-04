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
| 1 | **Rear views drawn again** (REAR-AUDIT) | 6 sets: Strigoi 8 cels, Strigoi awakened 28, Corsair Surgeon 12, Corsair Surgeon awakened 12, Astrax 20, Orrun's 2-cel strip | [rear-views](notes/rear-views-art-prompts.md) | `art/rear-views` | Heroes seen from behind as they walk up the board: the Strigoi's mixed builds, two rear sheets that face the viewer, Astrax's side-on head and Orrun's off-model rear in-betweens (#784, held back). Until each lands, the hero keeps its current art |
| 1 | **The quest board** (QUEST-BOARD) | 18: the board, six papers open and six sealed, the seal (whole, cracked, broken), the pin, its flag, the stamp, the scraps | [quest-board](notes/quest-board-art-prompts.md) | `art/quest-board` | The quest menu is a cork board with papers pinned on it (parchment, a torn notice, a sealed letter, a wanted poster, a scroll, a small card), each sealed until read and open once taken up: a Complete stamp on a paper done, a pin and a scrap left when one is torn down. Until it lands the board and papers are drawn in CSS |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### Rear views drawn again (`art/rear-views`)

The rear-view audit (`docs/notes/rear-audit.md`, `tools/rear-audit/audit.py`, the contact sheet `docs/samples/rear-audit/flagged.png`) flagged seven heroes. The Werewolf Brute's small idle 4 was fixed in code. These six need art.

Every rear sheet is a grid of cels, read in this order:

- idle: 4 cels
- walk: 8 cels over two rows
- an empty row
- attack: 4 cels
- hurt: 4 cels
- dead: 4 cels
- attack2: 4 cels

The game finds each cel by its size, so every PNG must be exactly the cel size given. Each prompt also gives the measured baseline: the pixel row the soles or hooves stand on, counted from the top of the cel (0 is the top row). Each also gives the body height, counted in opaque pixels from the head or crown to the feet. Keep both exactly, or the hero jumps when it turns to walk away. All sheets face right: a rear view is the rear-right three-quarter view, seen from behind and above as the board's camera sees a hero walking away up the board.

Until each set lands, its hero keeps the art it has now. The Strigoi's #783 stays held back.

#### Strigoi: the base rear's idle and walk in the cape-wing build

The base rear sheet mixes two builds. Its walk 5 to 8 and its attacks are #771's red cape-wing build. Its idle 1 to 4 and walk 1 to 4 are an older build, and walk 1 to 3 stand 4 to 6 px higher (baseline 120 to 122 against 126).

The references:

- `art-source/vampire-rear-wings/nightstalker/walk-5.png` to `walk-8.png`, `attack-1.png` to `attack-6.png` and `attack2-1.png` to `attack2-6.png`: the build, the facing and the scale to match.
- `idle-1.png` to `idle-4.png` and `walk-1.png` to `walk-4.png` in the same folder: the poses and timing to keep.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save eight rear sprites for the Strigoi (hero_res_nightstalker_back) under art-source/rear-views/strigoi/idle-1.png, idle-2.png, idle-3.png, idle-4.png, walk-1.png, walk-2.png, walk-3.png and walk-4.png. Each is 168 × 128 transparent RGBA, one native cel. REFERENCES (attach them): art-source/vampire-rear-wings/nightstalker/walk-5.png to walk-8.png, attack-1.png to attack-6.png and attack2-1.png to attack2-6.png are the accepted cels from #771; copy their build exactly. That build is the red cape-wing build: the crimson membranes hang from roots behind the shoulder blades like a split cape, the near wing is larger and the far wing recedes behind the torso, with white hair, dark armour and gold greaves. The old idle-1 to idle-4 and walk-1 to walk-4 in the same folder give only the pose and the timing of each cel; do NOT copy their build. FACING: he faces AWAY from the viewer, in the rear-right three-quarter view, walking up the board. We see his back, the back of his white hair, the backs of his arms and the outer faces of both wings. Show no face, no chest and no chest straps. SCALE AND BASELINE: his soles stand on pixel row 126 of the cel (counting the top row as 0) in all eight cels, never higher. His height from the top of his hair to his soles is 79 to 80 px, the same as walk-5 to walk-8, with his body centred where those cels put it. POSES: idle 1 to 4 is a slow breathing loop, standing still, the wings settling a little with each breath. Walk 1 to 4 is the first half of the stride and leads straight into the accepted walk-5, so the eight steps loop smoothly. Dark gothic fantasy painted pixel art matching the accepted cels, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Strigoi awakened: the whole rear sheet from behind

The awakened Strigoi's rear sheet (`src/art/awakened/awakened_nightstalker_back.png`) faces the viewer in every row: it shows his face and chest. Every cel needs drawing again from behind.

The references:

- `src/art/awakened/awakened_nightstalker.png`, the front sheet: the build, the poses and the timing.
- The Strigoi's accepted rear cels in `art-source/vampire-rear-wings/nightstalker/`: how his wings read from behind.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save the awakened Strigoi's full rear sheet as separate cels under art-source/rear-views/strigoi-awakened/<action>-<frame>.png. The names are idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs). Each is 146 × 113 transparent RGBA, one native cel, matching the grid of src/art/awakened/awakened_nightstalker_back.png. REFERENCES (attach them): src/art/awakened/awakened_nightstalker.png is the front sheet in the same order. Its build gives his awakened armour, his colours, his weapon and his wings, and each cel's pose and timing. art-source/vampire-rear-wings/nightstalker/walk-5.png and attack-1.png show how the Strigoi's wings read from behind. FACING: every cel is seen from BEHIND, in the rear-right three-quarter view, walking up the board away from the viewer. We see his back, the back of his head and hair, the backs of his arms and the outer faces of his wings, the near wing larger and the far wing receding. Show no face and no chest. The current rear sheet shows both, and that is the fault to fix. SCALE AND BASELINE: his feet stand on pixel row 112 of the cel (counting the top row as 0) in every standing cel. He is about 77 px tall from the crown to the soles in the idle, the same scale as the front sheet's cels. The hurt and dead rows keep the same ground line, and dead-4 lies along it. POSES: each cel is the front sheet's cel of the same name, turned round. Dark gothic fantasy painted pixel art matching the awakened front sheet, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Corsair Surgeon: idle and walk from behind

The base rear sheet (`src/art/units/hero_res_corsair_surgeon_back.png`) shows his face in the idle and walk rows.

The references:

- `src/art/units/hero_res_corsair_surgeon.png`, the front sheet: the build.
- The rear sheet's own attack, hurt and dead rows: the facing to keep.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save twelve rear sprites for the Corsair Surgeon (hero_res_corsair_surgeon_back) under art-source/rear-views/corsair-surgeon/idle-1.png to idle-4.png and walk-1.png to walk-8.png. Each is 134 × 110 transparent RGBA, one native cel. REFERENCES (attach them): src/art/units/hero_res_corsair_surgeon.png is his front sheet: his coat, hat, belt and colours. The current rear sheet src/art/units/hero_res_corsair_surgeon_back.png gives the pose and timing of each idle and walk cel; its attack rows give the facing to match. FACING: he faces AWAY from the viewer, in the rear-right three-quarter view, walking up the board. We see the back of his head and hat, the back of his collar, the back of his long coat with its tails and the backs of his arms and boots. His face is hidden; at most the edge of one ear or cheek shows past his collar. SCALE AND BASELINE: his soles stand on pixel row 108 of the cel (counting the top row as 0) in all twelve cels. He is 81 to 82 px tall from the top of his hat to his soles, the same as the current cels. POSES: idle 1 to 4 is a slow breathing loop, standing still. Walk 1 to 8 is one full stride loop, his coat tails swinging. Each cel keeps the timing of the current cel of the same name. Dark gothic fantasy painted pixel art matching the production sprites, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Corsair Surgeon awakened: idle and walk from behind, the vials seen from behind

The awakened rear sheet (`src/art/awakened/awakened_corsairSurgeon_back.png`) faces the viewer in its idle and walk rows.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save twelve rear sprites for the awakened Corsair Surgeon under art-source/rear-views/corsair-surgeon-awakened/idle-1.png to idle-4.png and walk-1.png to walk-8.png. Each is 126 × 111 transparent RGBA, one native cel, matching the grid of src/art/awakened/awakened_corsairSurgeon_back.png. REFERENCES (attach them): src/art/awakened/awakened_corsairSurgeon.png is the front sheet: his awakened coat, hat, colours and the vials on his belt. The current rear sheet gives the pose and timing of each idle and walk cel. FACING: he faces AWAY from the viewer, in the rear-right three-quarter view, walking up the board. We see the back of his head and hat, the back of his coat and the backs of his arms and boots. His face is hidden. The vials on his belt are seen from BEHIND: the glass bottles and their stoppers ride at the back and hips of the belt, partly hidden by his coat, the near hip's vials clearest. SCALE AND BASELINE: his soles stand on pixel row 110 of the cel (counting the top row as 0) in all twelve cels. He is 77 to 79 px tall from the top of his hat to his soles, the same as the current cels. POSES: idle 1 to 4 is a slow breathing loop, standing still. Walk 1 to 8 is one full stride loop, the vials swinging a little. Each cel keeps the timing of the current cel of the same name. Dark gothic fantasy painted pixel art matching the awakened front sheet, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Astrax: the head turned away up the board

Astrax's rear sheet (`src/art/units/mythic_astrax_back.png`) holds his head side-on in profile in the idle, the walk and both attacks, while his body faces away.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save Astrax's rear cels under art-source/rear-views/astrax/<action>-<frame>.png. The names are idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4 and attack2-1 to attack2-4 (20 PNGs). Each is 180 × 150 transparent RGBA, one native cel, matching the grid of src/art/units/mythic_astrax_back.png. REFERENCES (attach them): the current src/art/units/mythic_astrax_back.png gives his body, armour, colours, scale and each cel's pose and timing; keep all of them. src/art/units/mythic_astrax.png is the front sheet: the build of his head and antler crown. FACING: his whole figure faces AWAY from the viewer, in the rear-right three-quarter view, looking up the board. His head is turned the same way as his body, away from us, never side-on in profile as in the current cels. We see the back of his neck, the back of his skull and his antler crown from behind, the tines spreading up and outward, the near side of the crown larger. No eye, muzzle or face shows; at most the tip of the far ear. SCALE AND BASELINE: his feet stand on pixel row 145 of the cel (counting the top row as 0) in every cel. He is 90 to 101 px tall from the antler tips to the feet in the idle, the same as the current cels. Only the head and neck change; his body keeps its place in the cel. POSES: each cel is the current cel of the same name with the head turned away. In the attacks the head follows the strike up the board, away from us. Dark gothic fantasy painted pixel art matching the production sprites, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Orrun: the rear alternate's in-betweens, to his crouched keys

This replaces #784. That strip was drawn off-model and is held back. Orrun's rear alternate attack (the attack2 row of `src/art/units/mythic_orrun_back.png`) is a crouch: his keys stand 87, 78, 74 and 73 px tall over the same ground line. The in-betweens must fall between them. Once this strip lands, add `"orrun-rear-alternate": ["mythic_orrun_back"]` to `tools/hero-attack-inbetweens/sources.json` and run the packer.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save to art-source/hero-attack-inbetweens/orrun-rear-alternate.png: one row of two cels, each 180 × 146 transparent RGBA, side by side (360 × 146 in all). These are Orrun the Worldroot stag's alternate attack in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/mythic_orrun_back.png. REFERENCES (attach it): src/art/units/mythic_orrun_back.png. Its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: the stag's head and antlers face AWAY from the viewer, up the board, the same way as in every key, never turned side-on. SCALE AND BASELINE: his hooves stand on pixel row 141 of the cel (counting the top row as 0) in both cels, exactly as in the keys. He crouches: the left cel is about 82 px tall from the antler tips to the hooves (between the keys' 87 and 78), and the right about 73 to 74 px (between 74 and 73). His body sits where the keys put it, with no shift left or right. Keep the same bark, moss and gold armour as the keys. Painted pixel art matching the production sprites, with crisp edges, one opaque pose per cel. No lettering, guides, shadows or effects. Original work.
```

### The quest board (`art/quest-board`)

The quest menu is a board with papers pinned on it (`docs/notes/quest-board.md`). Until this art lands, the board, the papers, the pins, the stamp and the scraps are drawn in CSS (`src/questBoard.css`). Each image below replaces one stand-in.

Every image goes on the branch `art/quest-board`, under `art-source/quest-board/`. Each is a single PNG with a transparent background, in the game's style: dark gothic fantasy, hand-painted, warm candlelit colour, clean silhouettes, original work. Paint no text, letters or numbers on any of them: the game writes the quest's words over each paper in its own hand-lettered type.

Each paper comes in two states, because the owner wants to see at a glance whether a paper has been looked at:
- **sealed:** folded at a corner and closed with an unbroken wax seal, not yet read;
- **open:** flat and unfolded, the paper read and its quest taken up. The game draws the broken seal and the pin's small flag over it.

The papers are seen straight on, flat and untilted (the game tilts and pins them). Each needs a clear, plain middle where the words go. The references for the mood are `src/art/war-table/quest-note.webp` (the war table's pinned note) and `src/art/war-table/quest-bundle.webp` (its bundle of notes).

#### The board

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/board.png, 1080 × 1500 px, PNG with a transparent background outside the frame. A tavern quest board seen straight on, upright: a dark oak frame about 46 px wide with iron corner brackets and a few nail heads, round a cork panel of warm brown cork with fine grain, old pin holes, faint ghosts of papers long since torn down (paler rectangles), a few nicks and a little candle soot at the top. The cork fills the inside evenly with no papers, pins or writing on it: the game pins its own papers there. Soft warm light from the upper left. Dark gothic fantasy, hand-painted, rich colour, matching the war table's painted pieces (src/art/war-table/quest-note.webp). No text, no logos. Original work.
```

#### The papers (six kinds)

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-parchment.png, 600 × 780 px, PNG with a transparent background. One sheet of warm cream parchment seen flat and straight on, slightly uneven edges, a soft fold line across the middle, faint stains, the corners a little curled. Its middle is plain and even so the game can write a quest over it: no text, no lines, no seal, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-notice.png, 600 × 740 px, PNG with a transparent background. A torn public notice seen flat and straight on: thin grey-white paper, its bottom edge ragged where it was torn from a larger sheet, a corner dog-eared, rain spots and a faint boot print. Its middle is plain and even so the game can write over it: no text, no ruled lines, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-letter.png, 640 × 560 px, PNG with a transparent background. An opened letter seen flat and straight on: heavy ivory paper with its fold creases showing, and a broken red wax seal pressed with a small crest at the bottom middle. Leave the upper two thirds plain and even so the game can write the letter over it: no text, no pin. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-wanted.png, 560 × 800 px, PNG with a transparent background. A wanted poster seen flat and straight on: thick yellowed paper with a dark printed double border, nail-torn corners and a little scorch at one edge. Leave the space for a heading at the top and all the inside plain so the game writes the WANTED heading and the quest itself: no letters, no portrait, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-scroll.png, 760 × 600 px, PNG with a transparent background. A parchment scroll unrolled and seen flat and straight on, its top and bottom rolled round dark wooden rods with brass end caps, the parchment between them warm and slightly wavy. The unrolled middle is plain and even so the game can write over it: no text, no ribbon across it, no pin. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-card.png, 520 × 420 px, PNG with a transparent background. A small calling card seen flat and straight on: stiff off-white card with rounded corners, a thin gilt rule round its edge and a tiny pressed flourish at one corner. Its middle is plain so the game can write over it: no text, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

#### The papers sealed (not yet read)

Each of these is the same paper as its open version above, at the same canvas size, with the same edges, colour and light, so the two can swap in place.

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-parchment-sealed.png, 600 × 780 px, PNG with a transparent background. The same sheet of warm cream parchment as art-source/quest-board/paper-parchment.png, seen flat and straight on, but still sealed: its top right corner folded down towards the viewer showing the paper's paler back, and a round red wax seal, unbroken and pressed with a small crest, at its bottom middle where the fold is closed. Keep the middle plain so the game can write the title over it. No text, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-notice-sealed.png, 600 × 740 px, PNG with a transparent background. The same torn grey-white notice as art-source/quest-board/paper-notice.png, seen flat and straight on, but still sealed: its top right corner folded down towards the viewer, and an unbroken blob of red sealing wax at its bottom middle holding a strip of the paper down. Keep the middle plain so the game can write over it. No text, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-letter-sealed.png, 640 × 560 px, PNG with a transparent background. The same heavy ivory letter as art-source/quest-board/paper-letter.png, but folded shut: seen straight on as a folded letter, its top flap folded down over the front, closed with an unbroken red wax seal pressed with a small crest at its middle. Leave the plain front above the seal so the game can write the title on it. No text, no pin. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-wanted-sealed.png, 560 × 800 px, PNG with a transparent background. The same yellowed wanted poster as art-source/quest-board/paper-wanted.png, with its dark printed double border, but still sealed: its top right corner folded down towards the viewer and an unbroken red wax seal at its bottom middle. Keep the inside plain so the game writes the heading and the quest. No letters, no portrait, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-scroll-sealed.png, 760 × 600 px, PNG with a transparent background. The same parchment scroll and wooden rods with brass caps as art-source/quest-board/paper-scroll.png, but still sealed: only a little of it unrolled, a red ribbon tied round it, and an unbroken red wax seal where the ribbon's ends meet at its middle. Leave a plain band of parchment above the ribbon so the game can write the title. No text, no pin. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-card-sealed.png, 520 × 420 px, PNG with a transparent background. The same small off-white card with its thin gilt rule as art-source/quest-board/paper-card.png, but still sealed: folded once along its middle and closed with a small unbroken red wax seal at its bottom edge, the fold's crease and slight lift visible. Leave its front plain so the game can write the title. No text, no pin. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

#### The seal, the pin and its flag, the stamp and the scraps

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/seal.png, 384 × 128 px, PNG with a transparent background. Three red wax seals in a row, each about 110 px across with clear gaps between them: on the left a whole seal, unbroken, pressed with a small crest of a keep's tower; in the middle the same seal cracked across with a jagged break but still in one piece; on the right the same seal broken into two halves pulled a little apart and tilted, with a few crumbs of wax between them. Deep red wax with a glossy highlight at the upper left and a soft shadow. Dark gothic fantasy, hand-painted. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/pin-flag.png, 96 × 96 px, PNG with a transparent background. A small triangular cloth pennant in deep green, about 40 × 28 px, tied to a short thread, as if hung from a drawing pin to mark a quest taken up: its tip pointing right, a little ripple in the cloth, a fine gold edge. Placed so its tied end is at the left middle of the canvas. Dark gothic fantasy, hand-painted, soft warm light from the upper left. No text. Original work.
```

#### The pin, the stamp and the scraps

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/pin.png, 96 × 96 px, PNG with a transparent background. One brass drawing pin seen from above and a little to the front, its round domed head catching a warm highlight at the upper left, a small soft shadow falling down and to the right. Centred, filling about two thirds of the canvas. Dark gothic fantasy, hand-painted. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/stamp.png, 640 × 240 px, PNG with a transparent background. A rubber-stamp impression in deep red ink, seen flat and straight on (the game tilts it): a rectangular double-ruled border with slightly worn, uneven ink, the inside of the border left empty so the game writes the word "Complete" in it, ink thinner at one corner as a real stamp prints. No letters. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/scraps.png, 960 × 240 px, PNG with a transparent background. A row of four small torn scraps of paper, each about 200 × 140 px with clear gaps between them, each the jagged top corner left under a pin when a paper is ripped off a board: one of cream parchment, one of grey-white notice paper, one of yellowed wanted-poster paper, one of ivory letter paper. Each has a small pin hole near its top middle and ragged torn edges below. Dark gothic fantasy, hand-painted, soft warm light from the upper left. No text. Original work.
```

## Done (kept for reference, nothing to paint)

**Painted on 3 December, being wired in:** Nivra's coil and spring (PR #792) and the 17 views below the battlefield (PR #798). Their prompts stay in `docs/notes/eidolon-epic-art-prompts.md` and `battle-vista-art-prompts.md`.

**The Hero Field's spirit plain and the quest notes (HERO-FIELD), painted (PR #799) and wired in:** the plain packed by
`tools/hero-field/pack.py` to `src/art/hero-field/field.webp`, the Heroes tab's background, with ALIVE life laid over it (its shafts
breathing, its rune ring's stars glowing in turn round the ring, its far stones glinting, mist and motes drifting); the note, its seal and
the board's bundle to `src/art/war-table/quest-*.webp`, pinned on the war table's map (`docs/notes/hero-field.md`). The prompts stay in
`docs/notes/hero-field-art-prompts.md`.

**Landed and wired in (ART-WIRE-5, `docs/notes/art-wire-5b.md`):** the kings' fuller sheets (PR #782, 60 sheets: cut by
`tools/combat-king/cut-art.py`, the 16-frame idles breathing slower and mirrored for the west views, each cast's light leaving the painted
hand), and the nine defeated armies' toppled war-table pieces (PR #787: packed by `tools/war-table/pack.py`, the topple ending on them).
**Landed, held back (REAR-AUDIT):** the Strigoi's seven rear cels facing away (PR #783) and Orrun's rear alternate (PR #784) came back
off-model against the cels they sit with, so neither is wired; the rear views are being audited and redrawn (`docs/notes/rear-views-art-prompts.md`). **Landed, being wired in (EIDOLON-EPIC 4):** the four Eidolon redraws with Askel's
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
