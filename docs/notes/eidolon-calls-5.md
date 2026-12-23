# EIDOLON-CALLS 5: Aurelan before his window again

The owner put the painted-lion films of `eidolon-calls-4.md` aside (they stay on the branch, off), asked for the stained glass again and was shown three films. **He chose A, the Rose Window**, and it is Aurelan's
attack in the game, on. B (the Long Shadow: a hero's shadow that is a lion's) and C (the Lion in the Window: he is leaded into the glass and pulls free) are in the same file as rough cuts, off; the game carries
nothing of theirs.

## The film (8.58 s; `src/callFilms/aurelan.mp4`)

| s | what happens |
| --- | --- |
| 0 to 1.5 | Night in the rose window, lit enough to read. Five of the dead, spaced, climb a hill with grass on it. His name, once. |
| 2.05 | The hill opens its eyes. Room is left for it. |
| 2.95 | He rises: the hill was his mane. Those on him are thrown off; the panes take light from the middle outwards; their shadows swing round. |
| to 6.15 | Breath held, his eyes narrowing, the light drawing in. |
| 6.15 | The roar: the gold in his mane flares, the panes blaze outwards from him a ring at a time, and each of the host burns away from the edges in. |
| 7.05 | He comes towards us till his mouth fills the frame. |
| 7.98 | The light breaks out of his mouth and is the whole picture, a wheel of gold glass, which the landing tears open. |

- **The short one**, for a call under Auto (1.58 s, `aurelan-short.mp4`): he is already up; the roar and the light.
- **The landing** is `src/render/blowDawn.ts` (`eidolon-restage.md`): shafts of morning on the foes, their shadows thrown long, his window's colours sliding over the tiles, the foes burnt through, the numbers,
  and his light on each hero he mends. No shake.
- **The music** is his own, whole and short (`src/audio/call/aurelan*.opus`, 74 and 11 KB), at -18 LUFS like the others'.

## Making it

- `tools/eidolon-shadow/aurelanglass.js`: the films, on his quest films' glass (`aurelan.js`) with the blaze, the lifted night and the wheel added. `prep_rose.py`: his head and the
  host (from their battle sheets) walking and burning. The head is his two paintings (`dreamina-clean/aurelan-card.jpg`, and `aurelan-figure.jpg` roaring), the closed one bent into the roaring one: his own mane,
  with more of its gold and rose let through than in the quest films; his mouth as it is painted, traced (two long fangs above, two below, the tongue) and lit from inside; and loose locks from the side of the
  painting laid along his crest. `stirred` in the film bends the mane in the wind a frame at a time, his face held still. `sound_glass.py`: the sound.
- `python3 prep_rose.py`; then `sh call.sh aurelanglass-a ...` and `aurelanglass-short` for the silent films (its head says how), `python3 score.py aurelan` for the music.
- A length changed is changed in `SHADOW_FILMS` too (a test holds them together).

## Checked

- In real fights with the game's own sound: 393x852 (the undead), 360x780 (the beasts), and the short one: no page errors, the film's last picture and the landing's first meet. Samples in
  `docs/samples/eidolon-calls-5/`.
- `clip.mjs --pick aurelan --check`: the whole call, skipped, a wave ended by the strike (the result waits for the blow), reduced motion, no tip over it.
- Flashes, the worst second: the film 1, the short one 2, the whole call in a fight 2 (three is the limit).
- Smoothness, on this throttled machine in one sitting, two runs each: a frame 95 and 97 ms on average for Aurelan, 100 and 91 for Voltara; the worst 483 and 467 against 483 and 450. The same, near enough; no real phone was measured.

## Weak

- The sound has been measured and never heard by ear.
- The host in the film are always the dead, whatever army is fought.
- In the short one the music and the roar are nearly all there is; the hill is not seen.
