# The Google Play listing (PLAY-LISTING)

The owner's ask: fix the store description (no Nemesis War, seven Eidolons and not six), retake the screenshots from the current game, take
the Developer page out of the Play version only, and leave the Shop off until it is set up during the closed test. The whole checklist is
[store-readiness.md](store-readiness.md).

## The words

`docs/store/listing/`: `title.txt`, `short.txt` and `full.txt`, each copied whole into its box in Play Console, Main store listing.

- The Nemesis War is switched off, so its line is gone. There are seven Eidolons, told as the shadow plays a player sees.
- The number of heroes in a party is not given, as it is about to change.
- The Shop is off, so nothing is said of purchases. `with-shop.txt` is the last line to use from the day it opens.
- `test/store-listing.test.ts` fails if a line grows too long for its box or stops being true (the count of Eidolons or lands, the Nemesis War).

## The Developer page

`devPageOn(store)` in `src/settings.ts`: on the web and in the GitHub release's app, never in a store's build. `node
tools/store-ready/dev-shots.mjs` opens Settings in both builds and fails if the web's lacks the row or Play's has it. The 0.822.0 and
0.823.0 bundles still have the page: only a bundle built after this one is without it, so it is that one that should go to production.

## The pictures

`npm run web && node tools/store-ready/shots.mjs --write` takes them all. The eight, in order (a store page shows the first two or three
before a swipe):

1. `combat`: a real fight mid-wave, the king's Chain Lightning going through it
2. `eidolon`: Askel's film, the Cinderhound over the host, black on stained glass
3. `rookery`: the ravens leaving with the king's letter
4. `heroes`: the Heroes tab
5. `ultimate`: Kenji's Issen, its cut-in over the fight
6. `camp`: the Battle Overlook, the party round its fire
7. `warroom`: the campaign map on the war table
8. `keep`: the Castle map

`feature-graphic.png` is a moment of the intro film (`FEATURE` in the tool: which, and how far down its picture), with the name beside it.
Spares taken with `--all`: the Long Road's page, a hero's page and five other fights. To choose another frame, look at
`out/store-shots/contact.jpg` and change `PICKS`.

**These are of 0.823. Take them again** once the closer battle camera, the stained-glass Heroes screen and the party of four are on main.
Two things may need a hand then: the parties in the tool are of five (`COMBAT`, `fightOf`), and the frame of the fight that reads best
under the new camera is to be chosen again by eye.

## Play Console while the Shop is off

The bundle built with `REVENUECAT_ANDROID_KEY` empty has no Shop and never starts RevenueCat, so it sends nothing anywhere. The answers
in section 7 of the checklist are for the day the Shop opens. Until then:

| Form | Answer now | Change when the Shop's build goes up |
| --- | --- | --- |
| Data safety: does the app collect or share user data? | No | Yes, section 7's table |
| Content rating: can users buy digital goods, or random items? | No | Yes to both; fill in the questionnaire again |
| Ads | No | No |
| The full description's last line | `full.txt` as it is | `with-shop.txt` |

The forms must be changed **before** the first build with the Shop reaches any testers. The privacy policy already covers the Shop and
needs no change.

## Checked

- `npm run typecheck`; `npm test -- store-listing store-dev store-ready store-kit store-credits app-update release-trim terms-page settings
  dev-page credits-now`; `npm run web` and `node build.mjs --store play --out out/web-play`.
- `node tools/store-ready/dev-shots.mjs`: both builds at 393 x 852, 360 x 780 and 412 x 915.
- `node tools/store-ready/shots.mjs --write`: no page errors; the eight and the feature graphic looked over by eye.
- Not run: anything on Android; nothing was uploaded.
