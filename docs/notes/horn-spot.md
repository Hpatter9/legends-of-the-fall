# HORN-SPOT: the War Horn off the camp's top bar

**Retired by HORN-QUIET** (`docs/notes/horn-quiet.md`): the horn is on no menu now, so its corner, `hornSpot.css` and `tools/horn-spot/` are gone.

The owner, with a screenshot of the camp's Battle tab on the Android app at 0.716: "Move the horn off of the top bar and into the top
left of the screen under the bar. So the top bar stays compact."

## What the horn is

It is the **War Horn's chip at the camp**: `EidolonCall.camp`, a `HornView` with the class `ehCamp`. It shows the horn's painting, lit by
its charge, with its fill under it ("166/1000"). A tap opens the horn's card (`openCamp`): its fill, how it fills, and the Eidolons
bound. It shows only while the horn is held, that is, once an Eidolon is bound (HORN-GIFT, `hornHeld`).

It was put in the camp's top bar beside the stones (`$('hmStones').after(...)`, from the home screen's `onTopBar`). The top bar is
shared by every tab, so the chip was on every tab.

## What changed

- **Where it is.** The chip now lies in `#hmPages`, the pages' own box under the top bar, at its top left (6 px in from the left and
  6 px under the bar), on every tab as before (`src/hornSpot.css`). It is the same element, so its tap (the horn's card), its
  painting lit by its charge and its fill words are kept. It still hides while no Eidolon is bound.
- **A backing.** It has a dark rounded backing with a thin brass rim, so it reads over a bright painting.
- **Each tab gives it its corner.** While it shows, the body carries `hornSpot` (set in `refreshCamp`), and each tab's own top-left
  element steps right of it, so nothing of a page lies under it:
  - Battle: the Battle Overlook heading;
  - Heroes: the Hero Field's heading and count;
  - Castle: the Shop and Codex chips;
  - Recruit: the Summoning Sanctum's banner;
  - Spells: the King's plate.

  Without the horn (no Eidolon bound yet) every page is as it was.
- **The top bar.** It keeps the crowns, the stones pill, the king's portrait, the trophy and the cog, and is on one row at 393, 360
  and 412, with large sums (11M crowns, 10992 stones) too. Before, it wrapped to two rows (135 px) at 360, and at every size with the
  large sums: the cog went to a second line, as in the owner's screenshot.
- **One look changed.** At 360 the King's plate, now 48 px narrower, shows its school by its short name ("Iron Stag · Steel"; at 393 and
  412 "School of Steel" still fits). That is the plate's own fit.

## Shots (`node tools/horn-spot/shots.mjs --tag before|after`)

The shots are in `docs/samples/horn-spot/`, at 393x852, 360x780 and 412x915, with the horn held at 166 of 1000:

- each tab (`battle`, `heroes`, `castle`, `recruit`, `spells`) before (`before-<tab>-<w>`) and after (`after-<tab>-<w>`);
- the same with 11M crowns and 10992 stones (`before-big-…`, `after-big-…`);
- the horn's card opened by a tap on the moved chip (`after-card-<w>`).

The tool reports the bar's rows and height, the horn's place, and anything of the open page under it. After, at every size, tab and
sum, all checks pass:

- the bar is on one row (85 px);
- the horn is at the top left under it;
- nothing of the page is under it;
- the tap opens its card;
- no page errors.

## Checks

- `npm run typecheck`: passes.
- `npm test -- topbar ui-standard eidolon horn`: 142 pass, 0 fail.
- `npm run web`: passes.

## Files

- `src/main.ts`: `onTopBar` puts the chip in `#hmPages`.
- `src/eidolonCall.ts`: `refreshCamp` sets `body.hornSpot`.
- `src/hornSpot.css`, in `build.mjs`'s list.
- `tools/horn-spot/shots.mjs`.
