# NEW-PLAYER-REVIEW 2: everything outside the fight

The owner: "Do a review of the game. Like a new player. How does it feel, does everything work as we intended? Or are there still things
that don't make sense, need a new home, new art?" This is part 2 of 3: every screen outside the fight, on 0.742.0 (fad602cf). It is a
review only; nothing in the game was changed.

## How it was walked

- **Phone size:** upright, 393x852, touch, every screen reached by real taps from the camp.
- **The save, a few hours in** (`tools/new-player-2/save.mjs`): the tools' mid-game save (`tools/hero-field/lib.mjs` `midSave`) with:
  - 18 heroes at levels 8 to 21, a castle of seven buildings, 12,000 crowns and 40 stones;
  - the Orc Warband beaten on Normal and Hard, the Undead Legion and the Beast Packs beaten, the Wildwood begun: 15 army stars, 3 of 9 armies;
  - so the Castle (6 stars) and the Chapel (10) are open. The Last Stand (12) would be, but it is hidden (below);
  - king level 9.
- **The walk:** `node tools/new-player-2/walk.mjs <route...> [--dump]` runs the routes in `tools/new-player-2/routes.mjs`. Each route
  starts from the camp, taps through, and takes a shot; `--dump` lists what can be tapped on each screen.
  - `DEALER=1` makes the Gloaming Dealer visit. He only comes after a Calamity guardian falls, so no player can meet him today.
  - The shots were then renamed into the numbered set in `docs/samples/new-player-2/` (01 to 72). The numbers below are those files.
- **What the save does not have** (left out of the findings): achievements, codex entries and boss trophies.
  - The save never earned them, so the Achievements page reads 0 of 21, the Bestiary 0 of 55 and the trophy wall "Unknown threat".
  - A real player this far in would have them. These pages were judged on their layout and words only.
- **The fight itself** is part 1 and part 3's subject. The Daily, Trial and War Council were walked up to the fight's door.

Tags: **BROKEN** (does not work or is wrong), **CONFUSING**, **NO HOME** (only an odd route reaches it, or it lives in two places), **ART**
(stand-in, pixel beside painted, mismatched, unreadable), **DEAD** (it mentions or links something switched off or removed: Nemesis,
run events, gear, the Assault, the Tavern, or the hidden Last Stand and Calamity), **GOOD**. Severity: 1 a polish, 2 a new player trips on
it, 3 it breaks the game's sense.

## The navigation tree

The numbers are taps from the camp; the shots are in brackets.

```
Camp = the Battle tab (0) [01]
├─ Top bar
│  ├─ Crowns · Stones (counters)
│  ├─ King's portrait ─────────────── the Spells tab (1)  (a second home for the tab)
│  ├─ Achievements (trophy) ───────── Achievements page (1) [58]
│  └─ Settings (gear) ─────────────── Settings (1) [59, 60]
│     ├─ Sound · Display and motion · Gameplay (2) [61–63]
│     ├─ Tutorials (2) [64]
│     ├─ Ruler and Duchess (2) [65]   (the ruler and Decree again: also on the Spells tab)
│     ├─ Save and data (2) [66]
│     ├─ Developer (2) [67]           (free crowns, shards, stones, Eidolons)
│     ├─ Diagnostics (2) [68]
│     ├─ Updates and notes (2) [69]
│     ├─ About (2) [70] ── Credits (3)
│     └─ Credits (2) [71]             (two homes: here and under About)
├─ The overlook (painted)
│  ├─ "The enemy below" plate ─────── War Council, "Save company" (1) [23] ── Bonds of battle (2) [24]
│  ├─ A hero on the cliff ─────────── the hero's sheet (1)
│  ├─ Trial plate ─────────────────── Weekly Trial card (1) [57] ── Fight!
│  ├─ Daily plate ─────────────────── Daily card over a deploy screen (1) [55, 56] ── Fight!
│  ├─ Quest plate ─────────────────── a quest paper (1) [52] ── Board (2) [53] ── Ledger (3) [54]
│  ├─ Chests by the fire ──────────── (none in this save)
│  ├─ Last Stand's watchtower ─────── painted, not tappable: hidden (`hiddenModes.ts`)
│  └─ Calamity's citadel ──────────── painted on the horizon, not tappable: hidden
└─ "Choose your battle" ───────────── War Room, the war table (1) [19, 72]
   ├─ an army's camp ─────────────── army page, Overview (2) [20] · Tiers & rewards (3) [21]
   │  └─ Prepare Battle ──────────── War Council, "March to battle" (3) [22] ── Bonds (4) ── the deploy (fight)
   ├─ the keep piece ─────────────── (should open the Castle; my tap did nothing, see War Room)
   └─ the quest bundle by the keep ── the quest board

Recruit tab (1) [02]
├─ Shop ──────────────────────────── Hester's Stall on its Chests tab (2) [06]
├─ Odds (2) [03] · Pacts: the Pact Gallery (2) [04] · The Summoner beckons: a film (2) [05]
├─ View heroes ───────────────────── a second "Summoning Sanctum" page (2) [07]
│  └─ Relic Altar ────────────────── (3) [08]
└─ Use 1 stone / Use 10 stones ───── the draw (2) [09]

Heroes tab = the Hero Field (1) [10]
├─ a hero ────────────────────────── the hero's sheet (2) [11] ── Overview [16] · Progression [12, 13] · Skills [15] · Next upgrade [17]
├─ a hero's gold chevron ─────────── talents or Rank up (2) [14]
└─ a stone statue ────────────────── "A hero still to join" card (2) [18] ── To the Recruit tab

Castle tab = the keep map (1) [25]
├─ Shop ──────────────────────────── Hester's Stall on its Books tab (2) [37]
│  └─ Books · Relics · Tomes · Chests · Gloaming (3) [37–39, 41]
├─ Codex ─────────────────────────── Bestiary · Heroes · Last Oaths · Scenes · Terrain · Legends (2–3) [43–48]
├─ Trophies ──────────────────────── Defeated Boss Trophy Wall (2) [42]
├─ an open plot's "+" ────────────── what can be built there (2) [26]
├─ a building (unnamed "1/7" label) ─ its card, Build/upgrade (2) [27, 28, 31, 33–35]
│  └─ Reliquary ── Open the Reliquary (3) [32] ── Relic Altar (4)  (the Altar's second home)
└─ "Hall of Heroes" label ────────── Hall of Heroes (2) [29, 30]

Spells tab = the king's page (1) [49]
├─ a battle slot, then a learnt spell (2)
├─ a spell or passive in the tree ── its card (2) [50]
└─ Respec
```

## Screen by screen

### 01 Camp (Battle tab): 0 taps

*What a new player would guess:* home, the next army below, and "the big button starts a fight".

- **GOOD:** a painted overlook with the party on the cliff, the next army named below, one clear gold call to action, and the quest
  being followed shown on its plate.
- **DEAD 2:** the Last Stand's watchtower (left) and the Calamity's purple citadel (top right) are painted into the overlook. Both are
  hidden, so nothing happens when they are tapped. The art invites a tap the game refuses.
- **CONFUSING 1:** "Armies 3/9 · ★15" under the counters is the only place the star total that opens things is shown. Nothing
  says what the stars open.
- **CONFUSING 1:** the unlock notices ("Auto merge unlocked · merge every pair ready with one tap", "Rune Auto unlocked · socket your
  runes with one tap") are fight words. They pop up on the home tabs (camp, Castle, Hero Field, War Room) over each page's title for
  several seconds.

### 02 Recruit tab: 1 tap

*Guess:* spend stones to get heroes.

- **GOOD:** the Summoning Sanctum painting, two clear stone buttons with the count held, and Odds, Pacts and Shop as round
  shortcuts.
- **NO HOME 2:** "View heroes →" opens a second, older Summoning Sanctum page [07], with its own "Use 1 stone / Use 10 stones". That page
  is the only way in to the Relic Altar from this tab.
- **NO HOME 1:** "Shop" opens Hester's Stall on its Chests tab. The Castle's "Shop" opens the same stall on its Books tab. That is one shop
  with two doors, each landing on a different tab.

### 03 Summoning odds: 2 taps

- **GOOD:** a clear ornate card: 1% a whole new hero, 99% a shard, every hero listed.
- **CONFUSING 2:** it lists "Each hero · 55 heroes" while the Sanctum, the Hero Field and the Codex count "18/70 heroes". The other 15
  are earned by milestones, which nothing on this card says.

### 04 Pact Gallery: 2 taps

- **GOOD:** five silhouettes and "Something sleeps here": clear mystery.
- **ART 1:** the frame is a plain rounded box, not the ornate card the other Recruit pages use.
- **CONFUSING 1:** "The one chosen answers the War Horn when it is full": the War Horn is a fight control a new player has not met by
  name.

### 05 The Summoner (film): 2 taps

- **GOOD:** the Sanctum's film, with a Skip button.

### 06 Hester's Stall, Chests tab (from Recruit): 2 taps

- **GOOD:** the painted Hester with a speech bubble, and the prices with "need 12000 more" on a chest out of reach.
- **CONFUSING 1:** "Using a stone gives one hero shard, and 1 in 100 brings a whole new hero" is repeated here from Odds. That is fine,
  but the chests' stones and tomes are bought with crowns at 6,000 and up. Nothing says this is the main crowns-to-stones exchange.

### 07 "View heroes": the second Summoning Sanctum: 2 taps

- **ART 2:** an older look: dark blue panels, a plain header, and fold-out rows ("How summoning works", "Hero collection"). It is not
  the ornate menu every other page uses.
- **NO HOME 2:** it duplicates the Recruit tab, with its own stone buttons. It also holds the Relic Altar button, and "Nearest to
  joining", which the Hero Field's statues also show.

### 08 The Relic Altar: 3 taps (or 4 through the Castle)

- **GOOD:** a clear ornate card: stones for relic shards, with the rates and "every 30th pull a Legendary's".
- **NO HOME 2:** it lives in two odd places: inside "View heroes" on the Recruit tab, and inside the Reliquary's page in the Castle. A
  player looking for "where do I spend stones on relics" finds neither unless they tap through.

### 09 The draw: 2 taps

- **ART 2:** the card is drawn as chunky pixel art (a pixel "?" and a pixel frame) in the middle of a painted page.
- **CONFUSING 1:** the "Relic Altar · stones for relic shards" button stays on screen while the card turns.

### 10 Hero Field (Heroes tab): 1 tap

*Guess:* my heroes; tap one.

- **GOOD:** the heroes in rows playing their idle, with names and levels. The locked heroes stand as a crowd of statues behind them,
  and gold chevrons mark upgrades.
- **NO HOME 2:** the Heroes tab wears Hester's coin, and a purple mark when the Gloaming Dealer visits [40]. Hester's stall is no
  longer here (the tavern is gone); it is the Castle's Shop. A player who follows the mark finds no shop on the Hero Field.
- **CONFUSING 1:** "18 of 70 heroes", against the 55 the Odds card lists (see 03).

### 11–17 A hero's sheet: 2 taps

*Guess:* the hero's card: level it, rank it, see its skills.

- **GOOD:** the painted portrait in a gold frame, the role badge, the stars, "x/y shards to rank N", and the company strip to flick
  between heroes. The three tabs (Overview, Progression, Skills) are clear. Skills says plainly "No unread book this hero can read.
  Hester's Stall sells them; Rare books are found in chests" [15].
- **CONFUSING 2 [16]:** Overview shows a tabletop sheet: STR, DEX, CON, INT, WIS and CHA, AC, To hit, Skill DC, Proficiency, Initiative,
  MP and Saves.
  - These sit beside the plain Health, Attack and Armour. "Armour 5" and "AC 13" are two armour numbers.
  - For an auto-battler this is a lot to meet on a hero's first page, and nothing says which numbers matter in the fight.
- **DEAD 1 [13]:** Awakening I reads "A new form with legendary gear". Gear was taken out in 0.735.0. It means the look, but a player
  who was paid back for their gear will read it as gear.
- **CONFUSING 1 [13]:** Awakening asks for "10 Hearthsalt", a Rift ore. The Tiers page [21] lists ores as "Rift ores: Mossjade,
  Hearthsalt, Moonmilk Pearls" without saying they are for awakening.
- **ART 2 [14]:** most of the talent tree's icons are grey, cracked stand-ins (an ankh, a dish, a spiked ball). The four stat icons above
  them are painted.
- **CONFUSING 1 [17]:** "Next upgrade ›" jumps to another hero (Aisling) whose sheet shows nothing ready: 0/1 shards and no chevron.
  It was not clear what the upgrade was.

### 18 A statue's card: 2 taps

- **GOOD:** "A hero still to join · Klara · Gunner · its shards come from summoning stones at the Recruit tab · 0 of 14 shards", with a
  button "To the Recruit tab". This is the model for how a locked thing should point home.

### 19, 72 War Room (the war table): 1 tap

*Guess:* pick which army to fight.

- **GOOD:** painted miniatures on a parchment map, each camp named with its stars. A "?" stands over the armies not yet met [72].
- **CONFUSING 2:** it opens zoomed in on the next army. The armies already beaten (three of them here) are off screen, so "where are
  the armies I beat, to replay them for stars?" needs a pan that nothing hints at.
- **BROKEN? 1:** the keep's miniature should open the Castle. My tap on it changed nothing. It may have missed the piece; worth a
  check by hand.

### 20 Army page, Overview: 2 taps

- **GOOD:** party strength against the army, "Matched", Weak to and Resists with the reason in a line, and one big "Prepare Battle ·
  Normal". Clear.

### 21 Army page, Tiers & rewards: 3 taps

- **GOOD:** the five tiers with their star needs, the eleven stars, the chests at 3, 5 and 10 stars, and the three star goals.
- **CONFUSING 1:** "Rift ores: Mossjade · Hearthsalt · Moonmilk Pearls" sits at the foot with no word on what they are for.
- **CONFUSING 1:** "First clear 1178 · Replay 178" is crowns, shown by the coin only.

### 22–24 War Council: 1 tap (camp plate) or 3 (War Room)

*Guess:* pick my five and go.

- **GOOD:** party power against the army ahead, the army's Weak to and Resists, role filters, a page of hero tiles, the party marching
  on the bar, and one gold button.
- **NO HOME 1:** the camp's "The enemy below" plate opens it as "Save company" (no fight). The War Room's Prepare Battle opens it as
  "March to battle". These are the same page with two jobs, and a new player tapping the plate expects to fight.
- **CONFUSING 2 [24]:** "Bonds of battle" is the trait tiers. The fight's advice card calls the same thing "Trait perks" [55], and the
  foot of the Council says "Lines join heroes who share a trait".
  - That is three names for one rule.
  - "Bonds" was also the name of the hero relations the owner removed (NO-BONDS).
  - "Samurai · 7 building" does not read: it means 7 traits are part-way to a tier.
- **CONFUSING 1 [23]:** the first visit stacks a "Relics" advice card over the Council. Its last line sends the player to "the
  Reliquary in the Castle", which is a building the player may not have built yet.

### 25 Castle map: 1 tap

*Guess:* build and upgrade my castle.

- **GOOD:** the keep from above with walls, streets, heroes strolling, and glowing "+" on the open plots.
- **CONFUSING 2:** every building except the Hall of Heroes is labelled only "1/7", "2/7" and so on. Nothing on the map says which is the
  Library or the Treasury until it is tapped.
- **BROKEN 2 [36]:** strolling heroes catch taps meant for a building. Two of my nine building taps opened a hero's sheet (Linnea,
  Kohaku) instead.
- **ART 1:** the title "The Keep" breaks over two lines ("The / Keep") beside the Shop, Codex and Trophies plates.

### 26 An open plot: 2 taps

- **GOOD:** an ornate card: "An open plot · Build on the north-west side, out by the wall", with the buildings that fit, their cost and
  time.
- **CONFUSING 2:** one of them is the "Hall of Legends" (a mentor seat), while the "Hall of Heroes" stands by the keep. Two halls with
  near names do different things.

### 27, 28, 31, 33–35 A building's card: 2 taps

- **GOOD:** each has its own painting, its level in stars, "Now: …" and "Level N: …", a wry line, and Close and Build in the standard
  menu.
- **CONFUSING 1:** the button says "Build · 120 · 5:00" on a building that already stands at level 1. It is an upgrade.
- **CONFUSING 1:** the Mage Tower's level gates king spells ("Needs the Mage Tower at level 2" [50]). The Spells tree marks this only as
  "⌂2" on a node, a glyph nothing explains on the tree.
- **ART 1 [31]:** the Reliquary's card runs past the foot of the screen. Its last line is cut at "Upgrades last for every run you start
  from".

### 29, 30 Hall of Heroes: 2 taps

- **GOOD:** what the Hall lends ("+0.3% HP, +0.2% ATK"), by class, and the trait sets with who is missing from each.
- **DEAD 1:** "the Hall counts in every fight but the Calamity's": the Calamity is hidden.
- **NO HOME 1:** reached only by its label on the Castle map, beside the keep. That is fine once known, but no menu lists it.

### 32 The Reliquary, open: 3 taps

- **GOOD:** the 20 relics with their ranks and "the king carries three, set in the War Council".
- **ART 1:** relics not yet found are black silhouettes in empty frames.
- **NO HOME:** the Relic Altar button is here as well (see 08).

### 37–41 Hester's Stall (Castle Shop): 2 taps

*Guess:* the shop.

- **GOOD:** painted Hester with a new line per tab, five tabs with painted medallions, and standing explained in the header ("Standing 1 ·
  spend 4000 for 2").
- **CONFUSING 1 [39]:** the Tomes tab also sells remedies (Bandage Roll, Healing Draught, Camp Stew, Phoenix Ash, Elixir of the Keep).
  Nothing says what a remedy does or that a run carries the best ones owned.
- **ART 1 [37]:** the books are one grey book picture, plus one with a paw.
- **ART 1:** the price tags show a number only; the crown is in the header.
- **DEAD 2 [41]:** the Gloaming Dealer ("The Dealer stands here for the rest of the day a Calamity guardian falls") can never come. The
  Calamity is hidden, and a guardian's fall is his only trigger.
- **ART 2 [41]:** his figure is a flat purple hooded shape with two dots for eyes, beside painted Hester. It is a stand-in.

### 42 Trophy wall: 2 taps

- **ART 2:** a look of its own: a cursive "DEFEATED BOSS TROPHY WALL" title, a dark frame, and the page's version line printed over its
  top right. It is not the ornate menu.
- (All "Unknown threat" in this save: see How it was walked.)

### 43–48 Codex: 2 taps, each tab 3

*Guess:* the encyclopedia.

- **GOOD:** six tabs (Bestiary, Heroes, Last Oaths, Scenes with Watch, Terrain with its colour, Legends) and a claim button for the
  rewards.
- **CONFUSING 2:** every tab opens on the same two reward ladders (Bestiary 0/55 and Heroes 18/70, eight rows). The tab buttons sit under
  them, and each tab's own entries start below the fold. Tapping "Terrain" looks like nothing happened.
- **ART 1 [44]:** hero entries are pixel portraits, under painted pages.
- **NO HOME 1:** the codex's "Heroes" is a third hero list, after the Hero Field and the "View heroes" page.

### 49, 50 Spells tab (the king): 1 tap

*Guess:* my king's spells.

- **GOOD:** the king's painted bust, level and XP, the Decree, three battle slots and the spell tree, with clear spell cards ("Learn · 1
  point · Needs the Mage Tower at level 2", the three passives and what opens each).
- **CONFUSING 2:** the tree is wider than the screen. Its third column is cut at the right edge, and nothing hints that it pans.
- **CONFUSING 1:** "Lv 8 · ⌂2" on a locked node (see 27).
- **NO HOME 1:** the ruler and Decree are here, and again under Settings › Ruler and Duchess [65]. The king's portrait in the top bar is a
  second door to this tab.

### 51–54 Quest board and Ledger: 1 tap (to a paper), 2 (board), 3 (Ledger)

- **GOOD:** the painted board with six papers in states (Complete, ! New, 0 of 1). A paper reads as a hand-written note with its reward,
  and "Followed on the Battle tab".
- **CONFUSING 1:** the board's eyebrow says "The War Table" when it was opened from the camp's plate.
- **DEAD 1:** the board's main giver is "Gwen Tallow, Keeper of the tavern", in a game with no tavern now.
- **ART 1 [54]:** the Ledger is a bare ornate card ("Done", "Eidolons !", "No quests handed in yet") after the painted board.

### 55, 56 The Daily: 1 tap

*Guess:* a fight of the day.

- **CONFUSING 2:** tapping Daily starts the daily run at once. The deploy screen (vs Orc Warband, Hire · 30, Fight!) loads behind,
  and the Daily's card floats over it.
  - The card is not the ornate menu: no frame, on a black page.
  - Its button reads "‹ Back" where cards say "Close".
  - On the first visit a "Trait perks" advice card stacks over both [55].
  - The Trial, by contrast, opens its card first, and only Fight! starts the run.
- **GOOD:** the day's rule ("Frontier Guns: the Frontier count one more"), the boss of the day, land, run, squad and lives, and the chest.

### 57 Weekly Trial: 1 tap

- **GOOD:** an ornate card with the week's two rules, the army, its Weak to and Resists, the heroes who suit it, the rewards, and Close
  and Fight!
- **BROKEN 1:** "The The Labyrinth, ending in the Minotaur Champion." (`trialView.ts` adds "The" to a name that already has it).
- **CONFUSING 1:** "Your heroes · Hire brings more of them": "Hire" is the fight's own button, unexplained here.

### 58 Achievements: 1 tap

- **GOOD:** a plain list: name, goal, reward and a joke.
- **DEAD 2:** "Boon Hoarder: Collect five Boons in one run" can no longer be earned. Run Boons came from the between-wave events
  (switched off) and from the hidden Last Stand and Calamity.
- **ART 1:** every row's medal is the same tiny dim grey icon.

### 59–71 Settings: 1 tap, each page 2

*Guess:* options.

- **GOOD:** every page reached, every page with its Back. The Tutorials page lists each explanation as a card with when it is told
  [64]. Save and data has the save code [66]. Diagnostics, Updates [69] and Credits [71] are clear.
- **CONFUSING 1:** the top list has "Back" top right. Each sub-page has its Back as a button under the title instead, with "Royal decrees
  & archives" headers in a look of their own, not the ornate menu.
- **DEAD 1 [66]:** "Start over: Wipes all progress: heroes, crowns, castle, armies and gear". The save code's help line says "gear" too.
- **DEAD 1 [71]:** the Credits list "the nemesis temperaments" among the art made for the game.
- **CONFUSING 1 [70]:** About says "Art from free pixel-art packs (most from Craftpix…)". The game's look today is mostly the owner's
  paintings.
- **NO HOME 1:** Credits is both a row of its own and a button under About.
- **CONFUSING 2 [67]:** the Developer page (+1000 crowns, shards and stones, unlock all Eidolons) is listed for every player.
  `DEV_PAGE` is the owner's switch; it must be off before the store.
- **ART 1 [64]:** the tutorial cards' words crowd their boxes ("Trait perks · not yet met / Your first army beaten" wraps over three
  lines).

## Features with no obvious home

- **The Relic Altar:** behind "View heroes" on the Recruit tab, or deep in the Castle's Reliquary.
- **Hester's Stall:** marked on the Heroes tab, which has no stall. Its doors are the Castle's Shop and the Recruit's Shop.
- **The Gloaming Dealer:** his only trigger is in the hidden Calamity.
- **The Last Stand and the Calamity:** painted on the overlook and named in the Hall's text, the Dealer's text and the Rift Caches' source,
  but hidden.
- **Rift ores and Rift Caches:** earned on army pages and spent on the awakening panel. No screen lists what you hold, or says what they
  are for, outside the hero's Awakening rows.
- **Remedies:** sold under "Tomes" and carried into runs without a word.
- **The "View heroes" Summoning Sanctum** [07]: a second, older Recruit page.
- **The Hall of Heroes:** reached only by its label on the Castle map.
- **The War Room's beaten armies:** off screen when it opens.

## Features with two homes

| Feature | Home 1 | Home 2 |
|---|---|---|
| Hester's Stall | Castle › Shop (Books tab) | Recruit › Shop (Chests tab); and its mark on the Heroes tab |
| Relic Altar | Recruit › View heroes | Castle › Reliquary › Open |
| Summoning with stones | Recruit tab | Recruit › View heroes (second page) |
| A hero list | Hero Field | View heroes' "Hero collection"; Codex › Heroes |
| The War Council | Camp's "enemy below" plate (Save company) | War Room › Prepare Battle (March) |
| The ruler and Decree | Spells tab | Settings › Ruler and Duchess |
| Credits | Settings › Credits | Settings › About › Credits |
| The quest board | Camp's quest plate | The war table's bundle |
| The Spells tab | the tab | the king's portrait in the top bar |

## The currencies

| Currency | Earned (as the screens show it) | Spent | Do the screens say so? |
|---|---|---|---|
| **Crowns** | waves and army clears (Tiers: "First clear 1178 · Replay 178"), stars, quests, achievements, codex rewards, Hall trait sets, chests | castle buildings; everything at Hester's (chests, books, relic shards, tomes, remedies); the Dealer | Mostly. Every cost shows its sum. Price tags at Hester's show a number with no crown. |
| **Summoning stones** | chests (Hester sells them for crowns), achievements, codex rewards, quests, daily and trial chests, an army's Legendary first clear, Hall sets | the Recruit tab (1 or 10); the Relic Altar | Yes on the Recruit tab. The Altar is hard to find, and nothing ties "buy a chest" to "stones". |
| **Hero shards** | summoning (99% a shard); "View heroes" names the nearest to joining | taken automatically as ranks; awakening | Yes: the Odds card, the hero sheet ("x/y shards to rank N") and the statue card are the clearest in the game. |
| **Relic shards** | chests, army stars, first clears, the Relic Altar, Hester's Relics tab, the Reliquary's bonus | a relic's unlock and ranks (I to V) | Partly: the Relics advice card says it once. The shards held are shown only in the Reliquary, which takes three or four taps. |
| **Rift ores** (Mossjade, Hearthsalt…) | an army's boss waves and first clears (Tiers & rewards), some chests (the Last Stand's and Calamity's are hidden) | awakening (the hero's Awakening rows) | No: the Tiers page names them without a purpose, and no pouch lists them. |
| **Rift Caches** | a cleared Calamity (hidden), a first Mythic clear | opened on an awakening panel | No: not seen on any screen in this save. |
| **XP tomes** | chests; Hester's Tomes tab | a hero's sheet | Partly: the chests say "a small XP tome". Where to use one is not shown off the hero's page. |
| **Skill books** | Hester's Books tab; rare ones in chests | a hero's Skills, "Read a book" | Yes: both ends say where the other is. |
| **Remedies** | Hester's Tomes tab | carried into runs automatically | No. |
| **Hester's standing** | crowns spent at her stall | opens her dearer stock | Yes (her header). |
| **King XP and points** | fights | the Spells tree; the Mage Tower gates some nodes | Mostly. The "⌂" glyph is the gap. |
| **Hero XP and talent points** | fights; tomes | the talent tree ("Auto: spend 3 points") | Yes. |
| **Gold** | in a run only; the Treasury raises the start | Hire, in a run | Yes on the Treasury card; it is the fight's own. |
| **War Trophies, Spoils** | (Nemesis War, off) | (off) | Not shown anywhere now: correct while the War is off. |

## The ten changes that would most improve how the game hangs together

1. **Settle the hidden modes' leftovers.** While the Last Stand and the Calamity stay hidden:
   - take the watchtower and the citadel out of the overlook, or mark them "coming back";
   - give the Gloaming Dealer and the Rift Caches a trigger that exists (an army's boss, a Mythic clear);
   - take "but the Calamity's" off the Hall of Heroes.
2. **Sweep the dead words in one pass:**
   - "gear" in Start over, the save code and Awakening ("legendary gear");
   - "nemesis" in the Credits;
   - "Keeper of the tavern";
   - the About page's "pixel-art packs";
   - the Boon Hoarder achievement (hide it while events are off, as the modes' achievements are);
   - "The The Labyrinth".
3. **Give Hester one home and one mark.** Put her coin and the Dealer's mark on the Castle tab, where her stall is. Have the Recruit's
   Shop open her Chests tab with the same header, as it does, but name it "Hester's Stall" so the player knows it is the same shop.
4. **Give the Relic Altar one home, and retire the second summoning page.**
   - Put the Altar in the Reliquary, plus a short "Relic Altar" button on the Recruit tab beside Odds and Pacts.
   - Fold "View heroes" [07] into the Hero Field (its "nearest to joining" is the statues' job already) and remove its second set of
     stone buttons.
5. **Name the castle's buildings on the map and keep their taps.** Show each building's name over its "1/7", and stop strolling heroes
   from taking a tap meant for a building. Rename "Hall of Legends" or the "Hall of Heroes" so two halls are not confused. Say "Upgrade to
   level 2" on a standing building's button, not "Build".
6. **Make the Daily open like the Trial.** Open a standard ornate card with Close and Fight! first; build the deploy screen only after
   Fight! Do not stack advice cards over it.
7. **One name for the trait rule.** "Bonds of battle", "Trait perks" and "Lines" are one thing: pick one (say "Trait perks"), use it on the
   Council, the advice card and the deploy, and replace "7 building" with "7 part-way".
8. **Let each Codex tab open on its own entries.** Move the two reward ladders to their own row or tab, or fold them to one line with the
   Claim button.
9. **Trim the hero's Overview to what the fight uses.** Show Health, Attack, Armour, crit and skill first. Put the tabletop sheet (STR to
   CHA, AC, DC, Proficiency, Initiative, Saves) behind "Details". Say what the Rift ores are for wherever they are shown, and list the ores
   held on the Awakening rows.
10. **One look for every menu:**
    - Bring the Settings pages, the Daily card, the Trophy wall, the Pact Gallery and the Ledger onto the ornate menu, with the Back in
      one place.
    - Replace the stand-in art: the Dealer's figure, the talent icons, the pixel draw card, the pixel Codex portraits, the grey books and
      the grey achievement medals.
    - Turn off `DEV_PAGE` before the store.

## What ran

- `npm run web` (0.742.0 · fad602cf).
- The walk's routes at 393x852: 72 numbered shots in `docs/samples/new-player-2/`.
- No page errors were reported by the walk (`pageerror`) on any route.
- Two first tries missed their target, and both screens were reached by another route:
  - The Hall of Heroes' label is drawn on the map's canvas, not a button; it was reached by a tap at its place.
  - "Prepare Battle" is on the army page's Overview, not on Tiers & rewards.
- No game code changed, so no typecheck or tests were run for this review.
