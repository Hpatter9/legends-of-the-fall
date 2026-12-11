# LOOSE-ENDS: the fixes from NEW-PLAYER-REVIEW 2

The director's list, built from the review of everything outside the fight (`docs/notes/new-player-review-2.md` on `claude/new-player-2`).
Another builder has the relics (the king's relic page, the Altar's doors, the relic cards' mentions of the Dealer and the Hourglass), and
CASTLE-GATES (`claude/castle-gates`) has which buildings exist, their unlocks, the Castle's star gate, the bottom tabs, the Recruit's
"View heroes" page and the Relic Altar's doors; none of that is touched here. No version bump.

## 1. Dead words and leftovers

- **Gear:**
  - Start over now reads "heroes, crowns, castle, armies and relics", and the save code's help line likewise.
  - Awakening I reads "A new form, painted afresh", not "with legendary gear".
  - The full artwork's alt text reads "awakened character artwork".
- **Credits:** the Nemesis temperaments are gone from the line of art made for the game.
- **Gwen Tallow:** her title is "Keeper of the keep's hall", not "Keeper of the tavern", on the quest board and in her Eidolon chain.
- **About:** the line now says most of the art is painted for the game, that the battlefields and some small pieces come from free
  pixel-art packs, and that the music is written for the game.
- **Hall of Heroes:** "the Hall counts in every fight but a duel" (the rule, `withoutHall`); it no longer names the Calamity.
- **Rift ores on the Tiers page:** they stay, now labelled "Rift ores, for awakening". They are not a Calamity-only reward: every army pays
  its own kinds on its boss waves and first clears, and awakening spends them, so hiding them would hide a real reward.
  - The Calamity-only words were already conditional: the awakening panel's "drops from some armies' boss waves" line reads
    `modesHidden()`.
- **Rift Caches:** they show only when the save holds one (`cachesOf`), and their only source left is a first Mythic clear. So nothing
  shows a cache that cannot be had.
- **Boon Hoarder** ("Collect five Boons in one run"):
  - Neither shown nor checked while no run can find a Boon. Boons came from the events between waves (`RUN_EVENTS`, off) and from the
    hidden Last Stand and Calamity.
  - `BOON_ACHIEVEMENTS` and `boonsFound` in `sim/achievements.ts` follow the hidden modes' achievements: one already earned stays.
- **The overlook's watchtower and citadel:** checked, and nothing changed.
  - On main both modes are hidden from players (`hiddenModes.ts`, `hidden = true`).
  - Their plates are not built and their slots are `display: none`, so there is nothing to tap.
  - The watchtower's lights, embers and crows (`standTowerLife.ts`) are not drawn while its slot is shut.
  - The canvas's label leaves both out (`modeShown('tower')`).
  - The painting stays as it is.

## 2. Bugs

- **"The The Labyrinth":** `theArmy` (`sim/trialRules.ts`) puts "The" before an army's name once. It is used by the Weekly Trial's card
  and by four run-over lines in `main.ts` that had the same fault.
- **The Castle map's taps:** a building, the Hall or the keep under the finger now wins over a hero strolling past
  (`tapWinner`, `keepMapRules.ts`). A hero still wins over an empty or open plot. Duchess is still first.
- **The War Room's keep:** broken, and fixed.
  - The keep's picture stands on its plinth's top, well above the plinth's foot (`KEEP_AT`). A tap was measured from the foot with a reach
    of 100 world px, so a tap on the keep's towers (up to about 250 px above the foot) did nothing.
  - The keep now answers anywhere in a box over its whole picture (`KEEP_TAP`, `onKeep` in `warTableRules.ts`). The test checks that no
    camp stands in that box and that every camp still answers for itself.
- **The Odds:** "Each hero" now reads "55 of the 70 heroes; the other 15 join on a milestone" (`fromStonesWords`). The roster is the same
  `ALL_HEROES` the Hero Field and the Sanctum count.
- **The Reliquary's card cut at the foot:** a building's painting is now sized by the phone's height as well as its width (`max-height:
  26dvh`, 20dvh on a phone under 820 px tall, `castleRemake.css`), so the longest card shows its last line above Close and Upgrade.
- **The Spells tree cut at the right:**
  - The tree's bands still pan, but the tree now has an arrow at each edge with more of it past (`panHints`, `src/treePanRules.ts`) over
    a fade.
  - The right arrow nudges gently, and stays still with motion reduced. A tap pans one band.

## 3. Clarity

- **The buildings named on the Castle map:** each plate carries its name and level ("Library 1/5", or "Library ⚒ 4:12" while it is
  built) at every zoom, as the Hall of Heroes' does (`plateText`). The name used to show only zoomed in.
- **Upgrade, not Build:** a standing building's card says "Upgrade · 120 · 5:00" ("Upgrading · …" while the works go on); one still to raise
  says "Build" (`buildVerb`).
- **The Hall of Legends: not renamed.** The director's later word: CASTLE-GATES (`claude/castle-gates`, another builder) decides the
  heroes' building, so the rename waits for it. The name proposed, for that builder: the Mentors' Lodge ("Lodge" keeps "hall" out of it,
  and says what it is: where retired heroes stand and teach).
- **"Trait perks" everywhere:**
  - The War Council's row is "✦ Trait perks", and its card is titled "Trait perks".
  - The line reads "Samurai · 7 part-way", not "7 building".
  - The key under the bar reads "Lines join heroes who share a trait perk".
  - A trait badge's fallback title also says "Trait perks".
  - The hero relations the owner removed (NO-BONDS) keep their own code and names; they are off.
- **The Codex:** each tab opens on its own entries. The two reward ladders moved under their own tab's entries: the Bestiary's under the
  Bestiary, the Heroes' under the Heroes (`ladderOf`). The other tabs show none. "Claim rewards" stays at the top while anything waits.
- **The Daily opens as the Trial does:**
  - Its start card is the standard ornate sheet (`#dailyCard`): the boss of the day as its title, the run's facts beside the boss's face,
    the chest, today's state, then Close and Fight!.
  - The run starts only on Fight!. Practice and the auto replays are as before.
  - The chest's words no longer promise gear: "crowns, summoning stones, and now and then relic shards".
- **The hero's Overview:**
  - It shows the fight's numbers up front: the power, health, attack and armour, then the range, attack speed, walk and jump.
  - The tabletop sheet (the six ability scores, AC, to hit, skill DC, proficiency, initiative and saves) folds under "Details: ability
    scores, AC and saves".
- **The War Room's first view:** a visit of its own now opens framed on the armies beaten and the next one, the keep between them
  (`frameCam`).
  - The frame sits in the band between the page's title and its Back, and is never closer than the old home zoom.
  - With nothing beaten it is the old view. A visit asked for one army still opens on that army.

## 4. One home for Hester: the Castle's Shop

- Her coin and the traders' marks left the Heroes tab. They are the Castle tab's now (`castleShopMark`), and its label says who is at her
  stall.
- The Recruit's Shop button opens the same page as the Castle's Shop, on the same first tab. It is no longer a shortcut to the Chests tab.

## 5. The Developer page: players see it, and it is left on

- Real players see it: `DEV_PAGE = true` in `src/settings.ts`, so every build (web, GitHub app, Play) lists Settings › Developer, with
  +1000 crowns, shards and stones and Unlock all Eidolons.
- That is the owner's own call, not a leftover. In DEV-PAGE (`docs/notes/dev-page.md`) the owner asked for it back "in every build for
  now" and said they would turn it off themselves before the Play Store.
- So I did not turn it off: it waits for the owner's word. Off for all but automation is one line: `export const DEV_PAGE = toolsOn()`
  (`src/toolHooks.ts`), or `false`.
- CLAUDE.md's STORE-DEV line ("since RELEASE-TRIM no build … has a Developer page") is out of date since DEV-PAGE. It is left for the
  director.

## 6. The ornate look

- **The Daily's card:** the standard sheet (above). `dailyView.ts` left the test's list of the cards from before the standard.
- **The Trophy wall:**
  - It is a standard card (`#trophyWall`): "The Keep · Trophy wall", its plaques in the card's well, and Close.
  - A plaque's account is a standard card of its own (`#trophyDetail`).
  - The old overlay's holder stays, empty and hidden, for the two pages that host it.
- **The Pact Gallery:** a standard card (`#pactGallery`): "The Summoning Sanctum · Pact Gallery", "N of 6 Eidolons bound", the alcoves,
  the chosen one's details, and Close. Its intro now says what the chosen Eidolon does.
- **The Settings pages:** a sub-page's "‹ Back" now stands in the header, where the top list's stands, not as a row under the title. Every
  Settings screen has its one way back in the same place.
- **The Ledger:** already the standard card (its Done and Eidolons choices and Back). Nothing to change.

## Art

`docs/notes/loose-ends-art-prompts.md` (rows in `docs/art-needed.md`):

- **The Gloaming Dealer** (priority 1): his stall picture is a flat code-drawn stand-in beside Hester's painting.
- **Eight themed achievement medals** (priority 2): every row wears the same grey medal today.

The talent icons need nothing. They were painted in 0.740.0, and the review mistook unlearned talents, drawn greyed, for stand-ins.

## Tests

`test/loose-ends.test.ts` covers:

- `theArmy`;
- `tapWinner` and the hit boxes it reads;
- `plateText` and `buildVerb`;
- `panHints`;
- `fromStonesWords`;
- the keep's tap box against every camp, and `frameCam`'s frame;
- `ladderOf`;
- Boon Hoarder hidden, then shown with the events or the modes back;
- the dead words gone.

Updated to match the asked changes:

- `heroes-tab-mark` (the shop's mark is the Castle tab's, `castleShopMark`);
- `party-line` ("part-way");
- `castle-shop` (Recruit's Shop is a plain link);
- `ui-standard` (`dailyView.ts` off the list of the cards from before the standard);
- `hide-modes` (the achievements shown are one fewer: Boon Hoarder).

What ran: `npm run typecheck`, `npm run web`, the related tests, then the full `npm test`: 3905 tests, all passing after the
`hide-modes` count was brought in line.

## Shots

`node tools/loose-ends/shots.mjs [393 360 412] [--only=a,b]` reaches each changed screen by taps from the camp, on the review's save
(`tools/loose-ends/save.mjs`). It writes `docs/samples/loose-ends/<screen>-<width>.webp` and fails on a page error.
