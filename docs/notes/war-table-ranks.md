# WAR-TABLE-RANKS: each army's piece on a base of the metal its stars have earned

The owner: each army's piece on the war table (`docs/notes/war-table.md`) shows how far along its stars the player is, through its
plinth. Then the owner's correction: the ghostly flame marks the fight for the last stretch, not the finished army; an army with every
star won is defeated, its piece fallen, still tappable (its page opens as before: the owner still wants it played for materials).

## The rule

`baseRank(stars, most)` in `src/warTableRules.ts` (pure, `test/war-table.test.ts` covers every boundary), by the army's stars out of its
own most (`armyStars(m, a).max`, 11 today, never written in):

| Stars (of 11) | Base |
| --- | --- |
| 0 to 2 | copper |
| 3 to 5 | silver (`SILVER_AT`, 3/11 of the most, rounded up) |
| 6 to 8 | gold (`GOLD_AT`, 6/11) |
| 9 and 10 | the legend: gold wreathed in a ghostly flame, the fight for the last stretch (`FLAME_LEFT`: the flame burns while 2 stars or fewer are left) |
| 11 | fallen: the army defeated |

With another most the marks move with it (22 stars: silver from 6, gold from 12, the flame on 20 and 21, fallen on 22). The director is
confirming with the owner that the flame starts at 9; if not, `FLAME_LEFT` is the one number to change. An army not met keeps its brass
"?". The fallen piece is the one look of a beaten army: the crossed-out seal by a beaten camp is no longer drawn.

## The looks (all looks only)

- **The metals** are the owner's paintings, graded (option (a) of the brief, no new paintings needed): `tools/war-table/pack.py` takes
  each army's plinth's side faces (the band within the plinth's side height of the piece's lowest paint, a column at a time, measured by
  eye for each army: `SIDE`) and maps them through a ramp of the metal, dark to bright, by the painting's own lightness, so the painted
  light, grain and rivets stay; copper takes a hint of verdigris in its darkest recesses. Each metal is a picture of the side faces alone
  (`<army>-<metal>.webp`, 27 of them, about 220 KB), laid over the piece where `TablePiece.metal` says. The figure and the top face are
  never touched. The legend's and the fallen piece's base are the gold.
- **Star pips**: one small star a star along the plinth's front (lit gold for each won, dim for the rest), on the wood above its band,
  following the octagon's front edge (`TablePiece.pips`, nine points the pips are strung along); shown once zoomed in to read.
- **Soft lights** (the glow under the flame, the smoke, the dust, the glints' halos) are one soft dot a colour, made once and laid down
  scaled, not a gradient made each frame.
- **Sheen**: a slow band of light sweeping across a silver or gold plinth every seven seconds, each at its own time (`sheenAt`).
- **Gold glints**: four small four-pointed twinkles round a gold or flaming plinth, each now and then (`glintAt`).
- **The ghostly flame** (the legend): pale blue-white spectral tongues licking slowly up off the plinth's rim, rendered in Blender from
  code (`tools/blender-fx/ranks/flame.py`, the rune stones' ghost-flame shader slowed and paled; `pack.py` beside it packs
  `legend-flame.webp`, 16 frames of 192 px in two rows, 237 KB, and `src/warTableFlameData.ts`). Two passes: the flames behind the rim's
  middle drawn under the pieces, those before it over them, fainter, so the figure stands inside the fire. It is packed with its light as
  its cover (a dim pixel see-through, a bright one solid and bright), so laid down with a plain blend it reads as light and never lays a
  grey film over the wood (a first pack, laid down plainly, did; an added blend fixed it but cost more), and only each row's painted part
  of a cell is copied (`FLAME.box`). A soft pale-blue pool of light on the map under it and seven faint embers drifting up. It is laid on each plinth's
  own rim (`TablePiece.rim`: the top's front edge and half-width, measured by `pack.py`).
- **The fallen piece**: a stand-in until the owner's paintings land (prompts below): the upright piece on its gold base, its figure and
  plaque gone ashen grey (made once an army, `ashen`), cracked through the plaque, the figure and the plinth, leaning a few degrees where
  it was knocked, a wisp of smoke curling off it, and the game's dagger planted by it. A first try tipped the whole painting over on
  its side in code; a 3/4 painting turned flat on the screen read as a tablet floating over the camp, not a piece lying down, so the
  broken look took its place ("toppled or broken", the brief). A painted `fallen-<army>` drops in by name.

## The rank-up moment

`rankUps(shown, now)` names the armies whose base has risen since the table last showed them; the bases last shown are kept on the
device (`localStorage` `legends.tableRanks`; looks only, no change to the save). An old save's first look plays nothing (it notes the
bases as they stand), nor does an army just met. The table opens on the first such army (in place of the next army to fight; an army
asked for by WAR-TABLE-BACK still wins), and its moment begins once the table is on show with no army page over it; each is noted as
shown as it begins, so it plays once. They play one after another, each only once its army is in view: when the next one's army is
off the screen the camera glides to it first (0.9 s, eased; a finger on the map stops the glide). `rankMoment(ms, reduced)` (2.2 s):

- **a new metal**: a flash in the metal's light, the new metal washing up the plinth over the old (the pieces' layer keeps the old
  until the moment ends), and a chime (`setChime2`);
- **the flame reached**: the flash, then the flame catching from 1.2 s (`setChime3`);
- **the last star won**: the flame gutters out over 0.6 s (with a crackle), the piece goes ashen, cracks spread and it falls into its
  lean from 0.7 s, landing at 1.3 s with a small bounce and a stone thud, and dust puffs up where it lands.

With motion reduced: the flame still (one frame), no sheen, glints, embers, smoke or dust, and a moment is the chime and the new base at
once. On the battery saver or the automatic cool mode (COOL-RUN, a phone running hot or low: `saverOn()`) the flame stands on one frame
and its glow does not breathe, and the small life (embers, smoke, sheens, glints) is left out (`calm`, `still`); the small life rests too
while a finger moves the map, and the faint flames before a rim are drawn only once zoomed in to see them.

## The cost

The metals and pips are drawn into the pieces' layer (WAR-TABLE-ART), so they cost nothing a frame at rest; the flame, glow, embers,
sheens, glints, smoke and a moment are drawn each frame, only for the pieces in view. A sheen is laid on a small canvas of the plinth's
side faces before it is added to the table, only while it sweeps. Download: about 460 KB more (the metals and the flame), every file
under `ui/war-table/` and so in the service worker's list (`build.mjs`).

`node tools/war-table/perf.mjs --ranks [--saver]` (393x852 at two device px, the CPU throttled four times, a save with one army at each
base and the camera on the flaming Wildwood with the silver, gold and fallen pieces in view), main's build (0.683.0) against this one,
alternating runs, medians, frames a second (`docs/samples/war-table-ranks/perf-*.jsonl`):

| | main | WAR-TABLE-RANKS |
| --- | --- | --- |
| At rest (the cap is 30) | 26.8 | 23.3 |
| Panning (the cap is 60) | 28.5 | 25.7 |
| At rest, the saver | 29.7 | 29.6 |
| Panning, the saver | 39.2 | 40.2 |
| A frame's drawing, at rest (ms) | 1.0 | 2.0 (1.4 on the saver) |

Unthrottled the table holds its 30 a second at rest at all three phones with the flame burning (`ranks.mjs`, `legendFps`). On the saver
and the automatic cool mode (where a phone that runs hot or low ends up) the table costs what it did. In full life, on this throttled
desktop browser that lays down every picture in software, the moving flame (two scaled copies a frame) and its small life cost about
three frames a second of the 27; the runs swing by about five either way. Before it was cut (only each flame row's painted part
copied, the soft lights from a dot made once, the flame laid down plainly, the small life resting during a pan, the still flame laid in
the layer) the first build cost about ten (16.5 at rest).

## Art

`docs/notes/war-table-ranks-art-prompts.md`: nine prompts, one toppled piece an army (`art/war-table-ranks`,
`art-source/war-table-ranks/<army>-fallen.png`, 640 x 640, the plinth's base's middle at (320, 500) as the upright pieces); a row in
`docs/art-needed.md`. Credited in `CREDITS.md` (the graded metals are the owner's paintings; the flame is original, from Blender).

## Not built

- The army page's header in the same metal (optional in the brief).
- Secret locations on the map (the owner's idea for later): nothing here stands in their way; the table's pieces are a list of camps
  read from `ARMIES` and its rules are pure, so a secret site can join as another kind of piece with its own state.

## Checks

`npm run typecheck`, `npm run web`, `npm test -- war-table armies store-credits ui-standard`. `node tools/war-table/ranks.mjs` at
393x852, 360x780 and 412x915 (a save with one army at each base; the five together, each close; the three moments a frame at a time;
motion reduced; that a moment plays once): shots in `docs/samples/war-table-ranks/`. `node tools/war-table/perf.mjs --ranks` (the CPU
throttled four times) against main's build. `node tools/war-table/ranks.mjs --clip <file>` films the moments for the owner (on
`claude/war-table-ranks-clips` only).

## ART-WIRE-5: the owner's toppled pieces

The nine paintings landed (PR #787) and are packed by `tools/war-table/pack.py` as `fallen-<army>.webp` (36 to 45 KB each), each sized and
stood by its own plinth like the upright pieces. A defeated army's piece is now the painting, with the dagger planted by it; the greyed
stand-in only plays inside the topple: the flame gutters out, the piece goes ashen and cracks and falls into its lean, and as the dust rises
it crossfades into the painting (at once with motion reduced). `node tools/war-table/ranks.mjs --fallen` shows all nine at the three phones
(`docs/samples/art-wire-5/fallen-*.jpg`); the moment's frames are `docs/samples/art-wire-5/ranks/rankup-fallen-*`.
