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
| 1 | **Rear view side-on: Barbarian** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Barbarian"](notes/rear-audit-art-prompts.md#barbarian) | `art/rear-views` | Seen from behind as it walks up the board: today his head is drawn in profile, with his face and beard showing, so he walks across the picture rather than away. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Buccaneer (awakened)** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Buccaneer (awakened)"](notes/rear-audit-art-prompts.md#buccaneer-awakened) | `art/rear-views` | Seen from behind as it walks up the board: today his body is drawn side-on, the stride spread across the picture. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Dhampir** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Dhampir"](notes/rear-audit-art-prompts.md#dhampir) | `art/rear-views` | Seen from behind as it walks up the board: today she is drawn as a profile walking right, her face and hat brim side-on. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Kunoichi** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Kunoichi"](notes/rear-audit-art-prompts.md#kunoichi) | `art/rear-views` | Seen from behind as it walks up the board: today she is drawn side-on, running across the picture; the awakened one shows her cheek. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Arc Blade** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Arc Blade"](notes/rear-audit-art-prompts.md#arc-blade) | `art/rear-views` | Seen from behind as it walks up the board: today his helmet and its glowing visor are in profile, so he walks across the picture. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Astral Sphinx** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Astral Sphinx"](notes/rear-audit-art-prompts.md#astral-sphinx) | `art/rear-views` | Seen from behind as it walks up the board: today the whole beast is drawn side-on, her face in profile. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Knight** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Knight"](notes/rear-audit-art-prompts.md#knight) | `art/rear-views` | Seen from behind as it walks up the board: today his head is in profile, his cheek and face showing. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Mercenary (awakened)** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Mercenary (awakened)"](notes/rear-audit-art-prompts.md#mercenary-awakened) | `art/rear-views` | Seen from behind as it walks up the board: today his face is in profile. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Lancer (awakened)** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Lancer (awakened)"](notes/rear-audit-art-prompts.md#lancer-awakened) | `art/rear-views` | Seen from behind as it walks up the board: today the horse is drawn side-on, so horse and rider ride across the picture. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Plague Doctor (awakened)** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Plague Doctor (awakened)"](notes/rear-audit-art-prompts.md#plague-doctor-awakened) | `art/rear-views` | Seen from behind as it walks up the board: today his beak mask and glowing eyes face the viewer. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Rifle Bot** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Rifle Bot"](notes/rear-audit-art-prompts.md#rifle-bot) | `art/rear-views` | Seen from behind as it walks up the board: today the visor's glowing eyes face the viewer. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Werewolf** (REAR-AUDIT) | 3 rear sheets, 84 cels | [rear-audit, "Werewolf"](notes/rear-audit-art-prompts.md#werewolf) | `art/rear-views` | Seen from behind as it walks up the board: today the head is turned side-on, with the snout in profile, while the body faces away. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Reaper** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Reaper"](notes/rear-audit-art-prompts.md#reaper) | `art/rear-views` | Seen from behind as it walks up the board: today he reads as facing the viewer: the skull at his waist and the hood's opening towards us. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Demon Swordsman** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Demon Swordsman"](notes/rear-audit-art-prompts.md#demon-swordsman) | `art/rear-views` | Seen from behind as it walks up the board: today he is drawn side-on, his cape and blade out to the right. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Vampire Lord** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Vampire Lord"](notes/rear-audit-art-prompts.md#vampire-lord) | `art/rear-views` | Seen from behind as it walks up the board: today he is drawn in profile, his cape side-on. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Dread Pirate** (REAR-AUDIT) | 2 rear sheets, 56 cels | [rear-audit, "Dread Pirate"](notes/rear-audit-art-prompts.md#dread-pirate) | `art/rear-views` | Seen from behind as it walks up the board: today the skull face shows half turned towards us. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Time Witch (awakened)** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Time Witch (awakened)"](notes/rear-audit-art-prompts.md#time-witch-awakened) | `art/rear-views` | Seen from behind as it walks up the board: today her profile is turned to the left. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Banneret (awakened)** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Banneret (awakened)"](notes/rear-audit-art-prompts.md#banneret-awakened) | `art/rear-views` | Seen from behind as it walks up the board: today he is drawn side-on. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Archer** (REAR-AUDIT) | 1 rear sheet, 28 cels | [rear-audit, "Archer"](notes/rear-audit-art-prompts.md#archer) | `art/rear-views` | Seen from behind as it walks up the board: today the samurai archer reads as facing the viewer. Until it lands, the hero keeps its current art |
| 1 | **Rear view side-on: Inquisitor: walk 7 and 8** (REAR-AUDIT) | 4 cels | [rear-audit, "Inquisitor: walk 7 and 8"](notes/rear-audit-art-prompts.md#inquisitor-walk-7-and-8) | `art/rear-views` | Seen from behind as it walks up the board: today walk 7 and 8 are another, hooded figure with a staff. Until it lands, the hero keeps its current art |
| 1 | **Blinded, the new ailment** (EIDOLON-RIDERS) | 1 sheet: `blind.png`, 2 rows (a 6-frame halo, an icon) | [eidolon-riders](notes/eidolon-riders-art-prompts.md) | `art/eidolon-riders` | Foes blinded by Aurelan's call: a glare over the eyes and its chip's icon. Until it lands, the silence's ring and the curse's eye stand in, recoloured gold |
| 1 | **The quest board** (QUEST-BOARD) | 18: the village notice board, six papers open and six sealed, the seal (whole, cracked, broken), the nail, its flag, the stamp, the scraps | [quest-board](notes/quest-board-art-prompts.md) | `art/quest-board` | The quest menu is a medieval village notice board (weathered planks between two posts under a little roof, iron nails and straps) with aged, torn parchment papers nailed to it (parchment, a torn notice, a letter, a wanted poster, a scroll, a slip), each sealed until read and open once taken up: a Complete stamp on a paper done, a nail and a scrap left when one is torn down. Until it lands the board and papers are drawn in CSS |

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

### Rear views side-on (`art/rear-views`)

The side-on sweep (`docs/notes/rear-audit.md`, the film `docs/samples/rear-audit/side-on-sheet-1.jpg` to `-4.jpg`, the list `side-on.md`) found 32 rear sheets that do not read as walking away up the board. The director confirmed each from the film. They need drawing again; the Inquisitor needs only two cels. Each set below is one prompt; where a hero's base and awakened rears are both wrong they are one set, each sheet saved in its own folder against its own front.

Every sheet's grid, in order: idle (4), walk (8, two rows), an empty row, attack (4), hurt (4), dead (4), attack2 (4). The cel size, the baseline (the pixel row the feet stand on, counted from the cel's top, 0 first) and the body height (crown to soles in the idle and walk) are measured from the current sheets; keep them exactly, so the hero does not jump when it turns. Until each set lands, its hero keeps the art it has now.

#### Barbarian

Its rear sheets (`src/art/units/hero_res_barbarian_back.png`, `src/art/awakened/awakened_barbarian_back.png`): his head is drawn in profile, with his face and beard showing, so he walks across the picture rather than away. References: the front sheets (`src/art/units/hero_res_barbarian.png`, `src/art/awakened/awakened_barbarian.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Barbarian so it reads as walking away up the board: today his head is drawn in profile, with his face and beard showing, so he walks across the picture rather than away. The base sheet (hero_res_barbarian_back): save under art-source/rear-views/barbarian-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 154 × 133 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_barbarian.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_barbarian_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 132 of the cel (the top row is 0) in every standing cel; the body is 75 to 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_barbarian_back): save under art-source/rear-views/barbarian-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 152 × 122 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_barbarian.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_barbarian_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 121 of the cel (the top row is 0) in every standing cel; the body is 75 to 80 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Buccaneer (awakened)

Its rear sheet (`src/art/awakened/awakened_buccaneer_back.png`): his body is drawn side-on, the stride spread across the picture. References: the front sheet (`src/art/awakened/awakened_buccaneer.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/units/hero_res_buccaneer_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Buccaneer so it reads as walking away up the board: today his body is drawn side-on, the stride spread across the picture. The awakened sheet (awakened_buccaneer_back): save under art-source/rear-views/buccaneer-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 156 × 104 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_buccaneer.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_buccaneer_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0) in every standing cel; the body is 74 to 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/units/hero_res_buccaneer_back.png (the base Buccaneer's rear, which reads right). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Dhampir

Its rear sheets (`src/art/units/hero_res_dhampir_back.png`, `src/art/awakened/awakened_dhampir_back.png`): she is drawn as a profile walking right, her face and hat brim side-on. References: the front sheets (`src/art/units/hero_res_dhampir.png`, `src/art/awakened/awakened_dhampir.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Dhampir so it reads as walking away up the board: today she is drawn as a profile walking right, her face and hat brim side-on. The base sheet (hero_res_dhampir_back): save under art-source/rear-views/dhampir-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 144 × 105 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_dhampir.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_dhampir_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0) in every standing cel; the body is 76 to 82 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_dhampir_back): save under art-source/rear-views/dhampir-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 126 × 102 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_dhampir.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_dhampir_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 101 of the cel (the top row is 0) in every standing cel; the body is 79 to 83 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Kunoichi

Its rear sheets (`src/art/units/hero_res_kunoichi_back.png`, `src/art/awakened/awakened_kunoichi_back.png`): she is drawn side-on, running across the picture; the awakened one shows her cheek. References: the front sheets (`src/art/units/hero_res_kunoichi.png`, `src/art/awakened/awakened_kunoichi.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Kunoichi so it reads as walking away up the board: today she is drawn side-on, running across the picture; the awakened one shows her cheek. The base sheet (hero_res_kunoichi_back): save under art-source/rear-views/kunoichi-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 148 × 101 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_kunoichi.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_kunoichi_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 100 of the cel (the top row is 0) in every standing cel; the body is 75 to 81 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_kunoichi_back): save under art-source/rear-views/kunoichi-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 126 × 105 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_kunoichi.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_kunoichi_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 104 of the cel (the top row is 0) in every standing cel; the body is 77 to 83 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Arc Blade

Its rear sheets (`src/art/units/hero_res_arc_blade_back.png`, `src/art/awakened/awakened_arcBlade_back.png`): his helmet and its glowing visor are in profile, so he walks across the picture. References: the front sheets (`src/art/units/hero_res_arc_blade.png`, `src/art/awakened/awakened_arcBlade.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Arc Blade so it reads as walking away up the board: today his helmet and its glowing visor are in profile, so he walks across the picture. The base sheet (hero_res_arc_blade_back): save under art-source/rear-views/arc-blade-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 184 × 117 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_arc_blade.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_arc_blade_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0) in every standing cel; the body is 76 to 81 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_arcBlade_back): save under art-source/rear-views/arc-blade-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 158 × 119 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_arcBlade.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_arcBlade_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 118 of the cel (the top row is 0) in every standing cel; the body is 73 to 76 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Astral Sphinx

Its rear sheets (`src/art/units/hero_res_astral_sphinx_back.png`, `src/art/awakened/awakened_astralSphinx_back.png`): the whole beast is drawn side-on, her face in profile. References: the front sheets (`src/art/units/hero_res_astral_sphinx.png`, `src/art/awakened/awakened_astralSphinx.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Astral Sphinx so it reads as walking away up the board: today the whole beast is drawn side-on, her face in profile. The base sheet (hero_res_astral_sphinx_back): save under art-source/rear-views/astral-sphinx-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 204 × 125 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_astral_sphinx.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_astral_sphinx_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 123 of the cel (the top row is 0) in every standing cel; the body is 72 to 77 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_astralSphinx_back): save under art-source/rear-views/astral-sphinx-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 150 × 128 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_astralSphinx.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_astralSphinx_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 127 of the cel (the top row is 0) in every standing cel; the body is 72 to 77 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Knight

Its rear sheets (`src/art/units/hero_soldier_back.png`, `src/art/awakened/awakened_knight_back.png`): his head is in profile, his cheek and face showing. References: the front sheets (`src/art/units/hero_soldier.png`, `src/art/awakened/awakened_knight.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Knight so it reads as walking away up the board: today his head is in profile, his cheek and face showing. The base sheet (hero_soldier_back): save under art-source/rear-views/knight-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 152 × 116 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_soldier.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_soldier_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0) in every standing cel; the body is 73 to 77 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_knight_back): save under art-source/rear-views/knight-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 152 × 116 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_knight.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_knight_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0) in every standing cel; the body is 73 to 77 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Mercenary (awakened)

Its rear sheet (`src/art/awakened/awakened_mercenary_back.png`): his face is in profile. References: the front sheet (`src/art/awakened/awakened_mercenary.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/units/hero_res_mercenary_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Mercenary so it reads as walking away up the board: today his face is in profile. The awakened sheet (awakened_mercenary_back): save under art-source/rear-views/mercenary-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 162 × 112 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_mercenary.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_mercenary_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 111 of the cel (the top row is 0) in every standing cel; the body is 75 to 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/units/hero_res_mercenary_back.png (the base Mercenary's rear, which reads right). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Lancer (awakened)

Its rear sheet (`src/art/awakened/awakened_lancer_back.png`): the horse is drawn side-on, so horse and rider ride across the picture. References: the front sheet (`src/art/awakened/awakened_lancer.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/units/hero_res_lancer_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Lancer so it reads as walking away up the board: today the horse is drawn side-on, so horse and rider ride across the picture. The awakened sheet (awakened_lancer_back): save under art-source/rear-views/lancer-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 142 × 126 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_lancer.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_lancer_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 125 of the cel (the top row is 0) in every standing cel; the body is 71 to 75 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/units/hero_res_lancer_back.png (the base Lancer's rear: the horse seen from behind, its rump towards us). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Plague Doctor (awakened)

Its rear sheet (`src/art/awakened/awakened_plagueDoctor_back.png`): his beak mask and glowing eyes face the viewer. References: the front sheet (`src/art/awakened/awakened_plagueDoctor.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/units/hero_res_plague_doctor_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Plague Doctor so it reads as walking away up the board: today his beak mask and glowing eyes face the viewer. The awakened sheet (awakened_plagueDoctor_back): save under art-source/rear-views/plague-doctor-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 132 × 102 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_plagueDoctor.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_plagueDoctor_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 101 of the cel (the top row is 0) in every standing cel; the body is 78 to 81 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/units/hero_res_plague_doctor_back.png (the base Plague Doctor's rear, which reads right). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Rifle Bot

Its rear sheet (`src/art/units/hero_res_rifle_bot_back.png`): the visor's glowing eyes face the viewer. References: the front sheet (`src/art/units/hero_res_rifle_bot.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/awakened/awakened_rifleBot_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Rifle Bot so it reads as walking away up the board: today the visor's glowing eyes face the viewer. The base sheet (hero_res_rifle_bot_back): save under art-source/rear-views/rifle-bot/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 140 × 107 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_rifle_bot.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_rifle_bot_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 106 of the cel (the top row is 0) in every standing cel; the body is 74 to 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/awakened/awakened_rifleBot_back.png (the awakened Rifle Bot's rear, kept as it is). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Werewolf

Its rear sheets (`src/art/units/hero_res_werewolf_back.png`, `src/art/awakened/awakened_werewolf_back.png`, `src/art/units/hero_res_werewolf_awakened_back.png`): the head is turned side-on, with the snout in profile, while the body faces away. References: the front sheets (`src/art/units/hero_res_werewolf.png`, `src/art/awakened/awakened_werewolf.png`, `src/art/units/hero_res_werewolf_awakened.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Werewolf so it reads as walking away up the board: today the head is turned side-on, with the snout in profile, while the body faces away. The base (white) sheet (hero_res_werewolf_back): save under art-source/rear-views/werewolf-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 172 × 114 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_werewolf.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_werewolf_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 113 of the cel (the top row is 0) in every standing cel; the body is 76 to 82 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_werewolf_back): save under art-source/rear-views/werewolf-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 150 × 118 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_werewolf.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_werewolf_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0) in every standing cel; the body is 75 to 78 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The the red look sheet (hero_res_werewolf_awakened_back): save under art-source/rear-views/werewolf-the-red-look/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 156 × 118 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_werewolf_awakened.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_werewolf_awakened_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 117 of the cel (the top row is 0) in every standing cel; the body is 74 to 77 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Reaper

Its rear sheet (`src/art/units/hero_res_reaper_back.png`): he reads as facing the viewer: the skull at his waist and the hood's opening towards us. References: the front sheet (`src/art/units/hero_res_reaper.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/awakened/awakened_reaper_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Reaper so it reads as walking away up the board: today he reads as facing the viewer: the skull at his waist and the hood's opening towards us. The base sheet (hero_res_reaper_back): save under art-source/rear-views/reaper/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 160 × 106 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_reaper.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_reaper_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 105 of the cel (the top row is 0) in every standing cel; the body is 76 to 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/awakened/awakened_reaper_back.png (the awakened Reaper's rear, which reads right). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Demon Swordsman

Its rear sheets (`src/art/units/hero_res_demon_swordsman_back.png`, `src/art/awakened/awakened_demonSwordsman_back.png`): he is drawn side-on, his cape and blade out to the right. References: the front sheets (`src/art/units/hero_res_demon_swordsman.png`, `src/art/awakened/awakened_demonSwordsman.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Demon Swordsman so it reads as walking away up the board: today he is drawn side-on, his cape and blade out to the right. The base sheet (hero_res_demon_swordsman_back): save under art-source/rear-views/demon-swordsman-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 192 × 116 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_demon_swordsman.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_demon_swordsman_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0) in every standing cel; the body is 75 to 84 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_demonSwordsman_back): save under art-source/rear-views/demon-swordsman-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 174 × 128 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_demonSwordsman.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_demonSwordsman_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 127 of the cel (the top row is 0) in every standing cel; the body is 74 to 81 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Vampire Lord

Its rear sheets (`src/art/units/hero_res_vampire_lord_back.png`, `src/art/awakened/awakened_vampireLord_back.png`): he is drawn in profile, his cape side-on. References: the front sheets (`src/art/units/hero_res_vampire_lord.png`, `src/art/awakened/awakened_vampireLord.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Vampire Lord so it reads as walking away up the board: today he is drawn in profile, his cape side-on. The base sheet (hero_res_vampire_lord_back): save under art-source/rear-views/vampire-lord-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 156 × 118 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_vampire_lord.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_vampire_lord_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 116 of the cel (the top row is 0) in every standing cel; the body is 73 to 77 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_vampireLord_back): save under art-source/rear-views/vampire-lord-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 132 × 116 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_vampireLord.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_vampireLord_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 115 of the cel (the top row is 0) in every standing cel; the body is 75 to 78 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Dread Pirate

Its rear sheets (`src/art/units/hero_res_dread_pirate_back.png`, `src/art/awakened/awakened_dreadPirate_back.png`): the skull face shows half turned towards us. References: the front sheets (`src/art/units/hero_res_dread_pirate.png`, `src/art/awakened/awakened_dreadPirate.png`) for the build, poses and timing; the current rear for each cel's pose and timing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Dread Pirate so it reads as walking away up the board: today the skull face shows half turned towards us. The base sheet (hero_res_dread_pirate_back): save under art-source/rear-views/dread-pirate-base/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 176 × 104 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_res_dread_pirate.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_res_dread_pirate_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0) in every standing cel; the body is 78 to 82 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. The awakened sheet (awakened_dreadPirate_back): save under art-source/rear-views/dread-pirate-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 124 × 104 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_dreadPirate.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_dreadPirate_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0) in every standing cel; the body is about 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Time Witch (awakened)

Its rear sheet (`src/art/awakened/awakened_timeWitch_back.png`): her profile is turned to the left. References: the front sheet (`src/art/awakened/awakened_timeWitch.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/units/hero_res_time_witch_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Time Witch so it reads as walking away up the board: today her profile is turned to the left. The awakened sheet (awakened_timeWitch_back): save under art-source/rear-views/time-witch-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 146 × 100 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_timeWitch.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_timeWitch_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 99 of the cel (the top row is 0) in every standing cel; the body is 76 to 79 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/units/hero_res_time_witch_back.png (the base Time Witch's rear, kept as it is). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Banneret (awakened)

Its rear sheet (`src/art/awakened/awakened_banneret_back.png`): he is drawn side-on. References: the front sheet (`src/art/awakened/awakened_banneret.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/units/hero_res_banneret_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Banneret so it reads as walking away up the board: today he is drawn side-on. The awakened sheet (awakened_banneret_back): save under art-source/rear-views/banneret-awakened/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 142 × 105 transparent RGBA, one native cel. REFERENCES: src/art/awakened/awakened_banneret.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/awakened/awakened_banneret_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 104 of the cel (the top row is 0) in every standing cel; the body is 71 to 74 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/units/hero_res_banneret_back.png (the base Banneret's rear, which reads right). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Archer

Its rear sheet (`src/art/units/hero_samurai_archer_back.png`): the samurai archer reads as facing the viewer. References: the front sheet (`src/art/units/hero_samurai_archer.png`) for the build, poses and timing; the current rear for each cel's pose and timing; `src/art/awakened/awakened_archer_back.png` for the facing.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw the rear view of the Archer so it reads as walking away up the board: today the samurai archer reads as facing the viewer. The base sheet (hero_samurai_archer_back): save under art-source/rear-views/archer/<action>-<frame>.png, named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs), each 138 × 104 transparent RGBA, one native cel. REFERENCES: src/art/units/hero_samurai_archer.png (its front sheet in the same order: the build, colours, weapon and each cel's pose and timing) and src/art/units/hero_samurai_archer_back.png (the current rear: each cel's pose and timing; it faces wrong). SCALE AND BASELINE: the feet stand on pixel row 103 of the cel (the top row is 0) in every standing cel; the body is 67 to 76 px tall from crown to soles in the idle and walk, as now; the hurt and dead rows keep the same ground line. FACING: seen from BEHIND, walking away up the board, in the rear-right three-quarter view the board's camera sees: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance. No face, no eyes, no chest; at most the edge of an ear or cheek past the hair or collar. The facing to match: src/art/awakened/awakened_archer_back.png (the awakened Archer's rear, which reads right). POSES: each cel is the front sheet's cel of the same name, turned round; idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

#### Inquisitor: walk 7 and 8

Both Inquisitor rears are a mixed build: walk 1 to 6 are the Inquisitor (a sun-judge's robe, a crossbow on the base and a blazing sword on the awakened), but walk 7 and 8 are another figure, hooded, holding a staff. References: walk 1 to 6 of `src/art/units/hero_res_inquisitor_back.png` and `src/art/awakened/awakened_inquisitor_back.png` (the build, the facing and the stride to finish).

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Redraw walk 7 and walk 8 of the Inquisitor's two rear sheets so they match the figure in walk 1 to 6; today they are another, hooded figure with a staff. Base: save art-source/rear-views/inquisitor/walk-7.png and walk-8.png, each 144 × 110 transparent RGBA, one native cel; REFERENCE src/art/units/hero_res_inquisitor_back.png, walk 1 to 6 (the first walk row and the first two cels of the second): the same sun-judge, robe, hair and crossbow, the same facing. Awakened: save art-source/rear-views/inquisitor-awakened/walk-7.png and walk-8.png, each 130 × 107 transparent RGBA; REFERENCE src/art/awakened/awakened_inquisitor_back.png, walk 1 to 6: the same awakened armour, sun halo and blazing sword, the same facing. Seen from BEHIND exactly as walk 1 to 6, walking away up the board; no face. SCALE AND BASELINE: the feet on pixel row 108 (base) and 106 (awakened) of the cel, the top row 0; the body 73 to 80 px (base) and 75 to 82 px (awakened) tall, as in walk 1 to 6. POSES: walk 7 and 8 finish the eight-step stride, so it loops from walk 8 back to walk 1 without a jump. Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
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
