# EIDOLON-CALLS 3: Aurelan's attack, three new films

The owner asked for three new films of at least eight seconds, more epic and truer to him, in place of longer cuts of the first two. **Stills only so far**, waiting for
a word before the full renders: nothing in the game plays any of this, and nothing in `src/` changed. Stills: `docs/samples/eidolon-calls-3/` on the branch.

- `tools/eidolon-shadow/lion.js`: Aurelan as a puppet with every joint, drawn as curves (no picture in him), so he is as sharp close to as far off. `beast`: from the side, on bones
  (hips, chest, neck, head, jaw, tail, three joints a leg, feet that stay where they are put), a walk, a bounding run, and named poses between which he moves. `face`: from in front, with depth,
  so it turns, looks up and down, opens its eyes and roars; it can stand on the side view's body. The mane is some 120 to 160 separate locks that take the wind.
- `tools/eidolon-shadow/aurelan3.js`: the three films. One glass, whose panes open wherever a film paints light (`lit` in `kit.js`, `uLit` in the shader).
- `tools/eidolon-shadow/prep_lion.py`: the outlines of the four fallen heroes (run after `prep_dawn.py`).
- `node tools/eidolon-shadow/render.mjs --film aurelan3-a --still 1.7,4.9 --sheet x.jpg` for stills; `--film aurelanlook-a` for the lion's own sheet.

| film | what happens | how it ends |
| --- | --- | --- |
| `aurelan3-a` The Mane Is the Sun (8.8 s) | The host marches in the grey. The sun comes up, its rays stirring; it opens its eyes; he climbs over the edge of the world, whole, and the host is tiny. The light draws in, quiet. His head turns, and three blades of light from the mane take the field a band at a time. He roars. | a wheel of long rays |
| `aurelan3-b` The Night Hunt (8.6 s) | Night flees, a hooded figure whose cloak is leaded blue with stars in it. He runs her down, dawn breaking in the glass at every landing; close beside him; the leap; held against the full disc with her in his claws; down on the army, and morning goes out from him. | rings going outwards |
| `aurelan3-c` The Cathedral of Light (9 s) | A dark nave with the foe in it. He goes by outside, the windows lighting as he passes, his shadow huge on the floor. His face fills the rose, his mane its petals; his eyes shut; dark. He roars, and the glass comes in. Pillars of light lift four fallen heroes; he leaps in among them. | the rose's petals |

Not done: the sound, the full renders, the count of flashes (`flashes.py`), and the movement watched at speed: only stills have been looked at.
