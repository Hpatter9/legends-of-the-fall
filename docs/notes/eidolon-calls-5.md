# EIDOLON-CALLS 5: Aurelan before his window again

The owner put the painted-lion films of `eidolon-calls-4.md` aside (they stay on the branch, off) and asked to go back to the stained glass, with three new films. These three are in the look of his own quest
films (`aurelan-prologue`, `-trial`, `-binding`; `eidolon-shadow.md`): black paper before a lit rose window, side on, on a plain lit floor, and he black paper too, with only what burns in his paintings shining
through. Rough moving cuts, for the owner to choose from; nothing in `src/` changed and the game plays none of them.

| film | what happens |
| --- | --- |
| a. The Rose Window (9 s) | The host files up a hill by night. The panes open from the middle; the hill is his mane. He stands, and their shadows swing round behind them. Breath held; the roar: the window blazes and the host burns away from the edges in. |
| b. The Long Shadow (9 s) | One of ours on a hill against the low sun, the host before them. The shadow on the floor is a lion's, and runs from the hero's feet as its tail. It lifts its head, grows up the window, takes on his gold and leaps through the host, and the window behind is all morning. The hero has not moved. |
| c. The Lion in the Window (9.4 s) | He is leaded into the window in coloured glass. The host breaks in at the doors below. His glass eye turns; he pulls free, leaving a lion-shaped hole of day, lands, gathers himself and springs, and a pride of coloured light runs with him over the floor. One sweep, one roar; he steps back into the lead. |

- `tools/eidolon-shadow/aurelanglass.js`: the films, on his own film's glass (`aurelan.js`) with three things added: the blaze, a picture leaded into the panes, and its place left empty. `prep_rose.py`: his head from
  rest to the roar, the locks of his mane, him in coloured glass, and the host (the dead, from their battle sheets) walking and burning. `sound_glass.py`: the sound.
- To draw one: `python3 prep_rose.py`, `node render.mjs --film aurelanglass-a --out x.mp4`, `python3 sound.py aurelanglass-a x.mp4 out.mp4`.
