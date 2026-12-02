# TAVERN-FIT: the tavern on one screen

The owner: "The tavern: make the image take up less space so there's room for the options without scrolling."

The Heroes tab's tavern (`src/paintedTavern.ts`, `paintedTavern.css`) was about 1.5 screens tall at 393x852 with a mid-game save. Now
the title row, the painting, the two tabs and the whole of either tab's content fit with no scrolling at 360x780, 393x852 and 412x915,
above the bottom tab bar.

- **The painting is a band.** `.ptTavern` is a flex column. The title row, the tabs and the tabs' content take what they need, and the
  band (`.ptBand`) takes what is left: about 170px at 360x780, 240px at 393x852 and 305px at 412x915. It never goes under 140px, so on a
  screen shorter than any of these the page scrolls as before.
- **The crop.** The 4:5 room (`.ptScene`) keeps its size and every place on it (the guests, the tables, Gwen, the bar's front, the ALIVE
  light layer, the dice and the steam). It is as wide as the screen and cut to a window about the middle of the room, which runs from
  the company's heads at the hearth down to their tables. The window is placed by CSS container units (`container-type: size` on the
  band). When the band is under half the room's height (a 360px phone), the room narrows to show that half whole, centred, and the
  room carries on past its sides, dimmed and blurred (`.ptBand::before`). The caption, "Your strongest five · tap a hero", sits at the
  foot of the band.
- **The guests stay tappable.** Each guest's hit area (`.ptGuestHit`) now covers the head and torso, so it stays in the band when a
  front guest's legs are cut away.
- **The two tabs share one cell** (`.ptPanels`), so the band does not jump when the tab changes. The tab out of sight is
  `visibility: hidden`, `inert` and `aria-hidden` (`.ptPanelOff`) rather than `hidden`. FIRST-HOUR's scroll to a tapped tab's panel is
  gone because nothing is below the fold now.
- **Tighter rows.** The title row, the tabs and the ledger have less padding. The hint line ("Ranked by Power · select a hero to manage
  them") has become part of the count ("12 recruited · by Power"). The Hall of Heroes' door is 44px. Each of the five rows is 48px
  (it was 53). Every action is kept: All heroes, the Hall, each hero, each Upgrade, and all six services.
- **Tavern services** stand two abreast and grow to fill the shared cell, with larger medallions. There are never more than six, and
  three rows always fit, so they need no pages. If more services are ever added, page them rather than let the grid scroll.
- **The coach marks.** The Hall of Heroes tutorial still points at `.hallDoor`, which is on the Heroes tab, the one the tavern opens on.
  `tutorialView.ts` now also skips lighting a thing whose `visibility` is hidden, such as the door while Tavern services is showing.

No art was added and no simulation rule changed. The tavern itself is a page, not a menu, so it builds no new card. Its buttons are
the painted plates it already used.

## Checking it

`node tools/tavern-fit/check.mjs` (after `npm run web`) loads a mid-game save (twelve heroes, upgrades ready, a trader visiting) at the
three sizes. On both tabs it fails if any visible element in the tavern scrolls (the page included), or if any of its buttons is off the
screen or under the tab bar. `--shots DIR` also takes a picture of each tab at each size. `python3 tools/tavern-fit/sheet.py` makes
the contact sheet. On main the check fails 10 of its 18 checks. On this branch it passes all 18.

Samples: `docs/samples/tavern-fit/before/`, `after/` and `contact-sheet.png` (heroes on the top row, services below, each size before
and after).
