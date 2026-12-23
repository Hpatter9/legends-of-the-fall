# EIDOLON-CALLS 3: Aurelan's attack, three new films

The owner asked for three new films of at least eight seconds, more epic and truer to him, in place of longer cuts of the first two. **All three are finished films**, waiting
for the owner's choice: nothing in the game plays any of them, and nothing in `src/` changed. They are in `docs/samples/eidolon-calls-3/` on the branch (`aurelan-<name>.mp4`, 720x1280 with sound, and a sheet of stills of each).

- `tools/eidolon-shadow/lion.js`: Aurelan as a puppet with every joint, drawn as curves (no picture in him), so he is as sharp close to as far off. `beast`: from the side, on bones
  (hips, chest, neck, head, jaw, tail, three joints a leg, feet that stay where they are put), a walk, a bounding run, and named poses between which he moves. `face`: from in front, with depth,
  so it turns, looks up and down, opens its eyes and roars: some hundreds of leaded shards laid along the bones of the face and lit from above (from the throat as it roars), a heavy brow, scars of light. It is only ever seen alone, never on the side view's body. The mane is some 120 to 160 separate locks that take the wind.
- `tools/eidolon-shadow/aurelan3.js`: the three films. One glass, whose panes open wherever a film paints light (`lit` in `kit.js`, `uLit` in the shader).
- `tools/eidolon-shadow/prep_lion.py`: the outlines of the four fallen heroes (run after `prep_dawn.py`).
- `sh tools/eidolon-shadow/calls3.sh a 9.2 1-mane-is-the-sun` (`b 8.8 2-night-hunt`, `c 9.3 3-cathedral`): a small rough cut with its sound (`sound_calls3.py`) and its count of flashes; with a fourth word, `full`, the finished film.
- `node tools/eidolon-shadow/render.mjs --film aurelan3-a --still 1.7,4.9 --sheet x.jpg` for stills; `--film aurelanlook-a` for the lion's own sheet.

| film | what happens | how it ends |
| --- | --- | --- |
| `aurelan3-a` The Mane Is the Sun (9.2 s) | The host stands in the grey. The sun comes up slowly behind it, a ghost of a face in the disc; it opens its eyes. Cut to him whole, climbing over the edge of the world. The light goes out: a held breath. Cut to his face alone; it turns, and three blades of light sweep the field from far to near, men burning to gold and gone, the ground left shining. He roars, and we go in to the throat. | a wheel of long rays |
| `aurelan3-b` The Night Hunt (8.8 s) | Night fills the frame: a cowl with a thin moon in it and no face, two hands of bone, a cloak of leaded blue across the whole sky. He runs her down, dawn breaking in the glass at every landing; close beside him; the leap, held a second against the disc with her cloak wound round it. Down on the army, whose spears are flung and stand where they fall; the night torn in strips that fly outwards, off him; he roars. | rings going outwards |
| `aurelan3-c` The Cathedral of Light (9.3 s) | A dark nave; the foe kindle their torches in it. He goes by outside, the windows lighting as he passes, his shadow huge on the floor. His face fills the rose, his mane its petals; his eyes shut; dark. He roars, and the glass comes in at us. He leaps in through the broken rose, and in its shafts four fallen heroes get up, one after another, near to us. | the rose's petals |

Checked on the finished films: `flashes.py` finds one flash at most in any second of each (the limit is three); the sound is at -23 LUFS. They were looked at as sheets of eight
pictures a second, never played on a phone, and the sound has not been heard by ear. An attack's sound fades over its last fifth of a second only (`sound.py`), as the board opens there.
