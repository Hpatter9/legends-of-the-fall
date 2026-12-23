## FIX-RUNS: bugs found by playing whole runs

Branch `claude/fix-runs`. The brief: build the game and play real runs under automation (every army at several tiers, the daily, the
Long Road, a loss with no lives left, quitting and resuming, reloading mid-fight and mid-deploy), and fix what a player would call
broken. Bugs only: no new features, no balance or design changes (those are listed at the end as suggestions).

### How the runs were played

`tools/fix-runs/` (run after `npm run web`):

- **`player.mjs`**: a player that reads the screen for what is up (a card, a film, the result, the recap, the War Council, a deploy,
  a fight) and answers it with a real tap where a finger would go, the game's clock stepped by hand in between so a run plays as
  fast as the machine allows. It keeps a diary and flags a page error or a fault the page logged, two cards up at once, a screen that
  stops answering, a fight held with no card to let it go, the run on the device differing from the run on the page after a wave was
  settled, a fighter with no sprite (or a sprite with no fighter), a wave card whose crowns are not what the purse gained, and a
  tap's click that one of the page's guards swallowed.
  Its **restless** mode pokes every control on the way: pause, Settings, speed, mute, the spell fan (a spell picked and cast), the War
  Horn, a skill's sheet, a hero's live stats, the tactic and formation buttons, the trait chips, the Satchel, the relic seal, Back
  (Escape), the tab hidden and shown, heroes dragged over each other and to the bench, runes dragged onto heroes, a recycle.
  Its **Back-only** mode answers every card, film and result with the phone's Back and nothing else.
- **`runs.mjs`**: the scenarios, each a save and a script, three pages at a time, written to `OUT/report.json`:
  `army` (every army at every tier, from the war table's camp through the War Council to the run's end and the camp), `daily`,
  `road`, `loss`, `quit`, `reload`, `restless`. `--strong` gives the party level 100, rank 4, its talents and the castle at its top, so
  the later armies are played to their bosses; `--size 360x780` plays at another phone; `--real` leaves the page on its own clock.
- **`lib.mjs`**: the server, the long-played save (every hero, every army and tier open, the road open, the tutorials read) and the
  stepped clock.

Every run starts from the camp and goes through the game's own menus by touch; no run is started through `window.__game`
(the quest battle's board was opened through it, and a deploy with no Auto place falls back on the game's own arranger).

### What was played

| What | How much | Result |
| --- | --- | --- |
| Every army at every tier (levels 34 to 100 by tier) | 45 runs: 12 cleared, 33 lost (from wave 1 to wave 15) | clean |
| The later six armies with the strong party, Normal, Elite and Mythic | 18 runs, the bosses of every army met on Normal and Elite | clean |
| The daily | to its boss (lost at wave 10), a reload mid-deploy, a second go as practice | clean |
| The Long Road | from stage 1 to a loss at stage 50: four waystones, four boons' picks, reloads at the pick, past a waystone and mid-fight | clean |
| A loss with no lives left | two runs (a weak party on Normal, and on Legendary): the loss card, the recap, the camp, a new march | clean |
| Home and Continue | in a deploy. A fight has no Home button: Back opens Settings and Pause its card, both back to the same fight; the one way out is closing the page, after which Continue fights the wave again from its deploy with what the run held as it began | clean |
| Reloads | mid-deploy, mid-fight (twice), on a wave's result card, on a fight won but not yet settled, on the last wave, at the run's end | clean: the run and the purse were the same after every one (the squad never compared; the lives and the horn not compared for a reload in a fight, which begins the wave again) |
| (LIVES-KEPT) Closing the page mid-fight | since changed by the owner's call: the lives a fight has spent stay spent | `lives-kept.md` |
| A quest battle | lost and tried again six times; won, with a reload between its waves; its paper stamped and claimed | clean |
| The same with a restless finger (every control poked) | to the run's end: three armies on the stepped clock, six at 360x780 or 412x915 on the real one, the daily and a road of 21 stages | clean |
| A whole army and a road stretch answered with the phone's Back alone | | **bug 4** (the road), else clean |
| Opening the chests a clear paid | by their button and by Back | **bug 3** |
| Auto-replay | three runs to the count, a loss, Stop, a reload mid-replay | **bug 2** |
| The Daily over a run in progress | | **bug 1** |
| The daily and the last two armies at 412x915, restless, on the real clock | the Ogre Clans and the Golem Forge to their bosses, the daily cleared | clean |
| At 360x780 and 412x915, on the real clock | the road with its waystone restart, restless runs | **bug 5** |

### A run played by hand (rel-800, 360x780, a level 22 party, the Beast Packs, all fifteen waves, won with five lives left)

Played with real taps, looking at each screen as a player would. Bugs found and fixed:

- **"Not a Scratch: Win a wave with no hero lost" was given on a wave whose only hero had fallen twice** and been raised by lives. The "No
  one fell" star and the quests already count a raised hero as fallen (`lifeRises`); the achievement now does too.
- **A merge's plate ("Kenji ★★ +345 HP") stayed up over the boss's scene** when the heroes were merged in the moment before it began. It
  is taken away as the scene starts.

What made me wait, tap twice or wonder. The director asked for the first four to be built or measured:

1. **Runes were lost without a word beforehand.** Four finds were broken for 5 gold because the bag was full, with six runes floating
   unset. *Built:* the bag's count over the row, amber with one place left and red when full, and a line on the card of the wave whose rune
   brought it there: "Rune bag full: set or merge one, or the next find breaks the weakest for 5 gold" (`bagNear`, `bagWords`).
2. **The first hire's words were wrong.** "Tap Hire below to put two on the board" puts them on the bench. *Built:* "Tap Hire below for two, then
   drag each onto a blue tile."
3. **The way on from a first clear.** After "Unlocked: The Wildwood" the war table opened on the Orc Warband's Hard. *Built:* it opens on the army
   just unlocked (`focusAfterClear`). A new save's second fight, after its very first army, keeps the rule it had (`nextFight`).
4. **The wait between waves.** Measured with no tap (`node tools/fix-runs/between.mjs`), seven hand-overs: 10.6 seconds from the last kill to
   the next deploy: 2.0 with the board on show after the last kill, 7.2 of march, 1.4 of the card once the party has arrived. A tap skips it. Not
   changed: a proposal is with the director.
5. "Suggested challenge · Normal · Matched" looks like a button and does nothing when that tier is already the one picked.
6. Fight! is gold with one hero placed and one left on the bench, and nothing mentions the one left behind. It cost me two lives on wave 1.
7. The boss scene cuts in on the deploy a moment after the bench can be used, so it takes the screen from a player hiring or merging.
8. The king stands on the placement rows in most deploys and hides three or four blue tiles; he fades only once a hero is behind him or
   being set there.
9. Achievement toasts cover the relic seal and the top of the board, one after another, at the start of the second deploy.

**Built since, on the director's word** (`src/betweenRules.ts`, `test/between.test.ts`, `node tools/fix-runs/asks.mjs`):
4 (the hold 1.0 s after a won wave, the march 1.6 times as quick, the card 0.7 s after the party arrives; the fight's speed multiplies none of
it); 5 (a line with a tick, not a button, when the suggested tier is picked); 6 ("1 hero waits on the bench" on Fight!, whose first tap draws the
eye to the bench and whose second fights; never with the board full); 7 (the bench and the board take no finger from a boss's deploy until its
scene begins); 8 (the king is seen through over any free tile while a hero is held, chosen or waiting on the bench); 9 (toasts wait for the
deploy's end). Item 3 gives way to FIRST-WIN's rule: a newcomer is pointed where the camp points.

The wait between waves, before and after: 10.6 s to 6.2 s on average with no tap (`between.mjs`: 1.0 held, 4.4 of march, 0.7 of card).
`tools/march-stutter/measure.mjs` at 360x780, the processor held to a quarter, three hand-overs each, the machine otherwise idle:

| | old pace | new pace |
| --- | --- | --- |
| Arrival to four seconds into the deploy: script past a frame's budget, in all | 848 ms | 797 ms |
| The same: frames over 50 ms, the worst | 4, 218 ms | 3, 232 ms |
| The march: mean script a frame, by hand-over | 31, 27, 27 ms | 37, 32, 34 ms |
| The march: script past budget, by hand-over | 1,038, 772, 547 ms | 895, 695, 584 ms |
| The next board ready as the deploy opened | all three | all three |

The same work is done over fewer frames, so a frame of the march carries about a fifth more; the long frames are neither more nor longer. (This
machine draws without a graphics card, so the script's own time is what can be compared, not the frame rate.)

The bench's wait for a boss's scene on the real clock: 0.1 s with the pictures already in, 1.6 s for a boss met for the first time.

### Prepare Battle under Back (the War Room, 360 wide)

*Found by the director's report of `loss-undead-t3` stopping at "no March button on the War Council".* A player could meet it. An army Overmatched for
the party has a red warning on its page, and with Auto open beside Prepare Battle the page was taller than the phone: at 360x780 Prepare Battle lay
half under Back (a tap on its middle did nothing) and the Auto counts wholly; at 393 with Auto on, the counts lost up to 34 px. 73 of 90 pages for a
weak party at 360, 19 at 393. *The fix:* with the warning up, the army's picture and lore step aside (`asTight`). `node tools/fix-runs/war-room.mjs`
opens every army on every tier with Auto off and on, for three parties, and fails on a button not whole.

### The soak on the real clock

`node tools/freeze-fix/soak.mjs --real`, alone on the machine, on 64a2163b: 80 fights, 20 each of auto, by hand, the horn and the king's spells, the
page's own loop watch on, some effect sheets failing or late on purpose and the tab hidden and shown 36 times. No page loaded itself again, no
page error, no fight stopped. One flag: the battle's clock still for 12.0 s in Vaelkhar's call. His call is about 11 s long, and at the 5 to 12
frames a second this machine draws it runs longer; it was still moving when flagged. The same fight, party and call played again twice ran to
their end and the fight went on. The tool no longer flags a call that is itself moving, short of 20 s.

### The bugs

**1. The Daily threw away an army run in progress, without a word.**
*What the player saw:* an army run left at the camp ("Continue · wave 4/15"), the Daily's board tapped, Fight!, and the army run was
gone for good: no Continue after the daily, no warning before it.
*The cause:* the daily and the armies share one save slot (`legends.run`), and the daily's card started its run at once. The army
page asks first in the same case ("Leave ...?", a second tap).
*The fix:* the daily's Fight! (or Practice) asks the same question with the run's own words, "Leave Beast Packs · wave 4/15?", and
starts only on the second tap (`twoTap`, now shared in `src/twoTap.ts`; `showDailyStart` is handed the run in progress). Its Auto
practice row is not offered while a run is going, since it would take the run's place with no question at all.

**2. An auto-replay's summary was never seen when the replay ended by itself.**
*What the player saw:* Auto-fight x3 on a cleared army; after the last run, the ordinary "Army defeated! · Run recap" card, dimmed,
in place of the "Auto-replay done" summary with the replay's crowns, XP and chests. The same after a replay that lost.
*The cause:* `endAuto` opened the summary and then refreshed the page; with no replay running any more the last fight's result card
was un-hidden in that same refresh and registered as a flow screen, and a flow screen that opens closes the flow screens under it
(CLOSE-SCREENS). So the card closed the summary before a frame of it was drawn.
*The fix:* the result card waits while the summary is up (`resultShown` in `src/screenRules.ts`, tested in
`test/close-screens.test.ts`). Where the fight is the player's to carry on (Stop tapped as a fight ended, or the day's auto runs
spent), the card comes up as the summary is closed.

**3. The phone's Back did nothing on an opened chest.**
*What the player saw:* a chest opened at the camp, its rewards on the screen, and Back (the phone's button or gesture, Escape on a
desktop) pressed to leave: nothing, press after press. Only the card's own Collect closed it.
*The cause:* Back closes a layer that names no control of its own by pressing its button whose words read as a way out (Back, Close,
Not now, Skip, Continue, Done, OK). A chest's one button reads "Collect" (or "Collect all"), so Back found nothing to press and fell
through to a tap on the card, which only hurries a chest that is still opening.
*The fix:* the chest's layer names its button (`.chestGo` in `BACK_LAYERS`, `src/backRules.ts`; tested in `test/phone-back.test.ts`).
While the chest is still opening the button is hidden, so the first Back hurries it as before, and the next collects.

**4. The Long Road's pick of Boons could open in the middle of a fight.**
*What the player saw:* the mid-boss won, the next wave's Fight! pressed quickly, and a few seconds into that fight the "Spoils of the
mid-boss" card came up over it, the fight going on unseen underneath.
*The cause:* the pick waits until the wave's result card and any other card are gone (`offerBoonsWhenClear`), looking again every
300 ms, but it never looked at the board. A notice still up as the player began the next fight (the king's level plate over the
mid-boss's result, a tip) kept it waiting, and when the notice went it opened, whatever the board was doing.
*The fix:* it is raised only over a deploy with nothing on it (`boonPickNow` in `src/roadRules.ts`, tested in
`test/road-boons.test.ts`). With a fight begun, or the camp up, the offer stays on the run and the next deploy raises it. And a road
run carried on from the road's page raises a pick that was waiting when it was left, as the armies' Continue does (it used to come
a wave late).

**5. A tap on a button's icon could do nothing (the ghost-click guard swallowed it).**
*What the player saw:* on an army's page at 360 px wide, a tier pill (Normal, Hard, Elite...) tapped in its middle did not choose the
tier; tapped a little higher, on its name, it did. All five pills, every time.
*The cause:* the ghost-click guard (`tapGuard.ts`, MENU-GLITCH) swallows a click that lands on something unrelated to what the finger
went down on, so a tap that opens a panel does not also press what of the panel is under the finger. A phone aims a tap's click
afresh, and a finger down on a button's icon (the pill's star) often has its click aimed at the label beside it (the pill's count):
two siblings inside one button, neither inside the other, which the rule read as unrelated. The tap's own click was swallowed. It
is not about tiers: any button with an icon beside its words has such a seam.
*The fix:* a click that lands in the very control the finger went down in (one button, link or label) is always the tap's own
(`isGhostClick`'s `sameControl`, `src/tapGuardRules.ts`; tested in `test/tap-guard.test.ts`). The players now record every tap a
guard swallows (`swallowed` in the report), to be read.

**6. Small things on the same screens.**
- The auto summary's button said "To the armies" after a loss, and went to the camp: it says "Home" there, and "Continue" when the
  day's auto runs ran out (the last fight's own card comes next).
- The auto summary listed "Gear found 0" on every replay (the lasting gear is gone since KEPT-RELICS 4): the row shows only when
  there is something to count, as the ores' and the rare drops' rows do.
- The Long Road's wave card read "+41 gold · +0 crowns" on every wave: the road pays its crowns at the waystones, so its card
  names the gold and the time only, as a quest battle's does.

**7. The deploy screen: heroes, tiles and the king's seal under its controls.**
*What the player saw:* on a section turned on the long map, heroes set out by Auto stood under the FORMATION button, or the party was
pushed into the top corner with the king under the top bar; the king's relic seal lay wholly under FORMATION, neither seen nor tapped;
and a hero set on the near row's middle tiles was hidden behind the king.
*The cause:* the camera's room is cut by whole bands (the top bar, the bench) and knew nothing of the small controls hanging in the
corner, where a turned section puts the placement rows. FORMATION and the seal were each given the same corner. The king stands off
the near edge, before that row's tiles.
*The fix:*
- `deployClear` (`src/render/deployCam.ts`): the deploy's view is moved, no further than it must, until no placement tile, nor a hero
  standing on one, is under anything of the page; the camera stands back only when no move will do, or a little to keep the king in sight.
  It asks the page for every cover (`CAM_COVERS`, those registered with `registerCamCover`, and the small ones, `DEPLOY_COVERS`), so a
  control added there later is counted. Worked out once a board and layout, not each frame.
- FORMATION stands to the left of the seal (`body.hasSeal`), so the seal stays in one place from the deploy into the fight.
- The king is seen through (`KING_FADE`, about a third) while he stands before a hero, or before the tile a held or chosen hero would
  take (`kingHides`), and comes back after. On a section turned away he stands behind the rows and hides nobody.
- Tests in `test/deployCam.test.ts` (four turns, three phones, a control added later, no two controls over one another), and
  `node tools/fix-runs/deploy.mjs` measures the real page: three phones, a new, a middling and a full save, an army's waves. Before, every
  deploy it measured on the full save had a fault.
The cost: on some turned sections the board is drawn smaller than before (most on the narrowest phone), to keep everything clear.

### The soak tool (`tools/freeze-fix/soak.mjs`) trusted again

It called three ordinary things a stall, none of them the game's fault: the "Paused" card a hidden tab comes back to (PAUSE-TIPS), a story
film playing over the fight it had started underneath (FILM-WIRE-2), and the War Horn's ring of Eidolons, which it opened and never answered.
It now taps Resume, Skip and an Eidolon, as a player would. A fight held with none of these up is still flagged.

Two more were its stepped clock's: with the page's loop stopped by hand, the game's watch on it loaded the page again (stood down there now;
a page that loads itself again is flagged), and an Eidolon's pick waiting on its pictures, 1.5 s at most, was counted in stepped time.

One unattended soak on 0.797.0 with the deploy screen's fix: 200 fights, 50 each on Auto, by hand, with the horn and with spells, at
393x852. No fight stopped, no page error, no reload; every wave's end showed something within 2 s of the game's time. Hidden tabs came
back 124 times, and 54 effect sheets were made to fail and 129 to come late. 29 frames took over 250 ms of work here (the worst 555),
on a software renderer with four pages at once: not a measure of a phone.

`tools/long-road/map.mjs` works again too: its save had not had the road's film (FILM-WIRE-2), which then played before the War Council,
and it looked for a waystone's line from before 0.792.0. `--sizes 393` runs one phone alone.

### Settled by others while this was going on

- The Daily card's theme block running past its frame at 360 px (FIX-UI): measured here, inside the frame at all three sizes.
- The false "Rested" from closing the Rookery (FIX-PAID, `checkRun`): checked here, four closes change no rest, crowns, ravens or lives.
- The four raven pictures that answered 404 (0.797.0, `ravenArtToLoad`): a page load now asks for none.

### Suggestions not acted on (design, not bugs)

- Closing the page mid-fight gives back the lives that fight has spent (FIX-SAVES chose it, so no wave costs its lives twice). A player
  losing a wave can close the game and fight it again with every life, as often as they like. Keeping the lives spent without the gold
  would close that; the owner's call.
- A second try at the Daily on the same day is practice even when the first try was lost at wave 1; the card says "Practice: no
  reward this time". A player who loses early may not expect that their one counted try is spent.
- After an army is cleared the war table opens on whichever fight the party is "most ready for", often another army's page: a
  player who wanted to look at the army just beaten has to go back for it.
- A quest battle's finished run stays in `legends.questRun` after its reward is claimed (it is never read again; a little storage).

## Whole runs and the Eidolons' calls (on 0.810.0)

Two tools were made for it. `node tools/fix-runs/calls.mjs` blows the horn at awkward moments in real fights on the page's own clock, the film really
playing, for each of the seven, and looks the whole page over after each: a tap at every stage, the page hidden and shown at three, the phone's Back,
Settings, Settings from the Paused card, a wave the strike ends, every foe gone before it, the last boss turning, a hero down, the party on its last life, a second call
in the run, the page loaded again mid-film (`--short`, `--speed 2`, `--saver`, `--calm`). `node tools/fix-runs/swings.mjs --fights` poses every hero through a swing by the
game's own drawing, front and back, and times each hit's number in real fights, plain, hastened and slowed.

**Put right**

- **A frozen game.** The page hidden in the middle of a call (the phone locked), then Settings from the Paused card: Settings opened under the film, unseen. Every
  tap and Back went to the film, which stood still for the pause, and only loading the page again got out. The same lay under an ultimate's show, a boss's cut-in and the horn's
  ring. The shows stand aside while Settings is open (`pauseTips.css`).
- **The film ran on under a pause.** Behind the Paused card and under Settings the film played to its end and jumped back on Resume; under Settings its music played on too. It stands
  still now and takes up where it was (`EidolonCall.hold`, asked by `pauseFight`).
- **The hit's number before the weapon.** The contact pose came up 41 ms after the number on a common swing and up to 100 on a quick one. It comes up with it (`toldAt` in
  `motionRules.ts`, `docs/notes/pixel-motion.md`).
- After Vaelkhar's and Aurelan's calls the HUD was left on layers of its own, made ready for a slide that never came (`eidSoon`).
- The horn's ring, left open as another board came, stayed over that board's deploy. Seen only with a tool changing the run under it (`EidolonCall.see`).
- An Eidolon could be called into a duel. Duels are off with the Nemesis War, so no player could meet it (`EidolonCall.see`).

**Looked for and not found**: a film, its music or its layer left behind; the battle's music left low; the strike missed or struck twice; a hero unseen for a frame (the Juggernaut
goes underground, by design), off its feet, another size or without its weapon; a stop in the soak (80 fights of whole runs by the horn and on Auto, 40 of bosses'
waves; `afterResult` flags with `--boss` were its own tap on Fight! lost under a boss's entrance). The three recordings that load now (`wallBreak`, `gateHit`, `fuse`) are heard in the films.

### After it (on 0.812.0)

- **The horn is spent as the strike lands** (the owner's yes), not as it is blown (`strikeLanded` in `src/sim/warHorn.ts`, asked with every tick's events by `EidolonCall.noteEvents`). The page closed, or the
  fight left, under a film: the wave is fought again from its beginning with the horn full, and a first film not yet seen whole is a first film still. After the blow it stays spent, saved in the same
  breath. Nothing new is in the save; an older one closed under a film, its horn already emptied, loads as it is. Under the film the horn is hidden and cannot be blown again (`hornBlown`).
- **A Royal Counsel bubble stands aside for a boss's cut-in** and for its change of form, unseen, and comes back after if it still applies (`cutIn` in `tipsHeld`).
- **A finger tapping on through a skip** fell through to the board as the call ended, on to a hero, whose stats opened and paused the fight. The call's layer takes taps for 450 ms more
  (`TAP_ON_MS`). And stats left open are forgotten by another battle, though it be the same wave (`FightHud.build`).
- **The soak's driver waits a boss's entrance out** before it presses Fight! (`setOff`), and a new run begins with all its lives; `noFight` flags a wave that will not begin after that. The 40 boss waves again: no flag.
