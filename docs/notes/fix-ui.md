# FIX-UI: every screen's layout on an upright phone

A bug-fixing pass over the game's screens at 393x852, 360x780 and 412x915. Layout and display faults only: no redesign, no new
feature. What was wrong and what was done is below, screen by screen, then what was seen and not acted on.

## How it was done

- `tools/fix-ui/lib.mjs`: a page of the built game at a phone's size with a save of a kind (`new`: none at all; `mid`: seven heroes and a
  young castle; `late`: the collector with every army cleared; richer ones through `extra`), the cards a moment raises sent away
  (`clear`), a picture taken (`shot`), and the page's own layout looked over (`audit`: words cut off, things off the screen, small or
  covered buttons, a body that scrolls, a picture that failed or is stretched, an emoji standing in for an icon). The audit's marks are
  hints, with many false alarms; every picture was looked at by eye.
- Five walks, each a table of named scenes that can be run again against a later build:
  `walk-first.mjs` (a new player: title, king and starter picks, the guided run, the camp tour, tutorial cards, notices, toasts),
  `walk-battle.mjs` (a run: War Council, deploy, the fight's HUD, wave ends, win and loss, road cards, Boons, the Long Road, the Daily),
  `walk-pages.mjs` (the Overlook, the War Room and every army's two pages, the quest board, the Long Road's map, the king's page and all
  80 spell cards, the codex, Hester's Stall, Settings and its eleven pages, achievements, trophies),
  `walk-castle.mjs` (the Castle map, every building's card, build drawers, the Hall of Heroes, the Reliquary, the Pact Gallery, the
  Rookery and a draw, the Hero Field, ten heroes' pages), and `walk-words.mjs` (the lines that grew in 0.792.0).
  Run one as `npm run web && FIXUI_OUT=out/fix-ui/<area> timeout 280 node tools/fix-ui/walk-<area>.mjs <scene ...> --w 360`
  (two or three scenes a run; `--list` names them). `tools/fix-ui/sheet.py` makes a contact sheet.
- About 2,400 pictures on the first pass. Before and after pictures of the fixes are in `docs/samples/fix-ui/`
  (`before-<shot>-360.png`, `after-<shot>-360.png`; the menus moved to the standard in `menus/`), with a contact sheet,
  `docs/samples/fix-ui/sheet.png`.
- One thing learnt the hard way: the walks ran on a fixed clock in October 2026, before the Daily's themes begin, so a themed Daily's
  card was never pictured until the director passed the fault on. A walk of date-bound screens wants today's clock (`fixed: false`).

## Faults fixed

### A new player's screens
- **Every toast was half the screen wide**, whatever it said, so a line wrapped to four to seven rows (a box 180 by 164 px at 360).
  The toast had no width of its own and shrank to the half of the screen to the right of its `left: 50%`. It now takes its words'
  width, up to its old maximum (`ornateMenus.css`).
- **A toast lay over the run recap's Waves, Time and Gold.** Toasts already waited for a wave's result card; they now wait for the
  recap too (`achievementsView.ts`).
- **The king pick at 360x780** scrolled: the third king's spells were cut and the closing note hidden. On a short screen the card is
  taller, the crest and rule step aside and the rows close up; all three kings, the note and the button are in sight (`kingPick.ts`).
- **The starter pick's role labels** ("FRONT-LINER · GUARDIAN") ran out of their columns and into each other. They wrap inside their
  column, and the three packs still fit 360x780 (`starter.ts`).
- **The recap's title at 360**: the last letter of VICTORY ran under Skip. The title is a little smaller on a narrow phone
  (`jrpgRecap.css`).
- **The Overlook's plaques**: "Daily" sat on its plaque's lower frame, gold on gold, its letters' feet cut, and a cleared Daily wore a
  second frame through its word; the Long Road sign's second line ("0/15 ★ to open") was half under its plate's frame; Continue's
  arrow lay over its word (`paintedButtons.css`).
- **"Raise the Rookery in the Castle"** was 24 px tall; it is 40. Its icon was the text glyph of a house; it is the Castle tab's
  painted medallion (`warRoom.css`, `home.ts`).
- **The coach's button** "Open Heroes to go / on" wrapped and left "on" alone; it stays on one line (`firstSteps.css`).
- **The Chapel's tutorial card** showed the cancel button's cross as its picture; it shows the Chapel (`tutorialRules.ts`).
- **A deploy tutorial held above a lit button** at 360x780 cut its words' well: the crest gives its room (`pauseTips.css`).

### A run
- **The War Council's hero grid collapsed** to one row of giant tiles after a search with no answer, and stayed so until the page was
  left: the grid was measured while hidden, with the "no hero" line in its room. It is shown, and the line hidden, before it is
  measured (`party.ts`).
- **The Auto merge and Satchel buttons lay over the synergy line** on the deploy screen: their row could shrink under them. It no
  longer shrinks, and the line wraps beside them.
- **"Hire ·" broke in two at 360** and its price ran into the plate's edge: Hire takes a little more of the row.
- **The passing cart's eight options were squashed**, each one's words over the next: an option keeps its height on every road card,
  not only the painted ones, and the card scrolls as it already could.
- **The fight's spell nodes floated over Settings** opened mid-fight (a fixed layer above it): they stand aside while Settings is up
  (`settings.ts`, `spellFan.css`).
- **"Paused" hid behind a boss's bar** with a hero's live stats open: it stands below the bar (`heroLift.css`).
- **The War Council's eyebrow** wrapped at 360.
- **The king's level plate lay on the result card's pay line and stars**: where there is room above the card's banner it stands
  there; a tall card that leaves no room keeps it where it was (`kingMoment.ts`).
- **A themed Daily's card**: the theme block was nine tenths of the screen wide inside a narrower card and ran past the frame to the
  screen's edge; it takes the card's width. At 360x780 the card now fits without a scroll, Fight! in sight.
- **Small things to tap** keep their look and get a finger's reach, unseen: the War Council's page arrows and dots (26 px high) and
  role chips (34), the live panel's effect chips (22).

### The home pages
- **An army's page**: the 10-star and 11-star chests lay on each other ("10★11★"); "Prepare Battle · Hard" beside Auto broke in two
  with its dot hanging; the run counts (1 3 5 10) were 40 by 32 with the plate's corners over the digits; the picked tier's name was
  near-black on a dark plate; at 360 the tiers' words ran over their frames; with the runs row up at 360x780 the boss's keepsake was
  squashed to a strip (it steps aside); the relic line's icon hung out of its well.
- **A read quest paper's words were 6 to 9 px** on letters, scrolls and cards (224 of the 343 quests under 12 px at 360; the longer
  lines of 0.792.0 made it a step worse). Those three paintings are wider than tall, a read paper never scrolls, and the words were
  shrunk until they fitted. They are now read on an upright sheet: the same painting, its torn edges kept and only its middle band
  drawn taller (a nine-slice), the seal by the painting's foot. No paper's words go under two thirds of their size. After: 13 papers
  under 12 px at 360 and 2 under 10.5, none running over (`walk-words.mjs questScan` reads every quest's paper). "Follow on the Battle
  tab" was 30 px high; it is 40 (`questBoard.ts`, `questBoard.css`).
- **A paper on the board**: its progress broke in two ("0 of / 12"); a sealed letter or scroll lost its title to the giver's name (a
  king's letter showed only "The Rose Duchess"); a third title line showed its top half on the short kinds; a word wider than the
  paper ("CALIBRATION") was cut at both ends; a scroll's broken seal lay on its title.
- **A chest's loot**: a relic's framed icon was bigger than its row and hid the count beside it ("5 relic shards" lost its 5).
- **Achievements with a Claim waiting**: the button took half the row and squeezed the words to seven short lines. The Claim goes
  under the words.
- **Settings**: the header was squeezed (71 px to 48) on any page longer than the screen, "‹ Back" sitting on the rule; the volume
  sliders were 8 px tall to the finger (36 now, the same look); the small links (privacy, terms, licences) have a finger's height; a
  two-line tutorial tile ended on its plate's ornaments; the picker's close was a text "✕" (the painted cross now, 44 px).
- **The king's page**: "King level 30" could not be read on a filled XP bar; the node card's buttons were 32 px (44 now, the card still
  whole); what a shut spell asks was 9 px at half strength with "⌂" for the Mage Tower (brighter, with the tower's picture); the
  Decree's thin chip has a taller place to tap; **Respec acted at once on one tap, free or not: it asks first** (`twoTap.ts`).
- **The codex's entry**: at 360 a foe's Close was under the fold.
- **Hester's Stall**: a ware's drawer showed a third of its words at 360 (it may now stand to 86% of the screen).
- **The Long Road's map**: a waystone's prize plate was drawn under the army's piece beside it; the plates are drawn after the pieces.

### The Castle, the Hall, the Reliquary, the heroes
- **A piece's card opened behind the Pact Gallery**: the tap chimed and nothing showed. Its layer is above the menu now.
- **The keep's card**: the six castle bonuses were one cell of three, 110 px wide, lying over one another; the five picks were 135 px
  tall with 65 px of nothing (room meant for the pickers' pictures). The bonuses and the ruler take the row; the picks are a plain
  row's height. A note says what the castle's rank counts (the buildings on the plots; the Rookery and the Hall of Heroes stand apart),
  since a new castle reads "rank 0" with buildings standing: the rule is as it was.
- **The build drawer**: rows shorter than their words, titles on the plates' rims, lock lines cut. The rows have the plate's room and
  are never squashed.
- **"Upgrade · 300 · 1:00:00" lost its last digit at 393**: the narrow phone's closer words are the rule at every upright phone.
- **The Castle's header**: "The / Keep" and "Castle rank 6 of / 47" broke over two lines at 393 and 360.
- **The map's name plates**: a neighbour's "+" was painted over a building's name; an unbuilt Rookery's or Hall's plate covered its own
  "+". Every plate is drawn after every "+", and an unbuilt site's plate sits on its mark's lower rim.
- **The Reliquary**: the names under the three head sockets were hidden by the icons' frames; the page arrows were 36 px high; a set
  relic's socket number sat under its frame's corner.
- **A hero's card**: Rank up / Awaken hung off the frame's bottom-left corner, 36 px high; the tomes row lay on the frame's rail.
- **A building's rooms** on its card were 11 px grey on near-black; the Ledger's "Story" link was 36 px high.

### Six more, first listed as suggestions (the director's call: plain faults to a player)
- **Two "‹ Back" buttons** stood one above the other at the foot of a hero's talents: while the tree is open its own is the one.
- **"Back to the Rookery"** on a page titled "The Rookery": a full page's way out says "‹ Back".
- **The Hall of Heroes' "Missing: …" lines** and its hero cells were 10 to 11 px; they are 12.
- **Settings' header** stays at the top of a long page, so "‹ Back" is always in reach.
- **A placed hero's stats on the deploy screen** ended their Moves list on half a line when runes were worn, with nothing to say there
  was more: the panel's foot fades, so a cut row reads as "more below" (it scrolls inside its fixed room, as before).
- **The king's page at 360** scrolled 6 px with a Key Passive picked: the panel's padding gives them.

### Menus moved to the standard ornate menu
The codex's entry sheet, the Formation card, the Satchel, the fight's skill and ultimate sheet and the road's event cards
(`docs/notes/fix-ui-menus.md`; before and after in `docs/samples/fix-ui/menus/`). `test/ui-standard.test.ts` now reads the stylesheets
for full-screen layers, so a card drawn by hand cannot slip past by leaving out `role="dialog"`. Back on a road card still waiting for
its answer leaves it up; answered, Back is its Continue.

### The second pass (393 and 412)
- **Two faults of this work's own.** The Credits page's lists ran off the page on one line from 0.796.0: `.crSub` was made one line
  for the Castle's header, and the Credits page has a class of the same name (now `.crHead .crSub`). And the move of the road's cards
  took about a hundred other rules out of `battleReports.css`, so the wave's, win's and loss's cards lost their chips and notes; that
  was mended before any release. Both have a test in `test/ui-standard.test.ts`.
- **The king's plate**: the level sat on its XP bar's lower rim; it is inside the bar at every width, and the full bar at the crown's
  height is a deeper bronze so the words read on it.
- **The War Council**: a trait with three pips wrapped them two and one on the Trait perks card; "Relics" ran under the first socket.
- **An army's page at 393 with Auto on** squashed the boss's keepsake, as at 360.
- **The Long Road's map** stopped short of its frame at the right and the foot: it was measured while its sheet was still growing
  into place.
- **The Boons' pick of three**: names sat to the right and touched their cards' frames.
- **Words showed above** a hero page's held tabs and Settings' held header. The Castle header's plates have their room back at 412.
- **About's links** had opened a gap in their sentences (the larger reach is unseen now).

### After the second pass
- **A pressed button swelled**: the general rule for a pressed button gave every one `padding: 7px 10px`, more than a small button's
  own. The last chip of a full row wrapped to the next line under the finger and its tap was lost. Pressed buttons keep their size now.
- **The live panel's effect chips**: a tap near a chip's foot opened the effect in the row below (the larger, unseen reach lay over
  the chip above it). The reach lies under every chip now. With 19 effects up, 23 of 39 real taps landed right before, and 39 of 39
  after (`walk-battle.mjs fx-taps`; `taps.mjs` for the War Council's small buttons).
- **Hero-rise plates over the result card**: they are meant to wait until the card has closed, but came in just before it opened. They
  wait through the end of the fight too.
- **"New quest in 2 h 14 m"** is on a slip of the board's own paper: burnt into the wood it could not be read on an iron band.
- **The Overlook's army plate** gives up its last line, then its eyebrow, where the scene is too short for it to stand clear of the
  heroes in front of the fire.
- **Quest titles on the board**: 156 of the 343 quests' titles hung 2 to 4 px below their paper at 360, nearly all on sealed letters
  and scrolls (two lines at 13 px were taller than the room). They are a little smaller there; none overruns at 360, 393 or 412
  (`walk-words.mjs titleScan`). On the board a chain's part shows its numeral and its own name ("I · Footprints in the Slag"), a part of
  a series its own name, and "Wanted: ..." has WANTED as the small heading; the whole title is on the opened paper and in the Ledger. The
  34 titles still too long were reworded (`docs/notes/fix-ui-titles.md`), so none is shortened with "…". Two papers up that would read the
  same (the five legends' "I · A Trace") have their chain's name in small letters over them, where there is room: not on a sealed letter
  or scroll, nor over a two-line title on one ("III · Beyond the Veil").
- **"Open all"** over the camp's chests was a plain gold square: it is the painted gold plate.

### The last walk (0.804, 360 and 412)

- **The recap's Skip** lay over the last letter of VICTORY: the title is a little smaller on a narrow phone.
- **Rank up / Awaken on a hero's card** was a flat peach box, the one unpainted thing there: the painted gold plate.
- **The road's loss card**: "Restart from the waystone · stage 11" broke over three lines and its words ran on to the plate's foot; the two
  ways stand one under the other. The checkpoint banner's "Waystone 1" broke before its number.
- **The War Council's March** wore two icons, its medal and a pair of swords: the medal alone.
- **The army page's Auto switch and count of runs**, once lit, were flat green and orange boxes: the painted plates.
- **The Castle's Shop, Codex and Trophies at 360** ran on to their plates' corner pieces; so did the words of a film's "Watch" row and of a
  building's Looks row.
- **Heroes not yet met in the codex** were plain black squares: silhouettes again.
- **The War Council's search** never widened past 400 px ("samurai" read "murai") and showed the browser's blue cross: it widens, with the
  painted cross.
- **The Rookery's inner page**: Back wore Continue's medallion beside its chevron; "40 held" was dim on the gold plate; at 360 "Send 10
  ravens" reached the plate's corner.
- **A quest paper's Progress line** lay in the dark of the paper's crease: a paper-coloured glow lifts it.
- **The tutorials' "▲" and "▼"** were typed: the painted arrows the board itself uses.

## Portraits that ended in a straight edge

Sixteen heroes' portraits were cut off straight where a wing, a cape or an arm met the side of its painting (the Yamabushi and the Karasu most).
Each cut now fades out over 18 to 44 px (`tools/portrait-strays/fade.py`; only the transparency changes, no colour is painted). It is done in
the picture, not in a frame: ten pages and the canvases of the faces, the ultimates and the films draw these files, so one mask serves all.

## Seen and not acted on

- **The deploy screen's king's seal under the Formation button** (the kept relics' button cannot be seen or tapped on a save with
  Formation open): the whole-run builder has that corner (the camera and `#formBtn`).
- **The fight's skill sheet at 360** grows up over the lower half of the top bar when its level ladder is long.
- **The Hero Field, pinched in on a young save**: sixty silhouettes' "Pleas 0/3" plates run into one another.
- **Three spell names and one keystone** are cut with an ellipsis under their nodes ("Chain Light…").
- **Seven-digit gold at 360** loses its last digit in the fight's top bar (an ellipsis by design; only a made-up sum shows it).
- **Not reachable, so not looked at**: the Nemesis War's Council, duels, taunts and the Muster (`NEMESIS.on` is false); the Treasury
  (off in the web build); the March orders (`openMarchOrders` has no caller, so its emoji icons are never seen); the Lectern and the
  Anvil (retired).

## The lines that grew in 0.792.0

Looked at at 360 first, then 393 and 412, wherever each is shown: the hero skill lines (Sanctuary Vault, Holy Nova, Full Moon, Wild
Shape, Circle of Death, Bane, Catchy Tune) on the hero page, the unit card, the deploy stats panel, the fight's sheets and the codex;
the talent card (Retaliation, Wrath of the Wall, Hired Protection, Healing Font); the formation sheet (Hollow Square); the king's spell
card with the longest passives open and shut; a level V Ember rune's line; the trait cards (Vampire III, Frontier I); the codex's
Terrain tab and the twelve ailment tips; the speed button's lock. All of them fit whole and none makes a card scroll that should not.
The one place that did not hold its words was the quest board's read papers (above).

## Text glyphs that stand in for icons

All swapped for pictures the game already had; none needs new art. In the last pass: "⚒" on a building under way (the Castle map's plate and
its chip) is the painted hammer (`stall-repair`); "✶" on a Key Passive's node the gold mark; "❦" for a kindred hero the ruby heart; "◎" on
the map's recentre button the castle's medallion; "▸▸" on Skip the skip medallion; "↓" on the bench's drop line and "▾" on Settings'
Change buttons and a film's "more" the brass chevron. Earlier: the gate call's and the king's tree's "⌂", the Settings picker's "✕". The
others (★ ☆ ▲ ▼ ✓ 🔒 ♛ ⚔ ☠ ✦ ● ○) are drawn as pictures by `iconText`; `lib.mjs` `audit` marks any left on a screen (`glyph`).

## Suggestions (not faults)

- Settings mixes plain rectangle buttons (Copy, Load, Change, What is it?) with the ornate ones; so do the
  green buy bars on the Stall's Chests tab.
- The Mage Tower's gate cards show a square scene painting where the other buildings are cut-outs.
- The codex's Terrain tab uses flat colour swatches; the caravan's trader is a flat stand-in.

## What ran

`npm run typecheck` and `npm run web` after every batch; the tests of what each batch touched (`ui-standard`, `tutorial`,
`first-steps`, `starter`, `quest-board`, `long-road-map`, `king`, `war-table`, `chest`, `art-sweep`, `party`, `settings`, `spell-fan`,
`thumb-hud`, `hero-live`, `events`), all passing; the braces of every stylesheet counted after each change; the full suite on each head handed over.
