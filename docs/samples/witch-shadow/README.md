# WITCH-SHADOW: the Frost Witch's story as a shadow play (a sample)

A sample for the owner, not in the game: nothing in `src/` is touched. It tells her king's quest, *The Annotated Winter*
(`src/sim/questData/kings.ts`, `src/sim/questBattleData/kings.ts`), which today is told by six short painted scenes; she has no film in
`src/films/` but her cut of the ending.

- `witch-shadow.mp4`: 27.6 s, 720 x 1280, 30 frames a second, H.264 and AAC. `witch-shadow-sheet.jpg`: four frames a second.
- Made by `sh tools/witch-shadow/make.sh`.

| Time | What is seen | Words |
|---|---|---|
| 0 to 5.2 | Her, close, in profile: crown of ice, glasses lit by her own script. She writes on a great trunk with a quill of frost ("Too many leaves. See ch. 3."), nodding along the lines, her breath showing; frost grows over the panes. A squall takes the scene. | She wrote corrections on the wood. |
| 5.2 to 10.4 | The wood, her notes on every tree (*sic. Cite this. No.*). The trees open their eyes and close their twigs on her; satyrs charge. She draws her arm back and throws it: ice runs along the ground, holds them, breaks and falls as light. | The wood objected. |
| 10.4 to 15 | The Last Reader comes in two strides, plants his spear and looks down. Two boards swing in from the sides: the picture was a page all along, and he is closing the book on it. | Its oldest reader came to close her book. |
| 15 to 17.2 | The shut book, its title tooled in silver. Light finds the seam, frost runs over the boards, they crack. | "The end." |
| 17.2 to 21.3 | The covers burst. She stands before the page with a finger raised; the Reader, lunging, freezes from the ground up into a picture of ice; and she turns the page with him on it. | She turned the page. |
| 21.3 to 27.6 | The next page: a winter night, northern lights in the glass, the keep standing. She walks into the picture, lifts her hand, and her sign is drawn in light behind the towers; her flag goes up, the windows light, and she takes up her book. | A new chapter: a keep that would not fall. |

**Its own look beside the intro:** tall panes of cut ice, each faceted; blue, violet and white; frost ferns that grow; ice as a clear, bending
material; snow; northern lights taken a pane at a time; and the page and its covers. Her magic is the one bright colour.

**From the game:** her painting (`art-source/cine/ruler-frost_witch.png`), the Grove Spearlord's for the Last Reader (his fight's own look),
the satyrs' walks, the war table's keep, the land paintings for the glass's colours; the music `opening`, `villain` and `camp`; CC0 cues.
Drawn for it: her head in profile and her hand (her painting looks half towards us), the trees, the ice, the book.

## How much the next film would reuse

**Reused in this one as it stood:** the intro's puppet joints, frame stepper and contact sheet (about a fifth of the code). The look was
written afresh, because it had to be its own.

**For the next film, about 60% of the code is ready** (counted by size): the joints, stepper and sheets; the three shaders (glass, air and
page), whose colours, panes, frost, snow and northern light are settings; ice, shards, trees, sparks, breath, handwriting, captions; the
hand and hair of a close profile; the cutting of paintings and the mixing of sound. **New each time:** the story and its staging, the poses,
each new figure's joints (some minutes a painting), a drawn profile for whoever is seen close, the cue list, and something of its own in
the look.

**Time:** about 30 minutes from the brief to this film, 9 of them the full render (four cores, software graphics). A film in a look that
already exists should take 20 to 30 minutes too, more if the staging needs a second round.

**Size, before planning some 40:** this one is 5.7 MB. Her present scenes are drawn by the game and carry no video, so films in place of
such scenes add to the download: 40 at this size would be about 230 MB. Shorter films at a lower rate, or fetching them when due as the
rulers' endings are, would hold it down. (Films that replace films already in `src/films/`, 1.2 to 5.6 MB each, change it far less.)

## Still weak

- The sound has been measured (-23 LUFS), never heard.
- In the wood and at the end she is small and her lower half is one black mass: the head and the raised arm act, the skirt only sways.
- The satyrs are hard to make out once the ice has them.
- The Reader stands still for about a second and a half between planting his spear and the covers moving.
- Her notes on the trees run off the trunks on to bright glass, where they are faint.
