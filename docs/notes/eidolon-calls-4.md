# EIDOLON-CALLS 4: Aurelan made again, in depth

**Put aside by the owner** for a return to the stained glass (`eidolon-calls-5.md`); kept on the branch, off.

The owner did not like the three films of `eidolon-calls-3-aurelan.md` and asked for three more. Stills first, for the owner to see before anything moved: `docs/samples/eidolon-calls-4/` on the
branch (his face roaring and at rest, the leap, and one key picture for each film). Nothing in `src/` changed and the game plays none of it.

**He is his own paintings** (`art-source/eidolons/dreamina-clean/aurelan-figure.jpg` and `aurelan-card.jpg`), as Duchess's film is hers: near-black bronze, with only the paint's brightest strokes left
burning, his eyes, crown and roar alight, his mane glowing and moving in the wind with living strands behind and across it. A lion sculpted in depth came first; its face never read as him, so only its
paw and its strands are kept: the sculpted body is never shown with the painted head. Rules: the dawn is always behind him; never dead front (no painting shows it: `aurelan-front-art-prompts.md`).

- `tools/eidolon-shadow/dawn/paint.py`: the two paintings taken apart (outline, mane, face, mouth, strokes, what burns, the sun's rays, where strands grow), and the pride's outlines from his leap sheet.
  `painted.js` lights and draws them.
- `parts.py`: both paintings cut into the parts that move (jaw, brow, eyes, head, neck, three layers of mane, body; and on the leap both forelegs, both hind legs and the tail; the crown and rays are a
  layer of their own), the paint healed behind every cut, and how the resting face goes over into the roar (eyes to eyes, lips to lips, locks to locks). `parts.js` moves them. The loop
  (`aurelan-loop-black-bronze.mp4`, 4 s, joins to itself) is the proof: he breathes, turns his head a little, draws in, and roars. Black bronze only: the owner keeps the glass films.
- `tools/eidolon-shadow/dawn/sculpt.py`: the lion sculpted as solids run together and cut into a mesh, with his bones' hold on every point, a lion's marks, the lie of his fur, and the roots of his coat
  (150,000 hairs) and mane (1,500 locks). Needs numpy and scikit-image; writes `dawn/work/` (not kept in git).
- `cards.py`: the men, cut from the game's own paintings, and the banners and spears left on the field.
- `lion.js`: his bones and legs (each foot goes where it is put), his mane as strands of light that wind lifts (some 60,000 drawn), the light under his skin, his shadow. `stage.js`: light kept brighter than
  white, its bloom and its rays. `world.js`: the glass sky (only the sky is glass now, and quiet), clouds, ground, men, mist, dust. `films.js`: the pictures.
- To draw them: `python3 dawn/sculpt.py`, `python3 -I dawn/cards.py`, `python3 dawn/paint.py`, then `node render.mjs --page /dawn/film.html --film sheet --still 0,1,2 --sheet x.jpg` (`painted`, `keys`; `clay` is the bare sculpture).

| film | what will happen |
| --- | --- |
| The First Dawn | A dead, frozen field and our fallen banners. A spark on the horizon: he runs at us and the day comes with him. He passes over the camera; the light takes the host. |
| The Pride of the Sun | He roars on a crag over our heroes' shoulders; the clouds break, and a pride made of light pours down both sides of us and through the host, he the last and largest. |
| The Hand of Heaven | Storm over a whole army. Two eyes, then his head as large as the sky, his mane running out into the storm cloud itself. He sets one paw of light down on the army; silence; our heroes stand whole in the print. |

**Rough cuts** of all three are in the samples (`aurelan-rough-1` to `-3`, 9.2 to 9.4 s, 720x1280, rough sound at -23 LUFS, no more than 2 flashes in any second). `dawn/cuts.js` holds them shot by shot
(`face`: his head anywhere, from rest to roar; `whole`: him bounding, his limbs swung from their joints); `world.js` `mark` draws the ring and the pool of light on the ground, and `crater` the broken, burning ground his paw leaves (real depths, `craterY`); `sound_calls4.py` the
sound. To draw one: `node render.mjs --page /dawn/film.html --film firstdawn|pride|hand --out x.mp4`, then `python3 sound.py call4-firstdawn|call4-pride|call4-hand x.mp4 out.mp4`.

Rough still: his legs (shown short, or with light over the feet); his whole figure has only the one pose, so the bound is his limbs swinging in it; the name is not on any of them; nothing is blurred by its speed.
