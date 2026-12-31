# EIDOLON-FILM-WIRE: the Eidolon chains' films in the game

The owner, on the EIDOLON-FILM clips ([eidolon-film.md](eidolon-film.md)): "These are so much better." This puts them in the game, where
EIDOLON-CINE-OFF ([eidolon-cine-off.md](eidolon-cine-off.md)) had put plain cards in place of the old in-engine films. Askel's three films
are in; the other four chains' sets are being made from the same tools and slot in as their files land.

## What plays where

Each chain has up to four films, `src/films/<chain>-prologue.mp4`, `<chain>-part.mp4`, `<chain>-trial.mp4` and `<chain>-binding.mp4`
(`src/eidolonFilmRules.ts`):

| Film | Plays before | From |
| --- | --- | --- |
| `<chain>-prologue` | the prologue's card | the Summoner's plaque and the quest log's "read it again" (`home.ts` `chainStory`) |
| `<chain>-part` | the battle's card, over its deploy | the chain's battle part (each chain has one: Askel's The Kennel Fires, Vaelkhar's The Guest Wing; `filmBattle`) |
| `<chain>-trial` | the trial's card, over its deploy | the chain's trial battle, for a chain that has one (Askel's has none) |
| `<chain>-binding` | the binding's card | the binding at the Summoner (`home.ts` `bind`) and its replay from the Pact Gallery, whose button reads "Watch the binding" once the film is in |

- The film plays full screen, then the card shows as before, with its words and buttons. This happens however the film ended: it ran out,
  Skip was pressed, or it could not load.
- A chain with no film, or a battle that is not the film's battle (the chain's other parts, every quest-board battle), shows the card alone.
- **Reduced motion:** the card shows at once, with a "Watch" row that plays the film over it (`filmPlan`: `play`, `offer` or `card`).
- **The Cinematics setting:** none of this reads it. The films play whatever it says, as the cards showed whatever it said.
- The old in-engine films stay behind `CHAIN_FILMS` (still off), as EIDOLON-CINE-OFF left them.

## Adding a chain's films

Drop its files into `src/films/`, named `<chain>-<prologue|part|trial|binding>.mp4` (the chain ids: `askel`, `nivra`, `aurelan`,
`voltara`, `gorm`, and `vaelkhar` once his chain is back), and build. A chain with both a battle part and a trial (Vaelkhar's, and the four
with trials) can have a film for each; the slots were keyed by the battle a film belongs to after the Vaelkhar film's builder found that
one "trial" slot could not hold both. Nothing else changes:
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
  - a film that has not started within 4 s (`FILM_START_MS`: a file that will not load or decode; 6 s until INTRO-SHADOW);
  - a film that stands still for 4 s once begun (`FILM_STALL_MS`).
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
caption width. What ships in `src/films/`:

| File | Length | Size |
| --- | --- | --- |
| `askel-prologue.mp4` | 16 s | 2.75 MB |
| `askel-part.mp4` | 14 s | 2.82 MB |
| `askel-binding.mp4` | 16 s | 2.64 MB |

That is 8.2 MB for Askel's set. All five chains at the same rate would add about 41 MB to the offline cache (372 MB today), MP4 only.
The WebM copies stay in `docs/samples/eidolon-film/` for review and are not shipped.

## Checked

- `npm run typecheck`; `npm run web` (the three films copied to `out/web/films/` and listed in `sw.js`).
- `npm test -- eidolon chain cine phone-back ui-standard credits audio-engine sound-pass store-ready`: 244 pass, with the new
  `test/eidolon-film-wire.test.ts` (8). It covers:
  - which film plays before which card, for every chain;
  - the trial-or-part rule, and no quest-board battle playing a film;
  - the plan's fallbacks and the deadlines;
  - the files' names and the build's copying and listing;
  - the card playing its film first, or offering it with "Watch";
  - the player letting the video go;
  - Back skipping it;
  - a hung fetch never holding the card back.
- `node tools/credits-now/audit.mjs --unused`: every asset has a credit. The audit now looks in `src/films/` and at video files, and the
  films' entry in `CREDITS.md` names Blender, the three music tracks and the CC0 sound effects.
- `node tools/eidolon-film-wire/shots.mjs` (after `npm run web`; the shots and `measured.json` are in `docs/samples/eidolon-film-wire/`).
  The Cinematics setting is off throughout, so the films play whatever it says.
  - **At 393 x 852, 360 x 780 and 412 x 915:** the prologue from the Summoner's plaque, The Kennel Fires before its deploy and the
    binding from the Pact Gallery each played (720 x 1280, with sound). Each was then skipped, or at 393 the prologue ran to its end, and
    its card followed with no film left on the page. Shots: `<film>-film-<width>.jpg` and `<film>-card-<width>.jpg`. The gallery's button
    read "Watch the binding".
  - **Reduced motion:** the binding's card came first with no film, and its Watch row played the film over it. The card was still there
    after Skip (`reduced-card-393.jpg`, `reduced-watch-393.jpg`).
  - **A film that will not load:** with the service worker kept out and the file answered 404, the card was up 2.3 s after the tap, which
    includes opening the gallery (`failed-card-393.jpg`).
  - **Memory:** the binding watched (3 s, then Skip) six times over, collecting garbage after each:

    | | Heap | DOM nodes | Listeners | Videos on the page |
    | --- | --- | --- | --- | --- |
    | Before | 23.5 MB | 2,995 | 1,957 | 0 |
    | After 1 | 23.6 MB | 3,007 | 1,957 | 0 |
    | After 6 | 23.9 MB | 3,040 | 1,957 | 0 |

    Nothing of a film stays. A bare video played from a blob and let go the player's way is collected completely (no DOM nodes left).
    An earlier run that seemed to keep about 150 nodes a film was the tool's own fault: it held handles on the film's elements through
    Playwright's `waitForSelector`. The memory loop now waits without handles.
  - The tool found one real fault on the way: the player waited for its fetch before watching its own deadline, so a fetch that hung
    could hold the card back until the fetch gave up. The fetch now races the film's end and is aborted with it, and `play()` is never
    waited on.

## Not done

- **The other four chains' films:** made by the builders on `claude/eidolon-film-<name>`; each lands by its three files.
- **A chain's battle after its win** still plays no film, as under EIDOLON-CINE-OFF (the page goes on to the piece or the binding).
- **Store builds:** they carry the same MP4s. The App Store's and Play's size limits are far above the cost.

## No grey play mark (NO-PLAY-MARK)

The owner, on the phone: "each video has a fraction of a second clip of a grey screen with a black play button". It is Android's: its web view draws a picture of its own on
any video that has no `poster`, until the first frame. A browser does not, so it was never seen in the tools. Each of the three places that make a video
(`eidolonFilm.ts`, and two in `eidolonCall.ts`) gives it a clear one (`CLEAR_POSTER`); a test counts them. Not yet seen on a real phone.
