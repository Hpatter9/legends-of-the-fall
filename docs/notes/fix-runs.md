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
  settled, a fighter with no sprite (or a sprite with no fighter), and a wave card whose crowns are not what the purse gained.
  Its **restless** mode pokes every control on the way: pause, Settings, speed, mute, the spell fan (a spell picked and cast), the War
  Horn, a skill's sheet, a hero's live stats, the tactic and formation buttons, the trait chips, the Satchel, the relic seal, Back
  (Escape), the tab hidden and shown, heroes dragged over each other and to the bench, runes dragged onto heroes, a recycle.
- **`runs.mjs`**: the scenarios, each a save and a script, three pages at a time, written to `OUT/report.json`:
  `army` (every army at every tier, from the war table's camp through the War Council to the run's end and the camp), `daily`,
  `road`, `loss`, `quit`, `reload`, `restless`. `--strong` gives the party level 100, rank 4, its talents and the castle at its top, so
  the later armies are played to their bosses; `--size 360x780` plays at another phone; `--real` leaves the page on its own clock.
- **`lib.mjs`**: the server, the long-played save (every hero, every army and tier open, the road open, the tutorials read) and the
  stepped clock.

Every run starts from the camp and goes through the game's own menus by touch; nothing is started through `window.__game`.

### What was played

| What | How much | Result |
| --- | --- | --- |
| Every army at every tier (levels 34 to 100 by tier) | 45 runs: 15 cleared, 30 lost (from wave 1 to wave 15) | clean |
| The later six armies with the strong party, Normal, Elite and Mythic | 18 runs, the bosses of every army met on Normal and Elite | clean |
| The daily | to its boss (lost at wave 10), a reload mid-deploy, a second go as practice | clean |
| The Long Road | from stage 1 to a loss at stage 50: four waystones, four boons' picks, reloads at the pick, past a waystone and mid-fight | clean |
| A loss with no lives left | two runs (a weak party on Normal, and on Legendary): the loss card, the recap, the camp, a new march | clean |
| Home and Continue | in a deploy and mid-fight, the camp's tabs looked at while the fight waits | clean |
| Reloads | mid-deploy, mid-fight (twice), on a wave's result card, on a fight won but not yet settled, on the last wave, at the run's end | clean: the run and the purse were the same after every one |
| A quest battle | lost and tried again six times; won, with a reload between its waves; its paper stamped and claimed | clean |
| Auto-replay | three runs to the count, a loss, Stop, a reload mid-replay | **bug 2** |
| The Daily over a run in progress | | **bug 1** |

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

**3. Small things on the same screens.**
- The auto summary's button said "To the armies" after a loss, and went to the camp: it says "Home" there, and "Continue" when the
  day's auto runs ran out (the last fight's own card comes next).
- The auto summary listed "Gear found 0" on every replay (the lasting gear is gone since KEPT-RELICS 4): the row shows only when
  there is something to count, as the ores' and the rare drops' rows do.
- The Long Road's wave card read "+41 gold · +0 crowns" on every wave: the road pays its crowns at the waystones, so its card
  names the gold and the time only, as a quest battle's does.

### Found and left for others

- **The deploy's framing can hide the party under the FORMATION button** (the UI's, or the camera's). On army runs whose section
  lies turned on the long map, the deploy camera frames the placement rows so that their front corner sits under `#formBtn`; about
  two deploys in seven have a placed hero whose middle is under the button (Wave 9 and 13 of the Undead Legion with the Wall
  formation, say), and the king's disc stands in front of the same corner. The heroes Auto sets there cannot be seen or picked up
  without panning. `measureSafeRect` takes the top bar and the bench out of the camera's room but not that button. The players count
  it (`covered` in the report).
- **The Daily's card at 360 px wide**: the day's theme block runs to the screen's right edge, past the card's own frame.
- **`tools/freeze-fix/soak.mjs` is stale**: it hides the tab mid-fight, which since PAUSE-TIPS pauses the fight under a "Paused" card
  it does not answer, so it reports every such fight as a stall. `tools/long-road/map.mjs` is stale too: it does not wait for the
  road's first film (FILM-WIRE-2) before looking for the War Council.

### Suggestions not acted on (design, not bugs)

- A second try at the Daily on the same day is practice even when the first try was lost at wave 1; the card says "Practice: no
  reward this time". A player who loses early may not expect that their one counted try is spent.
- After an army is cleared the war table opens on whichever fight the party is "most ready for", often another army's page: a
  player who wanted to look at the army just beaten has to go back for it.
- A quest battle's finished run stays in `legends.questRun` after its reward is claimed (it is never read again; a little storage).
