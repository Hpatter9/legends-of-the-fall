# EIDOLON-CALLS 4: Aurelan made again, in depth

The owner did not like the three films of `eidolon-calls-3.md` and asked for three more. What those three shared was the flat, leaded lion, so he is made again as a solid beast. **Stills only so far**,
for the owner to see before anything moves: `docs/samples/eidolon-calls-4/` on the branch (`aurelan-new-lion.jpg`, one key picture for each film, and `aurelan-face-old-above-new-below.jpg`: the first face read as a bear, so the head was sculpted again). Nothing in `src/` changed and the game plays none of it.

- `tools/eidolon-shadow/dawn/sculpt.py`: the lion sculpted as solids run together and cut into a mesh, with his bones' hold on every point, a lion's marks, the lie of his fur, and the roots of his coat
  (150,000 hairs) and mane (1,500 locks). Needs numpy and scikit-image; writes `dawn/work/` (not kept in git).
- `cards.py`: the men, cut from the game's own paintings, and the banners and spears left on the field.
- `lion.js`: his bones and legs (each foot goes where it is put), his mane as strands of light that wind lifts (some 60,000 drawn), the light under his skin, his shadow. `stage.js`: light kept brighter than
  white, its bloom and its rays. `world.js`: the glass sky (only the sky is glass now, and quiet), clouds, ground, men, mist, dust. `films.js`: the pictures.
- To draw them: `python3 dawn/sculpt.py`, `python3 -I dawn/cards.py`, then `node render.mjs --page /dawn/film.html --film sheet --still 0,1,2 --sheet x.jpg` (`faces`, `keys`; `clay` is the bare sculpture).

| film | what will happen |
| --- | --- |
| The First Dawn | A dead, frozen field and our fallen banners. A spark on the horizon: he runs at us and the day comes with him. He passes over the camera; the light takes the host. |
| The Pride of the Sun | He roars on a crag over our heroes' shoulders; the clouds break, and a pride made of light pours down both sides of us and through the host, he the last and largest. |
| The Hand of Heaven | Storm over a whole army. Two eyes, then his head as large as the sky, his mane running out into the storm cloud itself. He sets one paw of light down on the army; silence; our heroes stand whole in the print. |

Not done: any movement, sound, or the count of flashes.
