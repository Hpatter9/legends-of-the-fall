# FILM-WIRE-2: the story films in the game

EIDOLON-FILM-WIRE ([eidolon-film-wire.md](eidolon-film-wire.md)) put the Eidolon chains' films in the game. This wires in the others: the
nine warlords' entrances (WARLORD-FILMS 1 to 3; the Golem Forge's still to come), the nine armies' falls (ARMY-BROKEN-FILMS), the keep's
five stages (KEEP-GROWS-FILMS), the Long Road and the ending (ENDING-ROAD-FILMS), and a place for the intro (INTRO-FILM v2, still
rendering).

## The player, by name

A film is now `{ name, url }` (`Film` in `src/eidolonFilmRules.ts`; an Eidolon chain's also carries its `chain` and `part`, as before), so
any file in `src/films/` plays by its name (`filmNamed`). The player (`src/eidolonFilm.ts`) is unchanged for the Eidolon films: full screen,
Skip, Back, fetched whole as a blob, the card alone if the film is missing, will not start in 6 s or stalls past its length and 4 s. A
film may name a `fallback`: if it cannot be fetched within 8 s (`FILM_CUT_WAIT_MS`), the fallback is fetched in its place, and the start's
deadline is 8 s longer for it. Only the ending uses it.

`src/storyFilmRules.ts` (pure) picks which film each moment plays and keeps the flags; `src/storyFilm.ts` plays one (`playStory`) or, under
reduced motion, offers it on a card of the standard ornate menu with a "Watch" row and the moment's button (`offerFilm`).

## Every film, its hook, its flag

Every hook plays only as the scenes do: with Settings' Cinematics on and not in an auto-replay (`storyFilmsOn`, the page's `scenesOn()`).
Cinematics is off by default since CINE-OFF, so on a save that has not turned it on, none of them plays by itself (the Eidolon films still
do: they never read it). A missing file, or one that will not play, leaves the moment as it was before.

| Film | Size | Plays | Then | Once, by |
| --- | --- | --- | --- | --- |
| `orcs-warlord`, `undead-warlord`, `beasts-warlord`, `wildwood-warlord`, `labyrinth-warlord`, `ogres-warlord`, `infernal-warlord`, `yokai-warlord` (`golems-warlord` when it lands) | 2.3 to 2.9 MB each, 20.6 MB | `Game.startIntro`: the first meeting with an army's last boss (`warlordArmy`: its 15th wave's boss), read with `hasMet` before the entrance marks him met; not a quest battle's or a nemesis's boss, and not with Boss entrances off | the short entrance (`startIntro(true)`); the deploy waits under the film (`sceneHold`) | `Meta.films` (the film's name), set as it starts; and the entrance's own `Meta.entrances` |
| `army-broken-<army>`, all nine | 1.2 to 1.4 MB each, 12.2 MB | `Game.playDue` for `clear:<army>` (an army's first clear), in place of the old scene; the Scenes list's replay of it too (`playScene`) | the scene's end card (`endCard`), the next army's reveal, the result | the scene seen (`markSeen`, as before) |
| `keep-grows-1` to `keep-grows-5` | 1.4 to 2.1 MB each, 8.7 MB | `onBuilt`, when the keep's stage (`keepLookOf` of the castle's rank) passes the highest told; owed as a notice (`keepFilm`, first in the notices' order) so it plays on the main menus, never in a run | the Castle tab's map, its camera where the film ends (`filmEndCam`: world (512, 770), 360 world px across; `Home.keepFilmEnd`), then the building's card (the next notice) | `Meta.keepFilm`, the highest stage told; a save from before starts at its own stage (`settleKeepFilm`), so only stages still to come play |
| `the-long-road` | 2.2 MB | `Game.setOutOnRoad`, a set-out that is not "continue" | the War Council's pick (or a waystone's kept run), as before | `RoadMeta.filmed` in the road's save, set as it starts |
| `the-ending` (the Iron Stag's), or `ending/the-ending-<ruler>` | 5.6 MB; the cuts 3.4 MB each | a won wave's settle, the first clear that makes every army beaten (`endingDue`: `clearedCount` of nine), before that army's clear scene; or, for a save past all nine already (or the last clear made in Auto), a notice at the camp (`ending`: "The Last Keep stands" with Watch) | the army's clear scene, the hero earned, the result; the notice's Continue | `Meta.films` (`the-ending`), set as it starts; with Cinematics off it is not set, so the camp owes the card once they are on |
| `intro` (not in yet) | | `init`, a new save's title card's Begin (a tap, so it plays with sound), before the king pick; not on a test page with a seed | the king pick, the opening, the starter pick | `Meta.films` (`intro`) |
| `vaelkhar-part` (not in yet) | | the Guest Wing's deploy, before its card: the part-film slot `filmBattle(c, 'part')` already finds a chain's first battle part, its trial film its trial (`test/story-film-wire.test.ts` checks Vaelkhar's both) | the battle's card | as the Eidolon films |

**Reduced motion:** each moment shows its card first (the warlord's "A warlord comes", the army's fall, the keep, the road, the ending,
the intro), with "Watch" playing the film over it, and goes on with the card's button: after a warlord's card, the full entrance (in its
reduced-motion form), not the short one.

### The ruler's cut of the ending

`endingFilm(ruler)`: the player's ruler's own cut, `films/ending/the-ending-<ruler>.mp4`, when the build has it (`__ENDING_CUTS__`), with the
Iron Stag's as its fallback; the Iron Stag's alone for the Iron Stag, a ruler without a cut (the Ember Sovereign and the Starlit Empress
today), and the store build. The cuts are copied for the web build alone (`build.mjs`), never listed in the service worker's `FILES` and
never in `node build.mjs --store play`; the service worker's runtime cache may keep one that was fetched, as it does any file. Offline, the
cut's fetch fails and the Iron Stag's, cached, plays. Seven cuts are in (Sun Viper, Frost Witch, Ash Empress, Rose Duchess, Moon Oracle,
Storm Corsair, Gilded Necromancer); more drop into `src/films/ending/` by name.

## Offline and size

Every top-level film in `src/films/` is copied to `out/web/films/` and listed in the service worker's `FILES` (`build.mjs`, as before); the
rulers' cuts are not. Measured on this branch:

- **The films this adds, kept offline:** 24 files, 49.3 MB (warlords 20.6, falls 12.2, keep 8.7, road 2.2, ending 5.6). `out/web/films` is
  97.4 MB with the Eidolon films and the cuts; `out/web` as a whole 488 MB.
- **The rulers' cuts (web only, not cached):** 7 files, 23.7 MB.
- **The Play build** (`node build.mjs --store play`): the same 49.3 MB of films added and no cuts; its `films/` is 73.7 MB, the whole build
  465 MB.

`test/eidolon-film-wire.test.ts` now takes the story films' names (`STORY_FILM_NAMES`) and the rulers' cuts in `src/films/ending/` beside
the chains', and still fails on any other file. `CREDITS.md`'s films entry is now "The game's films", and `credits-map.json` and the
credits audit know `src/films/ending/`.

## Checks

- `npm run typecheck`; `npm test -- film` (the wire test and `test/story-film-wire.test.ts`: each hook's pick, the flags, the fallbacks, the
  ruler's cut, the keep's notice, the road save's flag, the map's hand-over camera, Vaelkhar's slot, the page's hooks), and the tests of the
  files touched (`first-hour-2`'s title-card order now lets the intro sit between Begin and the king pick).
- `node tools/film-wire-2/check.mjs` (`ONLY=intro,warlord,reduced,fall,keep,road,ending`, `REBUILD=0`, `W=` / `H=` for another phone):
  builds a copy with stand-in `intro.mp4` and `golems-warlord.mp4` (taken out again) and checks every hook in the browser with `__game`, at
  393 x 852: the intro after Begin, then the king pick (none with Cinematics off); the Orc Warlord's film with the deploy held, the short
  entrance after it, none the second time, the Golem Forge's once its file is in and none in the real build (the Forge Titan's full entrance);
  reduced motion's card with Watch, then the full entrance; the Undead Legion's fall, no old scene after it, its end card; the keep's film
  owed first, then the Castle's map at the film's last view (512, 770, 393 / 360), none for a build that leaves the stage; the road's film,
  then the War Council, its flag saved, none the second time; the ending's card at the camp, Watch playing the Sun Viper's cut, and the Iron
  Stag's with the cut's address blocked. The reduced-motion card was also checked at 360 x 780 and 412 x 915. Shots in
  `docs/samples/film-wire-2/`. Not checked in the browser: the ending at a live ninth clear (the wave's settle); the unit test holds its
  place before the clear scene.

## Left for later

- The intro's v2 file and the Golem Forge's warlord: drop them into `src/films/` as `intro.mp4` and `golems-warlord.mp4`; nothing else.
- `vaelkhar-part.mp4`, being reworked: the slot is there.
- The keep's films end by day; at dusk and night (from 18:00) the map draws its dusk set and the last frame will not match (KEEP-GROWS-FILMS'
  note: a dusk ending would be a second render of each last shot).
- With Cinematics off by default, the story films are mostly unseen; turning them on for everyone (or making them ignore the setting, as
  the Eidolon films do) is one line in `storyFilmsOn` and the page's hooks, and the owner's call.
