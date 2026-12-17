# EIDOLON-FILM-WIRE: the Eidolon chains' films in the game

The owner, on the EIDOLON-FILM clips ([eidolon-film.md](eidolon-film.md)): "These are so much better." This puts them in the game, where
EIDOLON-CINE-OFF ([eidolon-cine-off.md](eidolon-cine-off.md)) had put plain cards in place of the old in-engine films. Askel's three films
are in; the other four chains' sets are being made from the same tools and slot in as their files land.

## What plays where

Each chain has up to three films, `src/films/<chain>-prologue.mp4`, `<chain>-trial.mp4` and `<chain>-binding.mp4`
(`src/eidolonFilmRules.ts`):

| Film | Plays before | From |
| --- | --- | --- |
| `<chain>-prologue` | the prologue's card | the Summoner's plaque and the quest log's "read it again" (`home.ts` `chainStory`) |
| `<chain>-trial` | the battle's card, over its deploy | the chain's trial battle; for a chain with no trial (Askel's), its battle part: The Kennel Fires (`filmBattle`) |
| `<chain>-binding` | the binding's card | the binding at the Summoner (`home.ts` `bind`) and its replay from the Pact Gallery, whose button reads "Watch the binding" once the film is in |

- The film plays full screen, then the card shows as before, with its words and buttons. This happens however the film ended: it ran out,
  Skip was pressed, or it could not load.
- A chain with no film, or a battle that is not the film's battle (the chain's other parts, every quest-board battle), shows the card alone.
- **Reduced motion:** the card shows at once, with a "Watch" row that plays the film over it (`filmPlan`: `play`, `offer` or `card`).
- **The Cinematics setting:** none of this reads it. The films play whatever it says, as the cards showed whatever it said.
- The old in-engine films stay behind `CHAIN_FILMS` (still off), as EIDOLON-CINE-OFF left them.

## Adding a chain's films

Drop its files into `src/films/`, named `<chain>-<prologue|trial|binding>.mp4` (the chain ids: `askel`, `nivra`, `aurelan`, `voltara`,
`gorm`), and build. Nothing else changes:
- `build.mjs` copies whatever is there to `out/web/films/`;
- it lists each file in the service worker's `FILES`, so it plays offline;
- it tells the page which are in (`__FILMS__`).

A chain can land one film at a time. `test/eidolon-film-wire.test.ts` fails on a file in `src/films/` that is not MP4 or not named for a
chain's film. Only MP4 (H.264 and AAC) ships: every phone the game runs on plays it, and one encoding keeps the offline cache to one copy.

## The player (`src/eidolonFilm.ts`)

- **Fetching:** the film is fetched whole, as a blob, and played from an object URL rather than by its address. The service worker answers
  from its cache with the whole file, and a video that asks for byte ranges (Safari does) will not play that. A blob plays offline
  everywhere.
- **Layout:** a full-screen black layer (`#filmHost`, over everything) holds the video, `playsinline` and `object-fit: cover`, and a Skip
  button top right in the safe area. The screens under it are left out of drawing while it plays (`body.filmUp`, as `body.revealUp` does).
- **Sound:** it plays with sound (it follows a tap); if the phone refuses, it plays muted rather than not at all. The game's own sound is
  held while it plays (`holdSound`: faded out, its clock stopped), since the film carries its own music, and comes back after it.
- **How it ends:**
  - its end, Skip, Escape or the phone's Back (`backRules.ts`, `#filmHost`);
  - a film that has not started within 6 s (`FILM_START_MS`: a file that will not load or decode);
  - a film that runs 4 s past its own length (`FILM_SLACK_MS`: a stall).
- **Memory:** however it ends, the video is paused, its source removed and reloaded empty (which lets the decoder go), the object URL
  revoked and the layer taken off the page.
- One film plays at a time.
- The captions are burned into the picture. `tools/eidolon-film/post.py` now keeps every caption within the middle 74% of the frame's width
  (`SAFE`), because a phone taller than 16:9 crops the film's sides when it fills the screen (412 x 915 shows the middle 80%).

## Askel's pieces, modelled

The owner's other ask: the plain ball, ring and cone on the binding's altar, and the trial's plain collar ring, replaced
(`tools/eidolon-film/props.py`):
- **The Ember Heart:** the piece's own painting from the game's gear atlas (`emberAmulet`, the art its sigil already uses; `prep.py`
  `ember-heart`), standing on the altar, glowing and pulsing, turned to the camera as it circles.
- **The Kennel Collar:** a modelled iron band with a ring of rivets, a bevelled brass buckle plate with the keep's crest glowing in it, and
  a D-ring. In the trial it lies half sunk in the embers, its iron heated at the rim; on the altar it lies flat.
- **The Kennel Bell:** a hand bell turned on a lathe from its outline (a flared lip, two raised bands, the clapper inside) with a turned
  wooden handle, in worn silver.
- The metals are worn (`worn_metal`): grime in patches, polished and dull by noise, a fine hammered bump. A cool rim light from behind and a
  warm key from the camera's side let their edges read against the dark.

The binding (its first two shots) and the trial (its last shot) were rendered again, and all three films finished again with the safe
caption width. FILMSIZES

## Checked

CHECKS
