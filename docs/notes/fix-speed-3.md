# FIX-SPEED 3: 0.810.0 on a phone

0.809.0 and 0.810.0 brought 138 attack strips, films for five Eidolons' calls with their landings, their music, and Duchess as the seventh.
Measured against 0.808.0, on this machine at CPU x4, one build at a time in turn, the middle of three. No real phone was measured.

## Where it was worse, and what was done

- **Pictures handed to the graphics card mid-fight.** In the first fight after a cold start they cost 208 ms on 0.808.0 and 214 on 0.810.0, up to some 60 ms in one
  frame. Now 9, and low in every round (`swing-ready.md`).
- **The fight as a whole.** Work past 50 ms a frame over 12 s, the middle of five quiet rounds, 0.808.0 / 0.810.0 / now: the first fight 2,903 / 2,549 / 2,601 ms,
  which is level; a boss at x2 1,981 / 2,266 / 1,746, better, though the rounds overlap (now 1,302 to 2,346; 0.810.0 1,901 to 2,887). An earlier three rounds gave the
  first fight 2,920 / 3,297 / 2,224: that gain did not repeat, so it is not claimed.
- **A wave won on a call's strike.** Duchess's word on a win asked where she stood on that very frame: 46 to 66 ms with Gorm. Asked once the frame
  is drawn now (`Duchess.saysSoon`), as her other words are.

## Where it was not

The calls told as films, each in its own fight, the wave ending on the strike (`tools/eidolon-restage/join.mjs`), ms of the page's own work:

| | Start, longest frame: 0.810.0 / now | Strike and cut together | Landing, longest frame |
|---|---|---|---|
| Askel | 43 / 50 | 116 / 116 | 56 / 44 |
| Nivra | 36 / 48 | 110 / 81 | 57 / 52 |
| Voltara | 43 / 39 | 109 / 80 | 54 / 54 |
| Gorm | 40 / 43 | 114 / 109 | 51 / 63 |
| Duchess | 37 / 41 | 75 / 67 | 40 / 39 |

No shader is built during any of them. 0.808.0 played another kind of call, so it is not set beside them.

The screens (`tools/fix-speed/tabs.mjs`), the browser's long tasks in the 2.5 s after the tap, first opening, 0.808.0 / 0.810.0 / now: the camp 680 / 533 / 648 ms, the War
Room 2,162 / 2,194 / 2,192, the Pact Gallery with seven 141 / 154 / 188. Level, within this machine's scatter. The War Room's first opening still has one frame of about a
second and a half, as it had.

## After 0.813.0

**A page's first call** costs more than those after it, and it is the one a player mostly sees; the table above is the middle of several in one page.
Whole calls on a boss's wave, six struck, ms of the page's own work, the middle of three pages (`join.mjs --bare`, which forces no
rubbish collection: that threw compiled code away just before the strike and made a first call look twice as dear):

| | Start | Strike and cut together: first call / second | Landing, longest frame: first / second |
|---|---|---|---|
| Gorm | 31 | 148 / 68 | 71 / 33 |
| Aurelan | 29 | 101 / 54 | 42 / 38 |
| Vaelkhar | 27 | 97 / 69 | 50 / 54 |
| Gorm, short | 34 | 142 / 95 | 70 / 46 |
| Aurelan, short | 32 | 109 / 50 | 45 / 32 |
| Vaelkhar, short | 30 | 125 / 75 | 73 / 42 |

No shader is built in any: the eclipse's three are among those rehearsed under the film, and its chains, tears and hands are drawn by the common one.
Vaelkhar's told on nine, a boss's extra chains among them (`--crowd 9`), against his six, the middle of nine calls each with another page running: strike
and cut 67 and 64, the landing's longest 59 and 53, an ordinary frame of it 25 and 22. (What the graphics card pays for the eclipse cannot be read here: this
machine has none.)
Gorm's strike frame has "Stone skin" over each hero struck in: it was drawn afresh for each, there and then. It is drawn once now, under the film
(`riderWord` in `render/fx.ts`), and all the fight's numbers and words share their styles (`styleOf`), so those alike are drawn once. His whole
frame is no quicker by any measure that repeats: what is left is spread thin over the game's own frame.

**The War Room's first opening** held one frame of over a second: both paintings decoded on the page's thread, the table laid, every piece drawn. The
table is laid while the camp is idle now, a step to a turn, its paintings decoded apart (`layTable` in `warTableView.ts`), and afresh after each run, as it
is let go when the home screen closes. Its pieces are decoded apart too, and the first picture waits for them (1.2 s at the most) so all come together. The
longest task, CPU x4, the middle of three: 1,240 ms, now 161; tapped as the camp comes up, 1,190 and 243 (`tools/fix-speed/warroom.mjs`,
`--soon`, `--camp`). The picture is the same to the pixel. The camp holds the laid table (14 MB) from a few seconds after it opens, where it held it
from the first visit to the War Room.

## Size

| | 0.808.0 | 0.810.0 | now |
|---|---|---|---|
| The whole game, each content once (an installed game keeps it all) | 474.1 MB | 488.3 | 483.5 |
| A new player, to the title | 21.8 MB | 22.0 | 22.0 |
| A mid-game save, to the camp | 73.3 MB | 66.7 | 66.7 |
| ... and all that comes behind it | 147.7 MB | 152.5 | 152.5 |

The two releases added 6.8 MB of call films, 3.6 MB of attack strips, 1.8 MB of Eidolons' effects and cards, 1.5 MB of Duchess's looks and sheets and 0.35 MB of the calls' music.
"Now" also holds 2.3 MB of call films merged in after 0.810.0.

**What shipped and nothing asked for**, 7.2 MB, is left out of the build now (`tools/unshipped.mjs`, held by `test/unshipped.test.ts`; the paintings stay in the
repository): the crown terrace's buildings and 65 of its 70 heroes (6.2 MB), the Armies page's old backdrop `war-room.png` (1.2 MB), `ic-stone.png`, the Calamity's rift and Hester's
sign.

Kept, and worth a word from whoever owns it: the old goat (her sheet, her walk, her costumes' sheets, two hats: some 0.26 MB) is drawn only with `SEVENTH` off. It can go with
that switch. Every film in `src/films/` has a rule that plays it.

## Memory

`tools/fix-speed/long.mjs`: whole army runs of fifteen waves with the horn blown in four, a different army and party each, the camp and its pages between; on a real
clock at x2, rubbish collected before each reading.

**One run of fifteen waves with four calls**, 0.810.0 and now alike: the heap 27 to 59 MB, the graphics card 237 MB, decoded bitmaps 36 MB at the camp before and after, no
film's player left. As an iPhone, at the camp after it, 0.808.0 and now: the card 158 and 167 MB, bitmaps 33 and 34, canvases 130 and 139, the heap 57 and 55.

**An hour in one page** (nineteen runs, 76 calls):

| At the camp | after 1 run | 5 | 10 | 15 | 19 |
|---|---|---|---|---|---|
| Decoded bitmaps | 36 MB | 36 | 36 | 36 | 36 |
| The graphics card | 237 MB | 272 | 251 | 273 | 282 |
| Canvases | 140 MB | 164 | 188 | 202 | 210 |
| The heap | 59 MB | 70 | 106 | 116 | 133 |
| The page's own process | 1,310 MB | 1,456 | 1,627 | 1,600 | 1,614 |

The page levels off after some ten runs, once every army and most heroes have been met. What is met for the first time stays: a hero's portraits and cut-outs, an army's pictures.

**What grew and was never given back**, found by playing one same run over and over: the heap gained about 3 MB a run, and 2 on 0.808.0. Mended:

- the frames of an effect atlas given up stayed registered on the renderer's empty picture (CAMP-REST gives them up at every camp, so it had made this faster);
- the board's painted creatures were cut from their sheet afresh for every board, and each cut stayed registered on the sheet;
- and this pass's own, before it went out: a sheet decoded for a fighter whose fight ended first (`swing-ready.md`).

Some 2,000 cuts were kept in five short runs, and none now. The hour above was played before the first two were mended.

**The 2 MB a run still left** was three things, found by two snapshots of the heap set side by side (`long.mjs --same --snap`: what grew, and what holds it):

- the measuring itself: the tool kept a weak reference to every canvas ever made. It sweeps them now;
- the renderer's drawing batches: each has a table of where a picture lies in it, and kept a slot for every picture it had ever held, a megabyte
  a run. Mended in `src/render/pixiMend.ts`;
- shapes taken down with their parents (`destroy({ children: true })`), whose lines and triangles the renderer kept: some 450 a run. Mended there too.
  `test/pixi-mend.test.ts` fails if a new version of the renderer no longer has what the mends take hold of.

One same run of ten waves four times over, the heap at each camp: 41.5, 42.6, 42.9, 43.6 MB, where with the shapes mended and not the tables it was 43.1, 45.7, 47.1, 48.9.
What is left, some 0.7 MB a run and falling, is the browser's own compiled code.

**The hour again on 0.813.0**, all seven Eidolons called, twenty-one runs and 84 calls, before the renderer's two mends and after them:

| At the camp | after 1 run | 5 | 10 | 15 | 21 |
|---|---|---|---|---|---|
| The heap, before | 55 MB | 72 | 97 | 113 | 148 |
| The heap, now | 43 MB | 50 | 53 | 56 | 58 |
| The page's own process, before | 1,349 MB | 1,516 | 1,605 | 1,649 | 1,748 |
| The page's own process, now | 1,311 MB | 1,497 | 1,582 | 1,650 | 1,662 |
| Canvases, now | 154 MB | 187 | 205 | 222 | 237 |

Decoded bitmaps are 42 MB at every camp and no film's player is left. The canvases still grow as before: each hero and army met for the first time leaves its
cut-outs. As an iPhone, the camp after one run, 0.813.0 without this work and with it: the heap 60 and 44 MB, the card 167 and 167, bitmaps 39 and 39 (at the most
134 and 140, one run of each), canvases 151 and 151.
