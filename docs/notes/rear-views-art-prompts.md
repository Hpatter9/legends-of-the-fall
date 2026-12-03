# Rear views drawn again (REAR-AUDIT)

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

## Strigoi: the base rear's idle and walk in the cape-wing build

The base rear sheet mixes two builds. Its walk 5 to 8 and its attacks are #771's red cape-wing build. Its idle 1 to 4 and walk 1 to 4 are an older build, and walk 1 to 3 stand 4 to 6 px higher (baseline 120 to 122 against 126).

The references:

- `art-source/vampire-rear-wings/nightstalker/walk-5.png` to `walk-8.png`, `attack-1.png` to `attack-6.png` and `attack2-1.png` to `attack2-6.png`: the build, the facing and the scale to match.
- `idle-1.png` to `idle-4.png` and `walk-1.png` to `walk-4.png` in the same folder: the poses and timing to keep.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save eight rear sprites for the Strigoi (hero_res_nightstalker_back) under art-source/rear-views/strigoi/idle-1.png, idle-2.png, idle-3.png, idle-4.png, walk-1.png, walk-2.png, walk-3.png and walk-4.png. Each is 168 × 128 transparent RGBA, one native cel. REFERENCES (attach them): art-source/vampire-rear-wings/nightstalker/walk-5.png to walk-8.png, attack-1.png to attack-6.png and attack2-1.png to attack2-6.png are the accepted cels from #771; copy their build exactly. That build is the red cape-wing build: the crimson membranes hang from roots behind the shoulder blades like a split cape, the near wing is larger and the far wing recedes behind the torso, with white hair, dark armour and gold greaves. The old idle-1 to idle-4 and walk-1 to walk-4 in the same folder give only the pose and the timing of each cel; do NOT copy their build. FACING: he faces AWAY from the viewer, in the rear-right three-quarter view, walking up the board. We see his back, the back of his white hair, the backs of his arms and the outer faces of both wings. Show no face, no chest and no chest straps. SCALE AND BASELINE: his soles stand on pixel row 126 of the cel (counting the top row as 0) in all eight cels, never higher. His height from the top of his hair to his soles is 79 to 80 px, the same as walk-5 to walk-8, with his body centred where those cels put it. POSES: idle 1 to 4 is a slow breathing loop, standing still, the wings settling a little with each breath. Walk 1 to 4 is the first half of the stride and leads straight into the accepted walk-5, so the eight steps loop smoothly. Dark gothic fantasy painted pixel art matching the accepted cels, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

## Strigoi awakened: the whole rear sheet from behind

The awakened Strigoi's rear sheet (`src/art/awakened/awakened_nightstalker_back.png`) faces the viewer in every row: it shows his face and chest. Every cel needs drawing again from behind.

The references:

- `src/art/awakened/awakened_nightstalker.png`, the front sheet: the build, the poses and the timing.
- The Strigoi's accepted rear cels in `art-source/vampire-rear-wings/nightstalker/`: how his wings read from behind.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save the awakened Strigoi's full rear sheet as separate cels under art-source/rear-views/strigoi-awakened/<action>-<frame>.png. The names are idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 (28 PNGs). Each is 146 × 113 transparent RGBA, one native cel, matching the grid of src/art/awakened/awakened_nightstalker_back.png. REFERENCES (attach them): src/art/awakened/awakened_nightstalker.png is the front sheet in the same order. Its build gives his awakened armour, his colours, his weapon and his wings, and each cel's pose and timing. art-source/vampire-rear-wings/nightstalker/walk-5.png and attack-1.png show how the Strigoi's wings read from behind. FACING: every cel is seen from BEHIND, in the rear-right three-quarter view, walking up the board away from the viewer. We see his back, the back of his head and hair, the backs of his arms and the outer faces of his wings, the near wing larger and the far wing receding. Show no face and no chest. The current rear sheet shows both, and that is the fault to fix. SCALE AND BASELINE: his feet stand on pixel row 112 of the cel (counting the top row as 0) in every standing cel. He is about 77 px tall from the crown to the soles in the idle, the same scale as the front sheet's cels. The hurt and dead rows keep the same ground line, and dead-4 lies along it. POSES: each cel is the front sheet's cel of the same name, turned round. Dark gothic fantasy painted pixel art matching the awakened front sheet, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

## Corsair Surgeon: idle and walk from behind

The base rear sheet (`src/art/units/hero_res_corsair_surgeon_back.png`) shows his face in the idle and walk rows.

The references:

- `src/art/units/hero_res_corsair_surgeon.png`, the front sheet: the build.
- The rear sheet's own attack, hurt and dead rows: the facing to keep.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save twelve rear sprites for the Corsair Surgeon (hero_res_corsair_surgeon_back) under art-source/rear-views/corsair-surgeon/idle-1.png to idle-4.png and walk-1.png to walk-8.png. Each is 134 × 110 transparent RGBA, one native cel. REFERENCES (attach them): src/art/units/hero_res_corsair_surgeon.png is his front sheet: his coat, hat, belt and colours. The current rear sheet src/art/units/hero_res_corsair_surgeon_back.png gives the pose and timing of each idle and walk cel; its attack rows give the facing to match. FACING: he faces AWAY from the viewer, in the rear-right three-quarter view, walking up the board. We see the back of his head and hat, the back of his collar, the back of his long coat with its tails and the backs of his arms and boots. His face is hidden; at most the edge of one ear or cheek shows past his collar. SCALE AND BASELINE: his soles stand on pixel row 108 of the cel (counting the top row as 0) in all twelve cels. He is 81 to 82 px tall from the top of his hat to his soles, the same as the current cels. POSES: idle 1 to 4 is a slow breathing loop, standing still. Walk 1 to 8 is one full stride loop, his coat tails swinging. Each cel keeps the timing of the current cel of the same name. Dark gothic fantasy painted pixel art matching the production sprites, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

## Corsair Surgeon awakened: idle and walk from behind, the vials seen from behind

The awakened rear sheet (`src/art/awakened/awakened_corsairSurgeon_back.png`) faces the viewer in its idle and walk rows.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save twelve rear sprites for the awakened Corsair Surgeon under art-source/rear-views/corsair-surgeon-awakened/idle-1.png to idle-4.png and walk-1.png to walk-8.png. Each is 126 × 111 transparent RGBA, one native cel, matching the grid of src/art/awakened/awakened_corsairSurgeon_back.png. REFERENCES (attach them): src/art/awakened/awakened_corsairSurgeon.png is the front sheet: his awakened coat, hat, colours and the vials on his belt. The current rear sheet gives the pose and timing of each idle and walk cel. FACING: he faces AWAY from the viewer, in the rear-right three-quarter view, walking up the board. We see the back of his head and hat, the back of his coat and the backs of his arms and boots. His face is hidden. The vials on his belt are seen from BEHIND: the glass bottles and their stoppers ride at the back and hips of the belt, partly hidden by his coat, the near hip's vials clearest. SCALE AND BASELINE: his soles stand on pixel row 110 of the cel (counting the top row as 0) in all twelve cels. He is 77 to 79 px tall from the top of his hat to his soles, the same as the current cels. POSES: idle 1 to 4 is a slow breathing loop, standing still. Walk 1 to 8 is one full stride loop, the vials swinging a little. Each cel keeps the timing of the current cel of the same name. Dark gothic fantasy painted pixel art matching the awakened front sheet, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

## Astrax: the head turned away up the board

Astrax's rear sheet (`src/art/units/mythic_astrax_back.png`) holds his head side-on in profile in the idle, the walk and both attacks, while his body faces away.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save Astrax's rear cels under art-source/rear-views/astrax/<action>-<frame>.png. The names are idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4 and attack2-1 to attack2-4 (20 PNGs). Each is 180 × 150 transparent RGBA, one native cel, matching the grid of src/art/units/mythic_astrax_back.png. REFERENCES (attach them): the current src/art/units/mythic_astrax_back.png gives his body, armour, colours, scale and each cel's pose and timing; keep all of them. src/art/units/mythic_astrax.png is the front sheet: the build of his head and antler crown. FACING: his whole figure faces AWAY from the viewer, in the rear-right three-quarter view, looking up the board. His head is turned the same way as his body, away from us, never side-on in profile as in the current cels. We see the back of his neck, the back of his skull and his antler crown from behind, the tines spreading up and outward, the near side of the crown larger. No eye, muzzle or face shows; at most the tip of the far ear. SCALE AND BASELINE: his feet stand on pixel row 145 of the cel (counting the top row as 0) in every cel. He is 90 to 101 px tall from the antler tips to the feet in the idle, the same as the current cels. Only the head and neck change; his body keeps its place in the cel. POSES: each cel is the current cel of the same name with the head turned away. In the attacks the head follows the strike up the board, away from us. Dark gothic fantasy painted pixel art matching the production sprites, with crisp edges. One fully isolated sprite per PNG. No guides, floor shadows, text or effects. Original work.
```

## Orrun: the rear alternate's in-betweens, to his crouched keys

This replaces #784. That strip was drawn off-model and is held back. Orrun's rear alternate attack (the attack2 row of `src/art/units/mythic_orrun_back.png`) is a crouch: his keys stand 87, 78, 74 and 73 px tall over the same ground line. The in-betweens must fall between them. Once this strip lands, add `"orrun-rear-alternate": ["mythic_orrun_back"]` to `tools/hero-attack-inbetweens/sources.json` and run the packer.

```text
Repo Hpatter9/legends-of-the-fall, branch art/rear-views. Save to art-source/hero-attack-inbetweens/orrun-rear-alternate.png: one row of two cels, each 180 × 146 transparent RGBA, side by side (360 × 146 in all). These are Orrun the Worldroot stag's alternate attack in-betweens, seen from BEHIND exactly as in the attack2 row of src/art/units/mythic_orrun_back.png. REFERENCES (attach it): src/art/units/mythic_orrun_back.png. Its attack2 row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match. The left cel falls between keys 1 and 2; the right cel falls between keys 3 and 4. FACING: the stag's head and antlers face AWAY from the viewer, up the board, the same way as in every key, never turned side-on. SCALE AND BASELINE: his hooves stand on pixel row 141 of the cel (counting the top row as 0) in both cels, exactly as in the keys. He crouches: the left cel is about 82 px tall from the antler tips to the hooves (between the keys' 87 and 78), and the right about 73 to 74 px (between 74 and 73). His body sits where the keys put it, with no shift left or right. Keep the same bark, moss and gold armour as the keys. Painted pixel art matching the production sprites, with crisp edges, one opaque pose per cel. No lettering, guides, shadows or effects. Original work.
```
