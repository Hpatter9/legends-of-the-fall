# ROAD-BACK: "‹ Back" from the Long Road returns to the Overlook

The owner, on 0.763/0.764: "Clicked the Long Road, then clicked Back. It put me back into the last battle I did, at the very end, and I
wasn't able to back out. So I had to quit the game."

## The cause

The Overlook's signpost (and a road quest's "Take me there") opens the road page through the home screen's `go`. `go` hides the home
screen and hands over to the screen it opens, as it does for every screen opened from the home screen (the party, the Daily's card, the
Trial's). Underneath the home screen the game's own page is still the last fight's board: a run won or lost and left at its end, or a
fight left part-way. Its controls are gone, so it has no way out.

Every other screen opened that way opens the home screen again when it closes: the Daily's card and the Trial's
(`onClose: () => this.home.open()`), and the War Council. The road page's close did nothing (`openRoad` in `main.ts`:
`onClose: () => undefined`). So "‹ Back" closed the page onto the ended fight, and the hidden home screen never came back. It was not a
run slot marked live, and not the page stack holding the old fight: the page's own close went nowhere.

## The fix

`roadBack(picked, homeShown)` in `src/roadRules.ts` (pure) is where the road page's Back goes:

- `'home'`: the home screen is hidden (the page was opened from it). It is opened again, on its Battle page, the Overlook.
- `'stay'`: the home screen still shows (the road's opening notice opens the page over the camp). Nothing to do.
- `'none'`: a way on was picked (carry on, a waystone, the beginning). That is not a Back: the run or the War Council takes over.

`openRoad` (`main.ts`) passes it as the page's close. The page calls its close only when no way on was picked (`roadView.ts`, as
before). The sim and the run slots are untouched.

## The checks

- `test/road-back.test.ts`:
  - the rule's four cases;
  - the page wires its road page by the rule (its close opens the home screen when it is hidden), and the close that did nothing is
    gone;
  - the road page calls its close only when nothing was picked.
- `node tools/road-back/walk.mjs [--sizes 393,360,412] [--routes ...]`: every way onto the road page, then its "‹ Back", each on a
  fresh page. The routes:
  - `fresh`: a fresh load, then the signpost;
  - `won`: an army's fight played to its end (every foe down), home, then the signpost;
  - `left`: a fight left part-way, home, then the signpost;
  - `road`: a road run's fight, home, then the signpost, with the run saved on the road;
  - `quest`: a road quest's "Take me there";
  - `notice`: the road's opening notice's "See the road";
  - `map`: the signpost, then a tap on the road's map.

  After Back the home screen must be up on the Overlook with the signpost there, the road page gone, and nothing of the last fight in
  front. A card the camp raises as it opens (a tutorial, a relic's reveal) may sit over it if it has its own button. The tool fails on a
  route that does not land there, or a page error.

  On main (0.764.0) it fails on every route that reaches the road page: the home screen stays hidden behind the closed page, and the
  last fight's board shows (phase "won" after `won` and `road`, "fight" after `left`, the deploy after `fresh` and `map`). On this
  branch all seven routes land on the Overlook at 393 x 852, 360 x 780 and 412 x 915.

Shots: `docs/samples/road-back/<route>-<w>.webp`, the screen after Back at each size, and `before-<route>-393.webp`, the same on main: the
ended fight, "Victory", with nothing to press.

## Checks run

- `npx tsc --noEmit`: clean.
- `npm run web`: builds.
- `npm test` (the full suite): 3,733 of 3,733 pass.
- `node tools/road-back/walk.mjs`: every route's Back landed on the Overlook, at the three sizes. On main's build (`git stash`, built
  again): fails, as above.
