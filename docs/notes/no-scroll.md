# No scroll (the pilot: the Spells tab and Your company)

The owner: "I don't like the menus still. They are too long. There shouldn't be any scrolling, like on the main menus." The rule being
piloted: **no page scrolls, even at 360x780.** Long lists become pages (arrows, dots and a swipe), detail moves into tap-for-more cards,
and frames get a little tighter. Two pages are under it so far; the check (below) will grow to cover the rest.

Measured by the director at 393x852 on a mid-game save (8 heroes, 11 spells): the Spells tab was 5.3 screens long, Your company 3.3.
Now both are one screen at 360x780, 393x852 and 412x915.

## The paging (shared)

- `src/pagerRules.ts` (pure, tested in `test/no-scroll.test.ts`): `gridFit` (how many whole tiles fit the room left, across and down,
  at least one), `rowsFit`, `pageCount`, `pageOf` (the page a thing is on), `clampPage` (a list that shrinks keeps its page only while it
  exists), `pageItems`, `swipeTurn` (40 px across, and more across than down) and `turnPage`.
- `src/pager.ts`: the page turner under a list: ‹ and › each side, a dot a page (a tap goes there), a swipe across the list itself (the
  tap that ends a swipe opens nothing). Hidden while there is one page. Styled in section 27 of `ornateMenus.css`; every target is 44 px.
- The list takes whatever height its page leaves (`flex: 1`, `overflow: hidden`), and a `ResizeObserver` fits whole tiles into it, so a
  page always fits, whatever the phone.

## The Spells tab (`spellbook.ts`, `library.ts`, `paintedSpells.css`)

- The painting is a short strip behind "The royal library · Spellbook" and "11 / 35 spells known".
- The Battle loadout's four slots as before, tighter; tapping an equipped slot still frees it, and the line under the slots now carries
  the last thing done ("Meteor unequipped.").
- One line of two: "School of Steel · Stand Fast ›" and "✦ 1 school mark available ›", each opening a standard card with what the old
  folds said.
- The three tabs (Known, Your school, Locked).
- The spells as icon tiles (icon, name, rank diamonds, an "Equipped" band; a locked one dimmed with the painted lock), 12 a page at
  360x780 (`SPELL_TILE`), more pages with the turner.
- A tile opens the spell's card (`ornateMenu`, id `spellCard`): the icon, its line and rank, its mana and cooldown, "School & rank
  details" (schools, the rank's bonus, the rank-3 rider), Rank up (with why not, when not), Equip · Open slot / Equip / Unequip as the
  primary button (Equip fills the first open slot, `equipSpell` as before), the warning only when it applies, and for a locked spell how
  to learn it with its progress. The card redraws in place after an action.
- The unused overlay `openSpellbook` (no caller) is gone with its styles.

## Your company (`menuHeroes.ts` `drawRoster`, `keepKingdom.css`)

- A compact head: "Your company" and "8 of 70 heroes"; the XP tomes (when held) as one line; the Hall of Heroes as one line (its class
  `hallDoor` kept, so the Hall's tutorial still lights it); the search with Sort and Filter beside it; the active filters' line and Clear
  when a filter is on.
- The cards four across (portrait, class badge, name, stars, power, level; the upgrade chevron and "Talents"/"Rank up", the army-weakness
  flag and the last-viewed seal as before), as many rows as fit (`ROSTER_CARD`: two at 360x780, three at 393 and 412), paged. The roster
  opens on the page of the hero last viewed.
- A search, a sort or a filter reads across every page and starts again at page one.
- The foot: "62 heroes still to find ›" and Visit tavern. While a search or filter is on, the line counts the ones that match.
- "Still to find" is its own standard sheet (`rosterSecrets`): the secret heroes ("???" and their hint), then those gathering shards
  (their bar), rows a page at a time (`ROSTER_ROW`), with the "Gathering shards" line at its head (how many are begun, how many more are
  still to find). A row opens the hero's page as before. The "earned in play" count moved to the sheet's line.

Every action reachable before is reachable now. No tutorial points into the Spells tab; the one pointing into Your company (`hall`,
`.hallDoor`) still finds its mark.

## The check and the shots

- `node tools/no-scroll/check.mjs [spells roster]` opens each page on the mid-game save at the three sizes and fails if anything in view
  scrolls (the page, or an element with overflow auto or scroll and more inside than it shows; one wholly under another layer is not in
  view). New pages join it in `PAGES` in `tools/no-scroll/lib.mjs`.
- `node tools/no-scroll/shots.mjs <before|after> [scene ...]` writes `docs/samples/no-scroll/<label>-<scene>-<w>.png`; page 2 of Your
  company is shot on a save of 25 heroes (the mid-game save's 8 fit one page). `python3 tools/no-scroll/sheet.py` makes
  `docs/samples/no-scroll/contact.png`.
- The older shot tools `tools/spells-screen/checks.mjs` and `tools/spell-slots/shots.mjs` click the old long cards (`.sbCard`) and no
  longer match this layout.

## Open for the owner

- The cards at 360x780 are small (two rows of four); a page of eight. If the owner prefers bigger cards, three across is one number
  (`ROSTER_CARD.cols`).
- The test save gathers no shards, so the shots show "0 begun"; the gathering rows draw as the old ones did.
