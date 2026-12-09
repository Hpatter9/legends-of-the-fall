# The War Council's grid in painted faces (OWNER-LIST D)

The owner: "The party building screen should use the heroes' picture art to show the heroes up top to be selected."

## What changed

The War Council's hero grid (PARTY-LINE 2's compact tiles) showed each hero's pixel sprite. Each tile now shows the hero's painting cut
to its face and shoulders, from the art the game already has: the plain half-length portrait (`src/art/heroes/<kind>-portrait.webp`), or
the awakened form's (`awakened-<kind>.webp`) once the hero has awakened (`awakenedOf`).

- **The cut** (`python3 tools/owner-list-d/cut.py`, as the king-faces bust was cut by `tools/king-faces/cut.py`): at the face HUD-FACES
  found in each painting (`HUD_FACES` in `src/heroFaceRules.ts`), framed as `bustRect` frames a bust: a little over twice the face across,
  its top a little above the face so the face sits in the upper part and the shoulders show under it, as wide as the tile's picture room is
  (136 x 104 px; the room is 1.2 to 1.35 wide to tall at the three phones), on the tiles' own dark green where a painting is cut out round
  its figure. 140 tiles (70 heroes, two forms each), 609 KB in all, about 4.5 KB each, in `src/art/party-faces/`.
- **Faces checked by eye, and overrides** (the director's review of the first cut found the werewolf's tile showing the back of its head,
  the karasu's only ribbons, the yamabushi's wings and the barbarian's face cut low): `python3 tools/owner-list-d/sheet.py` lays every
  tile, plain beside awakened, with its name under it, in `docs/samples/owner-list-d/all-tiles.webp`. Read against it, the HUD-FACES boxes
  frame a hero's face well for a small round portrait, but where a box is big (a creature, a whole scene) the bust's crop took in nearly the
  whole painting and the face came out small or at its edge, and a few boxes sit off the face. `cut.py`'s `OVERRIDE` gives 24 tiles their
  own framing (the face's centre, or a creature's head, and the crop's width, as shares of the painting, measured with a grid laid over it;
  the face 40% down the crop): the werewolf, karasu (the crow's head), yamabushi (the tengu's face), barbarian, juggernaut, bell warden,
  kraken, lancer, samurai commander, rifle bot, siege bot, reaper, priestess and demon swordsman; and both forms of the four mythics, whose
  paintings are whole scenes (Ilyra, Vael and Nyxara's faces, Astrax the dragon's head, Orrun the stag-headed tree's head).
- **Every hero has a painting**, so no tile falls back to its sprite today: `cut.py` lists any it leaves out ("none"), and
  `partyFaceRules.ts` (`partyFaceUrl`, `NO_PARTY_FACE`) gives the sprite to a kind with no painting or face box, so a new hero without art
  yet keeps its sprite by itself.
- **On the tile** the picture fills the face's room (`object-fit: cover`, held to its upper part); the class sigil, level, rank stars,
  the army ahead's ▲/▼ mark, the selected state (the gold frame and ◆), the quest's padlock and a rested hero's dimming all stay as they
  were. The grid's paging, the drag, Auto-pick, the hold for the card and the no-scroll rule are untouched (the tile's size and the page
  size are the same).
- **The party standing on the bar** over March to battle stays as sprites (`partyLine.ts` is unchanged).

## Kept light

- The tiles are separate small webps, fetched by URL as the grid needs them (game.js does not grow), served as `party-faces/<name>.webp`
  and listed for offline play with the hero art (`build.mjs`, `HERO_ART_FILES`).
- **Decoded ahead** (SUMMON-SMOOTH's rule, `src/partyFaces.ts`): every owned hero's tile is fetched and decoded as the game starts (the
  Council's constructor) and again as the Council opens (a hero just joined or awakened adds its own), each picture once; a page turned or
  a filter changed shows decoded pictures at once.
- Until a tile has decoded (a slow first load) the hero's sprite stands in under it, and the picture fades in over it; a picture that will
  not load leaves the sprite.

## Checks

- `test/owner-list-d.test.ts` (new): which tile a hero shows (plain, awakened, none for a summon or a foe); every hero's two tiles cut, each
  a webp under 12 KB and all under 900 KB; the build copying them and listing them for offline play; the grid showing the painting with
  the sprite under it until it decodes and decoding ahead; the bar's party unchanged.
- `npm run typecheck`, `npm run web`, and the full `npm test`.
- `node tools/party-line/shots.mjs <build> docs/samples/owner-list-d --tag=before|after` (main's build for the before): "no problems" both
  times (nothing over another, nothing scrolling, no page error) at 393x852, 360x780 and 412x915. Shots in `docs/samples/owner-list-d/`:
  `before-full` / `after-full` (a party of five chosen against the Golem Forge, the marks showing) and `before-empty` / `after-empty`, at
  the three sizes; `all-tiles.webp`, every tile with its name.
