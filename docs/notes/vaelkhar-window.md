# VAELKHAR-WINDOW: "He Comes Through the Window"

One of three ideas for Vaelkhar's attack film, as a moving cut with rough sound. **Nothing is switched on**: it is a sample
only, `docs/samples/vaelkhar-window/window.mp4` (9.8 s, 720x1280, 24 a second), and no game code reads it.

| From | What happens |
|---|---|
| 0.0 s | The wall of glass, the host before it. He crosses behind it, small, then larger; then one wing covers the whole wall. |
| 2.85 s | Stillness. His eyes light behind the glass; his name. |
| 3.85 s | Chains through the panes. The host hauls on them, and the glass bulges, its lead cracking gold. |
| 5.6 s | He bursts through. The picture stands back to hold his wings, lit through and hung with glass; then he comes at us. |
| 7.2 s | The fire comes out of his jaws straight at us and fills the frame; the host is dragged past on both sides. |
| 8.45 s | The fire goes back down his throat; his jaws are over us, and shut at about 9.6 s: the blow. |

## How it is made

`tools/shadow-play/films/call-vaelkhar-window/`: `prep.py` cuts him from his own paintings, `window.js` is the glass and the
light (WebGL 2, true panes in depth), `film.js` the play, `film.json` the sound. Run `prep.py` first, then
`python3 tools/shadow-play/make.py film call-vaelkhar-window` (about a minute).

- His heads are enlarged softly, the small highlights taken down (`calm`); teeth, eyes, crown and violet seams stay clear.
- His body is cut from the great figure. His spread wings are drawn (`bones`, `spreadWings`), with that painting's own skin
  laid on them, as the painted ones are folded and cut off by the picture's edge.
- His jaws are in three pieces (`up`, `low`, `throat`), so that they can shut.

## Waiting

- **The owner's large paintings**, `art-source/vaelkhar-big/jaws.png` (open jaws from the front) and `whole.png` (all of him, wings
  spread). `prep.py` looks for them by name and says when they are in; they still have to be measured and laid in by hand.
- The sound is rough: the game's own music and cues, set to the films' loudness. He has no voice of his own yet.
- The tear on to the board, and a short version, are not begun.
