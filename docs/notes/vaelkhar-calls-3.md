# Vaelkhar's three attack films

Three films for the owner to choose between, 9 s each, 720 x 1280. Films only: nothing is wired in or switched on.

- `vael-1`, The Last Night: he lies round the moon, tightens till it goes out, comes down over us and breathes a flood of dark. One lamp, two eyes, the jaws.
- `vael-2`, The Broken Window: he rears up behind the window, breaks it and comes through; the army goes past him into the dark; the glass mends with them in it.
- `vael-3`, The King of Shadows: the men's shadows leave their feet, run together and climb; he rises from them, bows to one man, and his wings close.

The finished films and stills are in `docs/samples/eidolon-calls-3/` on the branch.

## The beast

`tools/shadow-play/dragon/body.js` builds him afresh for every frame as a solid on a skeleton, and draws him with his own depth. `beast(pose)` takes his
spine (ten points, head to tail), which way his back faces, his look, jaw, breath, wings and legs. `broad` gives him the wide chest for the shots where he
faces us; `yaw` turns a pose. `camera`, `render` and `lay` put him into the paper world as one more sheet. `fangs` and `gates` are his teeth and his wings
filling a picture by themselves.

`dragon/world.js` has what stands round him: water that gives him back, dark that runs together (`goo`), smoke (`puff`), thick glass (`slab`) and men with
light on their edges (`rimMan`). `films/vael-poses` shows him in six poses. `dragon/dragon.js` and `prep.py` are the older cut-out dragon; these films no
longer draw it.

The shared glass has one new setting, `uBow` (the window pushed out towards us), off unless a film asks for it. Two frames each of `orcs-warlord` and `witch`
were drawn with and without it and are the same to the pixel.

## To make them

`python3 tools/shadow-play/make.py film vael-1` (then `vael-2`, `vael-3`); `make.py look vael-1 2.8,3.6` for stills;
`python3 tools/eidolon-shadow/flashes.py <film>` for the flash check (at most 3 in any second).
