# VAELKHAR-WINDOW: "He Comes Through the Window"

One of three ideas for Vaelkhar's attack film, as a moving cut with rough sound. **Nothing is switched on**: it is a sample
only, `docs/samples/vaelkhar-window/window.mp4` (9.55 s, 720x1280, 24 a second), and no game code reads it.

| From | What happens |
|---|---|
| 0.0 s | The wall of glass, the host before it. He crosses behind it, small, then larger; then one wing covers the whole wall. |
| 2.85 s | Stillness. His eyes light behind the glass; his name. |
| 3.85 s | Chains through the panes. The host hauls on them, and the glass bulges, its lead cracking gold. |
| 5.1 s | Silence, for half a second. |
| 5.6 s | He bursts through, his wings running off both edges, lit through and hung with glass. His claws come over the broken edge and bring the lower wall down as he climbs it; then he comes at us. |
| 6.95 s | The fire comes out of his jaws straight at us and fills the frame; the host is dragged past on both sides. |
| 8.15 s | The fire pours back down his throat, and his jaws come out of the dark round it; they shut at about 9.4 s: the blow. |

## How it is made

`tools/shadow-play/films/call-vaelkhar-window/`: `prep.py` cuts him from his own paintings, `window.js` is the glass and the
light (WebGL 2, true panes in depth), `film.js` the play, `film.json` the sound. `sound.py` makes his roar. Run `prep.py` first, then
`python3 tools/shadow-play/make.py film call-vaelkhar-window` (about a minute).

- His heads are enlarged softly, the small highlights taken down (`calm`); teeth, eyes, crown and violet seams stay clear.
- His body is cut from the great figure. His spread wings are drawn (`bones`, `spreadWings`), with that painting's own skin
  laid on them, as the painted ones are folded and cut off by the picture's edge.
- His jaws are in three pieces (`up`, `low`, `throat`), so that they can shut.

## Waiting

- **The owner's large paintings**, `art-source/vaelkhar-big/vaelkhar-front-roar.png` (2048 square) and `vaelkhar-front-wings.png`
  (3072 x 2048). `prep.py` looks for them by name and says when they are in; they still have to be measured and laid in by hand.
- The sound is rough. His roar (`sound.py`) is laid from two CC0 packs the game credits already, trazzz123's Deep monster roar and
  rubberduck's creature sounds, with a sub drop made here. In `film.json`, a cue `own/<name>` is the film's own file, `hush` a stretch
  of silence, `fade` the length of the fade at the end (`tools/shadow-play/make.py`).
- The tear on to the board, and a short version, are not begun.
