# The Google Play listing (PLAY-LISTING)

The owner's ask: fix the store description (no Nemesis War, seven Eidolons and not six), retake the screenshots from the current game, take
the Developer page out of the Play version only, and leave the Shop off until it is set up during the closed test. The whole checklist is
[store-readiness.md](store-readiness.md).

## The words

`docs/store/listing/`: `title.txt`, `short.txt` and `full.txt`, each copied whole into its box in Play Console, Main store listing.

- The Nemesis War is switched off, so its line is gone. There are seven Eidolons, told as the shadow plays a player sees.
- The number of heroes in a party is not given (it went from five to four in 0.826).
- The Shop is off, so nothing is said of purchases. `with-shop.txt` is the last line to use from the day it opens.
- `test/store-listing.test.ts` fails if a line grows too long for its box or stops being true (the count of Eidolons or lands, the Nemesis War).

## The Developer page

`devPageOn(store)` in `src/settings.ts`: on the web and in the GitHub release's app, never in a store's build. `node
tools/store-ready/dev-shots.mjs` opens Settings in both builds and fails if the web's lacks the row or Play's has it. The 0.822.0
and 0.823.0 bundles still have the page, so neither should go to Play.

## The pictures

`npm run web && node tools/store-ready/shots.mjs --write` takes them all. The eight, in order (a store page shows the first two or three
before a swipe):

1. `combat`: a real fight mid-wave, the Beast Packs closing on the party in their autumn land, the king on his disc behind
2. `eidolon`: Askel's film, the Cinderhound over the host, black on stained glass
3. `heroes`: the Heroes tab, every hero a stained-glass window
4. `rookery`: the ravens leaving with the king's letter
5. `ultimate`: Kenji's Issen, its cut-in over the fight
6. `camp`: the Battle Overlook, the party round its fire
7. `warroom`: the campaign map on the war table
8. `keep`: the Castle map

`feature-graphic.png` is a moment of the intro film (`FEATURE` in the tool: which, and how far down its picture), with the name beside it.
Spares taken with `--all`: the Long Road's page, a hero's page and five other fights. To choose another frame, look at
`out/store-shots/contact.jpg` and change `PICKS`.

**These are of 0.827**: the three with a fight in them (`combat`, `eidolon`, `ultimate`) taken with its battle effects, the other five at
0.826 and unchanged since. A fight does not play the same twice in the tool, so take its frames, choose, then keep those very ones:
`node tools/store-ready/shots.mjs combat-f`, then `--write --last`.

## Play Console while the Shop is off

The bundle built with `REVENUECAT_ANDROID_KEY` empty has no Shop and never starts RevenueCat, so it sends nothing anywhere. The answers
in section 7 of the checklist are for the day the Shop opens. Until then:

| Form | Answer now | Change when the Shop's build goes up |
| --- | --- | --- |
| Data safety: does the app collect or share user data? | No | Yes, section 7's table |
| Content rating: can users buy digital goods, or random items? | No | Yes to both; fill in the questionnaire again |
| Ads | No | No |
| The full description's last line | `full.txt` as it is | `with-shop.txt` |

Since 0.826, none of these changes an answer:

- **Report a problem** (Settings) writes a report the player reads whole and sends from another app. Google's Data safety page calls data
  "collected" when the app itself sends it off the device, and excuses a hand-over to another app that the user asks for and expects. It
  does not speak of problem reports by name, so this is our reading. Should the game ever send a report by itself, the answer is Yes
  (Diagnostics, Crash logs).
- **Vibration** and **reminders** happen on the phone alone. Look through Play Console's App content list at the first upload for any form
  about notifications; we know of none while no exact alarm is asked for.

**The contact address.** Play shows one publicly on the listing. It is the owner's support address,
`zombiegoatstudiossupport@gmail.com`, and the privacy policy, the terms page and the report button must carry the same one.

The forms must be changed **before** the first build with the Shop reaches any testers. The privacy policy already covers the Shop and
needs no change.

## Checked

- 0.823: `npm run typecheck`, the related tests, both builds, and `node tools/store-ready/dev-shots.mjs` on both at the three phone sizes.
- 0.826: `node tools/store-ready/shots.mjs --write`, no page errors, the eight looked over by eye; `npm run typecheck`; `npm test --
  store-listing store-kit store-ready store-dev terms-page`.
- 0.827: the fight scenes taken again, no page errors, looked over by eye; the listing's tests.
- Not run: anything on Android; nothing was uploaded.

## A short clip of the game (STORE-CLIP)

`npm run web`, then `node tools/store-ready/clip.mjs [take ...]` films the takes (real fights, 1080x1920, with the sound the game makes) to
`out/store-clip/`, and `node tools/store-ready/clip-cut.mjs [out.mp4]` cuts them into one upright clip of 19.8 s: Vaelkhar's call and its blow on
the board, a fight, a samurai's ultimate, Askel's fire, and the title from the end of the intro film. The cuts are the list `CUTS` at the top. One
process a take, four at a time, takes about seven minutes. `LOOK=1` takes only each take's first frame, to see that no card stands over it.

The recorder lets the page's `disconnect(node)` through and holds back only the bare `disconnect()`: with both held back, the game's two
limiters ran at once and doubled every sound a millisecond apart. `tools/eidolon-restage/film.mjs` still holds back both.
