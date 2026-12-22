# FIX-FIRST-HOUR: a new player's first hour, and playing offline

A bug-fixing pass before the Play release. Two things were checked by playing, not by reading: a brand-new save's first hour, by touch
at 393x852 (then 360x780 and 412x915), and the game with no connection. Bugs only were fixed; what would be a change of design is listed
at the end for the owner.

How it was played: a phone-sized browser kept open and driven a tap or a drag at a time (the page's hooks used only to read the state,
to speed a fight, and to put a save a step before a late unlock), four fresh saves by hand with different choices (the Ash Empress and
The Frontier, done as the tutorial asks; the Sun Viper and The Knightly; the Iron Stag and The Holy with the tutorial skipped at its
first mark, every tab and button tried before the first fight; reloads at the king pick, the band pick and mid-run), and
`tools/new-player/play.mjs` walking a fifth save for 33 minutes through four runs (a win, the camp's tour, the first ravens, two
losses to the Undead Legion). Pictures of each fix, before and after, are in `docs/samples/fix-first-hour/` on the branch.

## The first hour as it now plays

1. **The title.** "Legends of the Last Keep", Begin. A reload here, or at any step below, comes back to the same step with nothing lost.
2. **The intro film** plays once a save (35 s), with Skip. A save that has seen it goes straight on.
3. **Choose your king**: three crowns, tap one, "Rule as …". The button does nothing until one is chosen.
4. **Who answers your call?**: three bands of three heroes, tap one, "Start with this pack".
5. **The guided run** (the Orc Warband, 15 waves). The marks, one at a time, each waiting for the thing done: Hire a hero; Set them on
   the field (the hand shows the drag to a tile **in view, never behind the king**); One more; Front and back; To battle. Nothing else
   answers a tap while a mark is up; "Skip tutorial" (with a confirm) ends them.
6. **The first fight.** The heroes fight on their own. The king's Decree fills, and its card comes once: it now says **"When the crown
   low on the right glows gold, tap it"** (a new king has no spell fan yet).
7. **Wave 2's deploy**: Ten lives; Spend the spoils; Into line; Traits; Again. In the fight: Your heroes' skills (tap one to read it).
8. **Wave 3's deploy**: The road ahead (Home keeps the run). **Then** the first rune's card ("drag it onto a hero"), now that the rune
   can be dragged. Merge a pair comes the first time two of a kind stand ready (a tap merges). A rune dragged onto a hero is worn; Home
   and a reload keep the run, its runes and its merges.
9. **The first win** (wave 15, the Orc Warlord): the film of the fall, the recap (levels, XP), Continue.
10. **The camp's tour.** Raise the Rookery (the camp's call glides the Castle's map to its plot; **the plot is left clear** until it is
    raised, free and at once); Achievements (claim: crowns and ravens); Your first raven (the Rookery tab; the first ravens each bring
    a whole hero, to six). Then the Pause's and the Daily's cards, the Castle's, and The War Room.
11. **The War Room**: the war table, the next army's page ("Overmatched" said plainly for the Undead Legion, with what to do instead),
    the War Council, March.
12. **The first loss**: the recap's "How to come back stronger" now **points only at what is built** (no Heroes, Talents or Rookery
    button before their buildings stand).
13. **Three stars**: the Hall of Heroes (50 crowns, a minute) opens the Heroes tab: the Hero Field, a gold chevron on a hero with a
    talent point, Learn or Auto. The Mage Tower (80 crowns, a minute) opens the Spells tab; its new-spells card now **names only the
    spells this king can learn**; the second spell slot's card comes on the next deploy.
14. **The first spell by hand**: the fight waits, the mark rings the spell button, then the Free spell, then **the foes it strikes**
    (it used to ring the player's own heroes), the card standing clear of them. A tap casts it and the fight goes on.

Not reached by play in the time (their rules are covered by their own tests): the first quest read and claimed, a first Rank up (it
needs a renewed oath), the Long Road's notice at 15 stars.

## The bugs, in plain words

1. **Four pictures asked for at every start that are not in the game.** *Seen:* nothing, but every start made four failed requests
   (`ravens/campfire-far.webp`, `raven-perch`, `raven-fly`, `letter-sealed`), and offline four that could only fail. *Cause:* the Heroes
   page was wired to RAVENS stage 4's paintings by file name before they were painted. *Fix:* the build tells the page which of them it
   found (`__RAVEN_ART__`, none yet), copies and lists them for offline play when they land, and the page asks only for those
   (`ravenArtToLoad`).
2. **The tutorial's first drag ended behind the king.** *Seen:* "Drag your hero up onto a lit blue tile", the hand pointing at a tile
   in the middle of the near row, where the king stands in front of it: the hero placed there was hidden. *Cause:* the tile chosen
   (`coachSpot`) kept clear of standing heroes but not of the king's figure. *Fix:* it keeps clear of the king too (`kingCover`).
   **And the hand ended 20 px short of where a finger must let go.** *Seen* (at 360x780, forty tries): a drag ended exactly where the
   hand showed placed nothing; a tap on the hero and then the tile did. *Cause:* a held hero is drawn, and dropped, 44 px over the
   finger (`HOLD_LIFT`, raised from 24 by THUMB-HUD), and the hand still allowed 24: the drop fell on the row behind, which took the
   hero by luck on most boards and refused it on some. *Fix:* the hand ends `HOLD_LIFT` under its tile (`fingerUnder`).
3. **"A rune: drag it onto a hero", with the rune out of reach.** *Seen:* the card came on wave 2's deploy, and the next five marks dimmed
   the screen over the rune and took every drag until the wave was fought. *Cause:* the card fired the moment a rune first floated,
   whatever the guided run was doing. *Fix:* it waits until the guided run's marks are done (`runeCardWaits`), and comes straight after
   the last of them.
4. **The Decree's card named a spell fan that was not there.** *Seen:* in the first fight, "When the crown in the spell fan glows gold,
   tap it": a new save has no spells until the Mage Tower, so there is no fan, only the crown alone low on the right. *Cause:* one line
   for both cases (the card's `where` was never used). *Fix:* the page tells the card which it is; alone, it says "the crown low on the
   right".
5. **"Achievements" cut in over the Rookery's plot.** *Seen:* "Raise the Rookery: tap here", the map glides to its plot, and before it
   can be tapped a second mark dims the map and sends the player to the trophy; afterwards the plot had to be found again. *Cause:* the
   achievements' mark was due on any tab the moment the call was tapped. *Fix:* it waits while the Castle's map is up with the Rookery
   still to raise; it comes once it stands, or back on the Battle tab.
6. **The first loss pointed at places not built.** *Seen:* "Train your heroes [Heroes]" and "… has 1 talent point unspent [Talents]"
   on a save whose Hall of Heroes was two armies away: the buttons opened "Not yet built", and the Talents one opened the hero's sheet
   underneath it, so closing the card left the player inside a shut tab. *Cause:* the pointers (`sim/comeback.ts`) never asked what
   was open, and `home.goTo` opened the sheet after the shut card. *Fix:* the pointers are told what is shut (the training line stays,
   with no button; rank, talents and ravens wait for their buildings), and no sheet opens under the shut card.
7. **"15 new spells to learn" for a king who can learn two.** *Seen:* the Mage Tower's first card listed Chain Lightning, Frost Nova,
   Hex and twelve more; the Iron Stag's Spells page held Rally and Spear Throw. *Cause:* a tower level opens a tier of every school, and
   the card showed them all. *Fix:* it shows the spells of the save's own kings' schools (`spellsOfMine`), and no card when a tier
   taught none of theirs.
8. **The first spell's ring framed the player's own heroes.** *Seen:* "tap the spell button, then a spell, then a tile": the ring went
   to the Free spell, then to the heroes, but every starting king's Free spell strikes a foe. *Cause:* written when the first spell was
   Heal. *Fix:* the ring frames the side the spell in hand is for (`aimSide`, from the cast's own `aimHits`), and the card keeps clear
   of the fighters it frames (`aimPlace`).
9. **A new version arriving mid-run took the old version's files away.** See "The update path" below.

10. **"Orc Warband: Overmatched, you are likely to lose. First try the Daily."** on a brand-new save (the director's, from the screens
    builder). *Seen:* that line on the Overlook before the first fight, for two of the three starter bands (The Holy read "Stretch").
    *Is the reading right?* No. The estimate (`armyChallenge`) holds the party against a full company of five at the army's level, and
    a new save has its band of three: three fifths of the target, under the 0.7 that is "Overmatched". In play the band of three, hired
    and merged as the run goes, won all fifteen waves of the Orc Warband on Normal (the walk here, with The Holy; FIRST-HOUR-3's walk
    before it), and a lone cleric won wave 1. *Fix:* a new save's first army (the first of the war table, on Normal, no army beaten yet)
    is never Overmatched: a Stretch at worst (`firstArmyAhead`), so the camp has no warning, the army's page no "likely to lose", and
    nothing sends a new player to the Daily before the first fight. Every other fight reads as before.
11. **A page's card over a tip's bubble** (the director's). *Reachable:* yes: a bubble shows on the camp a frame or two after a tab
    opens, and the tab's own card ("The Castle opens", the Pause, the Daily) was raised with no look at it; the bubble was left under
    the card's shade. *Fix:* the card waits for the bubble to go, as it already waited for a hero's reveal (`tipUp`).

On the first loss's buttons (the director's second item): "Heroes", "Rank up", "Talents" and "Send ravens" are now offered only when
their building stands (bug 6). "Party" stays: it opens the War Council, which every save can open from Choose your battle.

`tools/new-player/play.mjs` was mended to know the intro film (FILM=watch sits through it) and to keep a picture of the screen as it
plays (NOW=1).

## Offline

**How the game is kept.** `build.mjs` writes `sw.js` with `FILES`, every file of the version (3,320: 460 MB). A page opened from the
Home Screen (or as an installed app) tells the worker so, and the worker keeps them all; a plain browser tab keeps the shell and then
only what it has used, up to 1,500 files (IPHONE-MEMORY: a tab asked to store the whole game risks having the site's data, the save
with it, cleared). The Android app carries every file itself and has no worker.

**The tool:** `node tools/fix-first-hour/offline.mjs [--static] [--no-offline] [--update | --only-update]`, four checks, each failing
with the files named.

1. *The list* (`list.mjs`, plain Node): every file the build wrote for the page is in `FILES`, every listed file was written, none
   twice. Never kept, by design: `sw.js`, `game.js.map`, `privacy.html`, `terms.html`, and the nine rulers' own cuts of the ending
   (`films/ending/`, 30 MB, the web build alone: the listed `films/the-ending.mp4` plays in a cut's place when it cannot be fetched).
   **The build now runs this check itself and fails** on a file left out, and the test `fix-first-hour` runs it whenever `out/web` is
   there.
2. *The tour, online:* a new save (the title, the film, the king, the band, the guided first fight by touch), then a long-played save
   through every tab, the War Room and each army's page, the quest board and ledger, the Hall, the Reliquary, the gallery, the Codex,
   Settings, every button on each (one level down), a draw of ten ravens, and 27 fights (every army at waves 1, 8 and 15, with
   ultimates, the horn and spells). Every request is recorded: one for a file not in `FILES`, one answered 404 or one to another site
   fails.
3. *The tour, offline:* the same with the server stopped, then every file of the list asked of the worker one by one.
4. *A new version mid-run* (below).

**Results** (the final build):

- *The list:* 3,320 files listed, 3,332 written; the twelve not listed are the five kinds named above. Nothing missing, nothing twice.
- *Online:* 1,250 different files asked for across the tour, **all 1,250 in `FILES`**; no request answered 404 (before fix 1: the four
  raven pictures at every start), none to another site, no page error.
- *Offline:* the worker held 3,320 of 3,320 files; the tour again with the server stopped asked for the same 1,250 and **none failed**;
  every one of the 3,320 listed files was then asked of the worker and given (every film, every track and sound, every painting); no
  picture on the page failed to load, no page error. The intro film played from the cache, a whole guided first fight was played, a draw
  of ten ravens flown and 27 fights fought, with no connection.
- The log is `docs/samples/fix-first-hour/offline-final-build.log`.

## The update path

A new version is found when a page starts online: the browser sees the new `sw.js`, the new worker fetches its files (the whole game
for an installed app; a failed fetch fails the install and the old version stays, whole), takes over at once and used to delete the old
version's cache at once.

- **The bug.** The page on show at that moment is the old version's, often mid-run, and it has not loaded everything it will need (the
  next land, a foe's sheet, a film). Its pictures named by their contents (`art/…-HASH.webp`, 1,033 of them) are not in the new
  version under the same name when they have changed, the server no longer has them, and their only copy was in the cache just
  deleted: for the rest of that session they were gone. The run itself was never at risk: it is in the save, written at each wave.
- **The fix** (`sw.js`, written by `build.mjs`). The caches of versions before are kept while a page from before may still be on
  show: they are cleared once a page has been opened under the new worker and is the only one open (a few seconds after it opens),
  at once when no page is open, and never while there is no connection (a browser tab that is not installed has only the new shell,
  and what it kept of the version before is all it can play from until it is online again). A request the server answers "not there"
  is answered from a kept cache when it has the file.
- **The check** (`--update`): a run is begun and a wave fought on the built game; the server is switched to "the next version" (another
  cache name, every hashed picture renamed, the old names gone); the page asks after it and its worker takes over; the old page then
  plays three more armies and asks for 115 of its old pictures; the run is looked for in the save; the server is stopped; the next
  start must be the new version, offer the run to continue, get its renamed pictures and fight, and the old cache must be gone.

**Results.** On main's worker (`update-before-old-worker.log`): the old cache was gone the moment the new worker took over, and all
115 of the old pictures asked for failed (404). On the final build: the old cache was kept beside the new one; the old page played on
and got all 115; the run was in the save (wave 2, the Orc Warband, five heroes); the next start, with the server stopped, was the new
version, offered "Continue · wave 2/15", got its renamed pictures and fought two more fights; and the old cache was gone a few seconds
after it opened.

What is still true and by design, for the owner to know:

- A **browser tab that is not installed** plays offline only what it has already shown. After an update it starts again from the shell
  (the fix above leaves it the old version's copies until it is next online, no longer).
- An **installed app fetches the whole game again for every version** (460 MB, 3,320 requests at once; one failure fails the install
  and the next start begins again). It cannot break the game, only delay the update on a poor connection. Fetching only the files that
  changed would need the list to carry each file's hash: a feature, listed below.
- A page on show through an update keeps running the old code with the new worker: files that keep their name across versions
  (`heroes/…`, `ui/…`, the music) come from the new version. They are whole pictures and tracks, so the worst case is a new picture in
  an old frame until the next start; the "A new version is ready" card offers the reload at the camp, never in a fight.

## Suggestions not acted on

For the owner or the director to decide; none is a bug in this area's sense.

1. **The draw's result page puts "Send 1 raven" where the Battle tab is.** Leaving by habit (a tap where the tab bar was) sends another
   raven: it cost three ravens in play before it was noticed. Its "Continue" is above it.
2. **Wave 3's deploy can frame the party badly.** On a section turned the other way the party stood in the screen's top corner, the king
   half under the top bar, the free tiles in the middle (camera: another builder's area; picture `suggest-wave-3-deploy-camera.jpg`).
3. **The king's figure hides the middle of the near rows** on a deploy screen for any hero set there (the tutorial now avoids it; the
   board does not).
4. **Nothing but the mark answers during the guided marks**: the sound and Settings buttons included, so a new player cannot mute the
   game in its first minute without skipping the tutorial.
5. **"The Castle opens" comes after the Rookery is already raised** from the camp's call; its first line could be dropped once a building
   stands.
6. **"Send 1 raven" with none held does nothing and says nothing**; a line saying where ravens come from (achievements, chests, stars)
   would help.
7. **A hero's sheet opened from its gold chevron** arrives scrolled to the talents, its Back button off the top.
8. **After the first win the glowing camp is the Undead Legion, Overmatched.** The game says so twice, but the walk lost there at wave 8
   both times; the Orc Warband on Hard, or its stars, could be the glowing "next" until the party is up to it.
9. **The service worker could carry each file's hash**, so an update fetches only what changed and a browser tab keeps its offline copy
   across versions.
10. **The camp's later marks wait while any run is waiting** ("Your heroes", "Your king's spells"): a player who always leaves a run
    under way never sees them.

Noted for other areas (not fixed here): the words "Three bands" / "Choose a pack" / "Start with this pack" for one thing, and "A wolf
answers his call" on Itzel's skill (fix-words); the Hero Field's card still says "the shadowed crowd behind them" for the heroes now by
far campfires (fix-words); "The Keep" and "Castle rank 0 of 47" wrap in the Castle's head at 393 px, and the rank stays 0 with three
buildings standing (fix-ui); on the victory recap the "New clue" toast covers the Waves and Spent boxes for a moment (fix-ui); at
360x780 the king pick's third crown has its two spell chips cut off by the button under it (`guided-start-at-360x780.jpg`, fix-ui).

## What ran

`npm run typecheck`; `npm run web` (the build's own list check passing; builds of each stage beside it while the walk played); `npm test
-- fix-first-hour first-steps first-hour decree comeback quiet-notices spell-aim tutorial hero-field ravens king-first-8 combat-king
offline update merge thumb store-ready` (243 tests, all passing); `node tools/fix-first-hour/offline.mjs --update` on the final build
(all four checks) and `--only-update` on main's build (failing, as above); the guided start by touch at 393x852, 360x780 and 412x915 on
the fixed build (every mark's card clear of its ring and its target, every drag landing first time); the hand-played saves and the walk
above. The full test suite was not run.

## Two things the owner asked for after 0.795.0

- **The draw's page.** The button that leaves it stands lowest, where the camp's tabs were, and "Send 1 raven" above it. Tapping it through
  showed why ravens went by themselves: a hero's arrival closed as the finger went *down*, and that tap's click then fell on whatever lay
  under the scene, "Send 1 raven" among it. The arrival closes on its own click now. Checked at 393x852: a tap on the arrival right over
  the raven button leaves three ravens as three and shows the results; a tap where the tabs were leaves the page and sends nothing.
- **Sound and Settings under a guided mark.** Both answer (`ALWAYS_OPEN` in `firstStepsRules.ts`) and stand out of the dim; the mark
  stays, and is there again when Settings is closed; every other button under it is still shut. Checked at 393x852 and 412x915.

Samples: `docs/samples/first-win/`.
