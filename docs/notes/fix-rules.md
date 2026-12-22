# FIX-RULES: the rules the words promised

The second pass after FIX-WORDS (`docs/notes/fix-words.md`). That pass changed words only and listed the places where the code
looked like the bug; the director decided each, and this pass carries the decisions out in code. Every change has a test; anything
that moves a fight's numbers is given before and after.

## What changed, in short

| Decision | What was done | Moves a fight? |
| --- | --- | --- |
| 1. Talents' `pow` is added to the tune | Behaviour kept. All 115 "hits N% harder" lines are built from the code (`powShare`, `powWords`), "(at skill level 1)" | No |
| 2. Whole-field spells' passives with "the tapped tile" | Each of the nine picks its own place from the board (the fullest knot of heroes or foes, the fullest column or row, the hardest hitter, the emptiest meter), no draw; Rally to Me 60% to 45% | Yes, those nine passives |
| 2b. The smaller four | Gravity Well's Enhancement reaches a tile further; Smite's stuns 1 s (it froze); Constrict squeezes its lance; Shed Skin has its own constant | Yes, the first three |
| 3. The tier line | Left as FIX-WORDS left it | No |
| 4. The Watchtower, Last Rites | Unchanged; two options each for the owner, below | No |
| 5. The Bestiary's 100% | Counts only foes some battle fields (`canBeMet`, `countedEntries` in `codex.ts`): an army's waves, an Eidolon's trial, a quest battle. The Skeleton Archer keeps its entry, uncounted. A save that met it keeps its count, never over the total | No |
| 6a. Yokai I's slip | Only Yokai heroes dodge | Yes: Yokai I 68.0% to 61.0% |
| 6b. Holy II's 0.002 | Left: the note says hallowed ground was cut on purpose | No |
| 6c. The Bell Warden's two talents on one id | Ringing Retort is `tl_bellWarden_ringing`; saves hold node ids, so nothing is rewritten, and it is tested | Yes, for a Bell Warden with node 3b or 6b |
| 6d. The five duo effects | Four are read by the fight; the Lightning Mage's reach had no meaning and its words went; the Knight's rally was undone twice (he ended at 80% attack) | Yes, those duos |
| 7. Quest riders | Read the whole clear (`clearLog.ts`); flawless fails on a life in any wave; Knocking Cellar needs its 80 a day; `keysLast` counts any boss | No fight; quests' counting |
| 7b. "No one fell" | Fails when a life raised a hero (`ratingOf` in `stars.ts`) | No fight; the wave star |
| 8. The Castle's shut card, Gear found, the Reliquary's scene, the Chalice | "Opens after your first battle"; the row shows only for an old run's gear; the scene rewritten; lives whole, +1 +2 +2 +3 +3 (nearest) | The Chalice at ranks II and IV, in words only (a fight already took the half as a whole) |
| Also | A weakening with its own share ends by what it laid (Askel's foes stayed at 78.6% attack); Frontier I keeps ice's quick step | Yes |
| 9. Docs | `trait-perks.md`, `eidolon-riders.md`, `spell-passives.md`, `quest-possible.md` corrected | No |

## The retune the fixes needed

The Yokai's slip and the weakening's end moved the heroes' table (`test/hero-balance*.test.ts`, each hero within 6 points of the
roster's average): the Gorgon went from -5.6 to -7.0 and the Falconer from +5.8 to +6.4 at level 5, and at level 30 the Shambler
from +5.9 to +6.4. The test says to retune, not to loosen it, so three numbers moved, the smallest that bring each back:

| Hero | Number | Before | After | Table before the fixes | After the fixes | After the retune |
| --- | --- | --- | --- | --- | --- | --- |
| Gorgon | base health (`units.ts`) | 205 | 226 | -5.6 | -7.0 | inside the band (the test passes; -6.0 at 216) |
| Falconer | base health (`units.ts`) | 174 | 168 | +5.8 | +6.4 | +5.7 |
| Shambler | ultimate's fill rate (`ultimates.ts` `TUNE`) | 1.04 | 0.97 | +5.9 (level 30) | +6.4 | inside the band (the test passes) |

Other movers at level 5, all inside the band: the Bell Warden -2.0 to -3.9, Karasu 0.1 to -1.5, Kitsune 1.3 to -0.1, Yamabushi -1.7
to -2.4. The roster's average went from 58.2% to 57.9%.

The recorded fights (`test/fixtures/ailment-logs.json`, `spells-identity.json`) passed with every rule fix in place, since they are
played with the perks off, and moved only with these three numbers: every scenario with one of the three heroes in it was recorded
again from the tests' own output, as the tests' heads say.

## For the owner: two options each

Taken from the quests worker's report, below in full.

- **The Watchtower** (levels 1 and 2 buy nothing since PARTY-LINE 2). A: put the march-orders button back on the War Council (about
  half a day; it undoes the owner's PARTY-LINE 2 call). B: retire it as the Smithy was, its crowns paid back once on load (about a
  day, a save migration). Recommended: B.
- **Last Rites** (spent with no effect while a run has lives). A: fire only when the lives are gone (an hour or two; little worth).
  B: make it one free rising an army run (about one life more in ten; wants the ten-lives measure). Recommended: B, if a small
  lift is welcome.

## Still open

- Two readers still take the Chapel for the spellbook: `tellSlots` / `slotWaiting` leave a new spell slot empty only if the Chapel
  stands, and the `'spellbook'` quest need hides `smokeTheBees` until then. Pointing both at the Mage Tower changes who has slots
  filled and when that quest shows, so it is left for a decision.
- Focused Cry is still the weakest of its three, as before the fix: it has no number of its own to raise.
- Fissure is held by its test only: the measuring bot never casts Earthquake.
- By the corrected measure (the tool's "no perk" switch did not gate `traitEffects`; fixed) Yokai III (+27.3) and Holy III (+23.3)
  sit over the note's +20 line, and the Marksman, Guardian, Trickster and Vampire rows of `trait-perks.md` were measured with the
  old fault and not measured again. None was retuned.
- A talent's share is said "at skill level 1" and for the hero's own kit; a book's skill in that slot has another share.
- The phantasm's 25% dodge (the Yokai duo) is a new number, set equal to the shroud's.
- A run under way at the update has no record of its earlier waves, so its clear is judged by its last wave, as before; the next run
  is held to the whole clear. There is no sign on a paper that a clear has been spoilt (it would be new UI).
- `CLAUDE.md`'s SPELL-SLOTS line is not edited; the corrected line is in the spells section below.

## Ran

`npm run typecheck` clean; `npm run web` built; `npm test` whole (3,953 tests) after the merge of main (0.793.0): the two hero-balance
tests failed, were retuned as above and pass; the three recorded-fight tests then moved, were recorded again and pass. Each worker
also ran every test file touching its change (257, 198, 969 and 866 tests, all passing). Not run: the phone-size screen checks (the
only page changes are words on the Castle's cards).


## Area: talents

### 1. Talent `pow` (behaviour kept; the words made true and built from the code)
- What the code does (unchanged): `abilities.ts:powered` casts a skill at `tune + pow` (`heroKits.ts:fire` passes `tune - 1`), so a node's `pow`
  is worth `pow / tune` of the skill, a different share for each skill; an ultimate gains `pow / tuned.power`.
- What the words do now: every `pow` node's text carries `{pow}` (and `{pow:ult}` for an ultimate) instead of a written number.
  `talents.ts:powShare` / `powWords` fill it from the hero's own kit (`HERO_KITS()`, the slot of the skill `DEEP_KITS` names; `KITS[kind].ultimate.tuned.power`)
  on first reading (a getter on the node's `text`, since the kits are built after `talents.ts` loads). A retune of a skill now moves the words with it.
- The number is right at skill level 1 only (a skill's levels multiply its tune by up to 1.3, `skillLevels.ts`), so the words say so: every such
  line ends its number with "(at skill level 1)" (`POW_NOTE`).
- 115 nodes: 43 hand-written lines in `talents.ts` (the Mythics' one line is five nodes) and the deep templates in `talentsDeep.ts` (`deepen` pow,
  Arcane Surge, Spellstorm, Rain of Ruin, Everlasting Light; the `plain` heroes' +15% is in the node's `pow`, so the old regex that added 15 to the
  printed number is gone).
- Examples, before then after: "Iaido cuts a third deeper." -> "Iaido cuts 87% deeper (at skill level 1)."; "Falcon Stoop hits 40% harder." ->
  "...800% harder (at skill level 1)."; "Tectonic Shove hits 40% harder." -> "...15% harder..."; "Healing Mist heals half as much again." ->
  "...472% more..."; "Gust of Wind and Tempest hit a fifth harder." -> "Gust of Wind hits 46% harder (at skill level 1), and Tempest 6% harder.";
  "Iaido is 40% stronger still." -> "Iaido is a further 100% stronger (at skill level 1)."; Mythics stay 30% and 40% (tune 1).
- No fight number changes. For the director: the true numbers show how uneven the nodes are (15% to 800% for the same 0.4). That is balance, not words.
- For fix-ui: these lines are about 18 characters longer; the longest are the deep rows "The skill makes one more of what it makes and is 365%
  stronger (at skill level 1), and +15% pool refill." (about 122) and Everlasting Light (about 105).

### 2. Bell Warden: two talents, one ability id
- Was: tier 3 "Ringing Retort" (`tl_bellWarden_retort`, every 3rd blow dealt stuns 0.8s) and the bulwark deep row's "Retaliation" (`id('retort')`, the
  same id; every 3rd blow taken answered with 80% of attack). The later one overwrote `TALENT_ABILITIES`, so node 3b ran Retaliation; with 3b and 6b
  both, the counter was listed twice and shared one count (about two answers in every three blows taken).
- Now: 3b's ability is `tl_bellWarden_ringing` (`talents.ts`); the deep row keeps `tl_bellWarden_retort`. Fight numbers: a Bell Warden with 3b stuns
  the foe 0.8s on every 3rd blow he lands (was: a counter of 80% attack on every 3rd blow taken, when the foe stood beside him); with 6b,
  one counter each 3rd blow taken (unchanged alone; with 3b too it no longer doubles).
- Old saves: a save keeps node ids only (`Meta.talents[kind].picks`, e.g. `bellWarden:3b`), never ability ids, and battles are not saved. So nothing
  in a save needs rewriting: each node bought now runs its own ability, no pick is dropped, no point moves. The test loads the three old shapes
  (3b alone, 6b alone, both) through `readTalents`, compares picks, points spent and free against a fresh save that learns the same nodes, checks the
  abilities each ends with, and loads a second time for the same result.
- The skip is removed from `test/fix-words-talents.test.ts`; a new test holds that no ability id sits on two nodes in any tree.

### 3. The duos (`duoCombos.ts`)
| effect | what I did | numbers (before: nothing) |
| --- | --- | --- |
| Samurai `bleedHits` ("blades inflict bleeding") | made the fight read it: `duoBlow` (called from `battle.ts` where a blow reaches) | his next 4 blows (6 harmonic) lay a bleed of 25% of his attack a second for 3s, where the foe has no burn or bleed (`DUO_FX.BLEED`, `BLEED_MS`) |
| Kunoichi `shadowShroudUntil` ("shadow shroud") | read it: `duoCrit` in `abilities.ts:critOf`, `duoDodge` in `blow.ts:dodgeShareOf` (the numbers the code's own comment gave) | +30% crit chance and +25% dodge for 6s (8s harmonic) |
| Rifle Bot / Siege Bot `splashShots` ("explosive splash rounds") | read it: `duoBlow` | each one's next 3 shots (6 harmonic) deal half the blow to the foes beside the target |
| Kitsune / Karasu `bonusDodgeUntil` ("evasive phantasm dodging") | read it: `duoDodge` | +25% dodge for 5s (8s harmonic); the number is mine (the code named none), set equal to the shroud's |
| Lightning Mage `tempReach` ("bonus height reach") | removed the write and the words | it had no end and no clear meaning (+2 for good each time); the line now says what runs: "Lightning Mage regains some of her pool and her lightning strikes the toughest foes." |
| Knight `rallyUntil` | a real bug, fixed: the line is removed, the banner alone is the rally | before: +25% attack for 8s (10s), then the banner's end and the king's Rally's end (`spells.ts`, `/ RALLY_MULT`) each took 1.25 off, leaving him at 80% of his attack for the rest of the fight; now he ends at 100% |
- Determinism: nothing new is drawn where no duo has fired (`duoBlow`, `duoDodge`, `duoCrit` return at once without the duo's fields). In a fight
  where a duo fired, the bleed goes through `setDot` (its save, as every bleed) and the shroud's crit chance is rolled on the skill stream as any
  crit chance is; those fights already differed from the moment the duo fired.
- `kits/effects.ts` still declares `tempReach` (unused now); I left that file alone.

### Measurements
None beyond the tests: no balance tool was run. The duos fire only when two partners' ultimates land within 3s, and the Bell Warden change is one
node of one hero; I did not measure win rates. `pow` changes no fight.

### Tests
- Added `test/fix-rules-talents.test.ts` (9 tests): all 115 `pow` nodes say `round(pow / tune)`% with the note, and no other "N% harder/stronger/
  deeper/more" stands in them; `powered` casts at tune + pow (a spy skill); unique ability ids and the two Bell Warden abilities; the old-save shapes;
  each duo effect (bleed count and size, shroud crit and dodge and their end, splash size and count, phantasm, the Knight's `rallyUntil`, no reach).
- Updated `test/fix-words-talents.test.ts`: the Bell Warden skip removed.
- Ran (out dir `out/test-talents2`, then removed): fix-rules-talents, fix-words-talents, talents, talent-auto, talentGlyph, talent-arrows, awaken,
  combos, hero-live-stats, hero-rise, stats-power, stats-saves, stats-blow, synergy-lines, abilities, battle, sim-001, hero-kits, hero-kits-all,
  more-heroes, mythic-heroes, mythics-finish, traits, legacy, ui-standard: 257 tests, 257 pass. No pinned fight changed. `npx tsc --noEmit`: clean.
- Not run: `npm run web`, the phone-size checks, any balance sweep.

### Could not do / open
- The share shown is for the hero's own kit at skill level 1; a hero with a book's skill in the slot, or a levelled skill, gets a different share
  (the note covers the level; nothing covers books).
- The phantasm's 25% dodge is a number I chose; say if you want another.

## Area: spells

### 1. The nine whole-field passives that spoke of "the tapped tile"

**What the code did.** A spell with `target: 'all'` is never aimed: the page's `castAll` (and the bot) hand `castSpell` the tile (0, 0), the
foes' far corner. Nine passives read that tile as if it had been tapped, so they worked on the corner: no hero within two tiles of it, column
0, row 0, "the hero nearest the corner".

**What it does now** (`src/sim/spellPassiveFx.ts` `passiveCast`; two new helpers there, `heartOf` and `fullest`; one new number `PV.knot` = 2).
Each chooses its own place from the board, by position with a fixed tie-break; no stream is drawn, the tile handed in is ignored.

| Passive | Its place now | Tie-break | New words |
|---|---|---|---|
| Rally to Me (rally I) | the hero with the most heroes within two tiles (`heartOf(heroes)`), and every hero within two tiles of it | lowest id | Only the hero with the most heroes round it and those within two tiles of it, but 45% harder |
| Rolling Rally (rally III) | the hero who strikes hardest (`atkOf`) | lowest id | 40% harder for 4s on your hardest-hitting hero, passing to whoever lands a killing blow and renewing each time |
| Focused Cry (warcry I) | the hero whose meter is emptiest | lowest id | Only the hero whose meter is emptiest, but it is filled |
| Fissure (quake I) | the column holding the most foes (`fullest(foes, 'u')`) | lowest column | Only the column with the most foes in it, heavier, and the ground stays cracked for 6s, slowing the foes on it |
| Sun Aura (radiance II) | the hero with the most heroes within two tiles | lowest id | On the hero with the most heroes round it, going with it: heroes within two tiles regain 10% a second for 6s |
| Zero Point (absoluteZero I) | the foe with the most foes within two tiles, and the foes within two of it | lowest id | Only the foe with the most foes round it and those within two tiles of it, frozen 6s |
| Thunder Step (thunderclap I) | the hero with the most foes beside it | lowest id | Only the foes beside the hero with the most foes beside it, stunned 2.5s |
| Spray Line (seaSpray III) | the row holding the most heroes (`fullest(heroes, 'v')`) | the row nearest the foes | Only the heroes on the row that holds the most of them, but 40% and hasted 5s |
| Eye Centred (eyeOfStorm I) | as Zero Point | lowest id | Only the foe with the most foes round it and those within two tiles of it, each struck twice |

**Measured** with `node tools/king-first/passive-rate.mjs undead 18 12 <the eight spells>` (the note's own setting: the Undead Legion at
level 18; same 12 seeds before and after; each cell mean waves won and runs cleared; raw output in
`pr-before18.txt` and `pr-after18.txt`). The passive changed is in bold; its two siblings beside it. A run with no spell at all: 10.5w 8%.

Good player (1.5 s, four casts a wave):

| Spell | none | I | II | III |
|---|---|---|---|---|
| Rally, before | 10.6w 17% | **Rally to Me 10.5w 8%** | Last Stand 11.1w 8% | **Rolling 10.5w 8%** |
| Rally, after (at 60%) | 10.6w 17% | **11.1w 8%** | 11.1w 8% | **10.6w 17%** |
| Battle Cry, before | 11.1w 8% | **Focused 10.5w 8%** | Fearsome 11.1w 8% | Echoing 12.1w 50% |
| Battle Cry, after | 11.1w 8% | **10.4w 0%** | 11.1w 8% | 12.1w 50% |
| Earthquake, before and after | 10.5w 8% | **Fissure 10.5w 8%** | 10.5w 8% | 10.5w 8% |
| Radiance, before | 10.6w 17% | Nova 10.5w 8% | **Sun Aura 10.6w 17%** | Blinding 10.0w 17% |
| Radiance, after | 10.6w 17% | 10.5w 8% | **10.5w 8%** | 10.0w 17% |
| Absolute Zero, before | 11.2w 8% | **Zero Point 10.5w 8%** | Hard Freeze 9.9w 0% | Toll 11.1w 0% |
| Absolute Zero, after | 11.2w 8% | **10.7w 17%** | 9.9w 0% | 11.1w 0% |
| Thunderclap, before | 10.0w 8% | **Thunder Step 9.9w 8%** | Rolling Thunder 10.4w 0% | Delayed 9.3w 0% |
| Thunderclap, after | 10.0w 8% | **10.5w 8%** | 10.4w 0% | 9.3w 0% |
| Sea Spray, before | 10.6w 17% | Riptide 11.2w 17% | Salt Spray 11.1w 8% | **Spray Line 10.5w 8%** |
| Sea Spray, after | 10.6w 17% | 11.2w 17% | 11.1w 8% | **10.6w 17%** |
| Eye of the Storm, before | 9.9w 0% | **Eye Centred 10.5w 8%** | Storm Cage 11.8w 17% | Follows 11.1w 0% |
| Eye of the Storm, after | 9.9w 0% | **10.7w 17%** | 11.8w 17% | 11.1w 0% |

Casual player (4 s, two casts):

| Spell | none | I | II | III |
|---|---|---|---|---|
| Rally, before | 10.5w 8% | **10.5w 8%** | 11.0w 0% | **9.9w 8%** |
| Rally, after (at 60%) | 10.5w 8% | **11.8w 25%** | 11.0w 0% | **10.0w 17%** |
| Battle Cry, before and after | 11.7w 8% | **11.0w 0%** | 11.8w 17% | 11.8w 17% |
| Earthquake, before and after | 10.5w 8% | **10.5w 8%** | 10.5w 8% | 10.5w 8% |
| Radiance, before | 10.6w 17% | 10.5w 8% | **10.6w 17%** | 10.6w 17% |
| Radiance, after | 10.6w 17% | 10.5w 8% | **10.5w 8%** | 10.6w 17% |
| Absolute Zero, before | 11.0w 0% | **10.5w 8%** | 10.5w 0% | 10.7w 17% |
| Absolute Zero, after | 11.0w 0% | **10.5w 0%** | 10.5w 0% | 10.7w 17% |
| Thunderclap, before and after | 11.1w 8% | **10.0w 8%** | 10.0w 8% | 10.6w 8% |
| Sea Spray, before and after | 10.5w 8% | 10.5w 8% | 10.5w 8% | **10.5w 8%** |
| Eye of the Storm, before | 10.1w 17% | **10.5w 8%** | 10.1w 17% | 11.2w 8% |
| Eye of the Storm, after | 10.1w 17% | **11.2w 8%** | 10.1w 17% | 11.2w 8% |

**Tuned: Rally to Me only.** At its written 60% it came out ahead of both siblings once it worked (five heroes stand close, so the knot is
most of the party at 60% against Rally's 25% on all). Measured again on 36 seeds (`pr-rally36.txt`, `pr-rally36b.txt`):

| 36 seeds | none | Rally to Me | Last Stand Rally | Rolling Rally |
|---|---|---|---|---|
| good, at 60% | 9.0w 11% | 10.4w 8% | 9.6w 8% | 9.0w 8% |
| casual, at 60% | 8.8w 3% | 10.0w 14% | 8.3w 0% | 8.4w 8% |
| good, at 45% | 9.0w 11% | 10.0w 8% | 9.6w 8% | 9.0w 8% |
| casual, at 45% | 8.8w 3% | 9.2w 11% | 8.3w 0% | 8.4w 8% |

`PV.rallyToMe` 1.6 -> 1.45, the words "60% harder" -> "45% harder": now within a wave of both siblings for both players. Nothing else was
tuned: the other eight sit within about a wave of their siblings and none is ahead.

**Read these numbers with care.** Twelve seeds at 8% cleared is one run in twelve, so the cleared column moves by chance (the tool's "more
than a try ahead" flag fires on 8% against 17% before and after alike); the waves column is the steadier one. The chooser never casts
Earthquake in these runs (the note already says so), so Fissure is not measured at all and is held by its test alone. Focused Cry is about
0.7 of a wave behind Fearsome Cry and well behind Echoing Cry, exactly as it was before the fix: it has no number of its own to raise (it
fills a meter), and Echoing Cry's lead is not one of the nine, so I left both and report it.

### 2. The smaller four

- **Gravity Well's Enhancement** (`spells.ts` `castSpell` 'gravityWell', new `WELL_TOP` = 3). It dragged `min(3, distance)` on foes at most
  two tiles off: a no-op. Now the Enhancement makes the well reach foes three tiles off (drag still to the middle). Collapse (gravityWell
  III) the same (`spellPassiveFx.ts`). Words: "they are dragged a tile further" -> "it reaches foes a tile further off". The aim follows:
  `spellAimRules.ts` `aimHits` marks foes within 3 with the Enhancement, and `render/fxPlace.ts` `spellTiles` lights the well's true tiles
  (a diamond of two steps, three with the Enhancement; it lit a 5x5 square, corners the cast never touched).
- **Smite's Enhancement** (`castSpell` 'smite'): `freezeFor(1000)` -> `stunFor(1000)`. Before: frozen 1s, so also 30% more from every blow
  for that second, and iced. Now a plain 1s stun, as "the bolt also stuns for 1s" says.
- **Constrict** (snare III, `doLater` 'squeeze'): read the 3x3 round the tapped tile; now the snare's own lance of four tiles
  (`foesIn(..., 'snare')`). Foes held on the lance's two far tiles are now squeezed (25 a second for 3s, as the near two were).
- **Shed Skin** (viperStrike III, `passiveHooks.fell`): paid `PV.chargeBack - 1` (Shield Charge's knock-back) capped at a literal 10. Now
  its own `PV.shedBack` = 2 (two mana in all, less the Basic's own `BASIC_MANA`), capped at `MANA_MAX`. Same value: no fight changes.

### 3. Docs
`docs/design/spell-passives.md`: the 29 passive lines changed in either pass now match the game's words (the nine above, Rally to Me at
45%, and the first pass's corrections: Shatter Guard 60%, Iron Formation, Fissure, Iron Statue, Split Meteor, Pillar of Fire, Judgement,
Martyr's Light, Shatter Field, Ice Bloom, Crevasse, Frozen River, Static Ward, Binding Lash, the three poison clouds, Venom Mantle, Harvest,
Homing Star, Shield Charge, Rolling Rally).

Draft line for CLAUDE.md's SPELL-SLOTS entry (not edited):

> - `src/sim/kingTree.ts` (`KING_SLOTS`): the king carries three battle slots into a fight, all open from the start (KING-FIRST 3b; filled and swapped on the King page, `kingCastList`). SPELL-SLOTS's slots by army stars (`src/sim/spellSlots.ts`: `SLOT_STARS`, `spellSlots`, `tellSlots`) no longer gate anything a player casts: the file is kept only for what still reads it, the old loadout's fitting on load (`fitSchool` in `main.ts`, `Meta.slotsTold` in `meta.ts`), the old spellbook view (`src/spellbook.ts`, no longer shown) and the "A second spell slot" tutorial's trigger (`tutorialRules.ts`, whose words are stale); no slot's opening is told any more (`docs/notes/spell-slots.md`).

### Tests
- Added `test/fix-rules-spells.test.ts` (13 tests): no whole-field passive speaks of a tapped tile; each of the nine cast at (0, 0), as the
  page casts it, lands where its words say (the knot and not the hero apart; the hardest hitter; the emptiest meter; the fullest column and
  the lower of equals; the knot of foes and not the one in the corner; the most beset hero; the fullest row and the nearer of equals);
  Gravity Well's reach with and without its Enhancement in the cast, the aim and the tiles lit; Smite's stun with no freeze; Constrict at the
  lance's far tile; Shed Skin's mana.
- Updated `test/fix-words-spells.test.ts`: Shed Skin now held to `PV.shedBack` (it pinned the borrowed constant). Rally to Me's share is read
  from `PV.rallyToMe`, so it followed the tune by itself.
- No recorded-fight pin moved (`spells-identity` passes unchanged: the recordings cast no passive, no Enhanced Smite or Gravity Well).
- Ran, out dir `out/test-spells2`: fix-rules-spells, fix-words-spells, decree-explain, king-first-1/3/5/6/9/10/11, king-spells-b1/b3/b4,
  owner-list-c, spell-aim, spells, spells-more, spells-identity, auto-cast, spell-fx, fx-place, blender-fx, painted-fields: 198 tests, 198
  pass. `npx tsc --noEmit`: clean at the end (errors seen midway were in other workers' files, mid-edit).

### Old saves and runs under way
Nothing saved changes shape: no new save field, no key renamed; a save's chosen passives and Enhancements are read as before. A fight is
not saved mid-wave, so no run under way holds state these rules read. A fight replayed from an old log that cast one of these passives, an
Enhanced Smite or an Enhanced Gravity Well will play by the corrected rule.

### Could not do / left
- Fissure cannot be measured with the tool (the bot does not cast Earthquake); its test holds it.
- Focused Cry stays the weakest of its three, as before; raising it needs a design call (it has no number).
- The measurements were 12 seeds (36 for Rally): enough to see none of the nine is far out, not enough to rank them finely.
- Not touched, still stale and in other files: `src/tutorialRules.ts:126` and `src/tips.ts:30`, `:37` (spell slots by stars).
- The page's preview for a whole-field spell still lights the whole board whatever its passive (it shows no passive's own place).

## Area: traits

### (1) Yokai I's slip went to every hero: fixed

- **Did:** the tier's `effects.dodge` 0.08 was summed into `b.traits.dodge`, which `blow.ts` `dodgeShareOf` gave any `to.side === 'hero'`.
- **Does now:** with the perks on, a tier's dodge is filed under its trait (`TraitEffects.dodgeOf`, `traitEffects` in `src/sim/traits.ts`)
  and read by the new `traitDodge(fx, kind)`: only heroes of that trait get it. Callers: `src/sim/blow.ts` `dodgeShareOf`,
  `src/unitInfoRules.ts` (the unit card's dodge). With the perks off (`LEGACY_TIERS`, the recorded fights) the old dodge is still the
  team's, so no recorded fight moves. Tiers II and III carry the same 8%, once.
- **A tool fault found on the way, fixed:** `TRAIT_PERKS.only` (set only by `tools/trait-perks/measure.ts`) gated `perkTiers` but not
  `traitEffects`, so the measure's "no perk" fights still had the old hooks (Yokai dodge and wisps, Marksman reach, Aegis, log, bats).
  That is why the note's table showed Yokai I at +0.0. `reachedEffects` now honours `only`. The game never sets it.
- **Numbers** (`node tools/trait-perks/run.mjs yokai,holy,frontier`, 300 fights a cell, level 1, tool fixed in both columns):

| Tier | stage | none % | on % before | on % after | lift before | lift after |
|---|---|---|---|---|---|---|
| Yokai I Will-o'-Wisps | 7 | 55.0 | 68.0 | 61.0 | +13.0 | +6.0 |
| Yokai II Foxfire Twin | 7 | 48.0 | 74.3 | 71.0 | +26.3 | +23.0 |
| Yokai III Night Parade | 7 | 40.0 | 71.0 | 67.3 | +31.0 | +27.3 |

  (With the tool as it was, before any change: I 40.7/40.7 +0.0, II 37.0/52.3 +15.3, III 54.0/71.0 +17.0 at stages 8, 8, 7.)
  For the director: by the corrected measure Night Parade is over the note's +20 line even after the fix (+27.3), and Yokai I at +6.0 is
  over the first-tier target of +1 to +4 (the wisps). Not retuned: not asked.

### (2) Holy II `HALLOW_HEAL` 0.002: left, it is meant

- The note says the tuning cut it on purpose ("Smaller cuts to ... Holy (Blessing 15%, hallowed ground)"), and the measure agrees: at
  0.002 Holy II reads +13.3 and Holy III +23.3; with 0.01 (1% a second; a scratch copy of the measure, nothing kept) Holy II reads +20.7
  and Holy III +33.7, far past the +20 line. So 0.002 is no slipped decimal. Code unchanged; the words say "0.2% of its health a second"
  (true: aura every 1000 ms, `x.maxHp * 0.002`); the note's table now says so too.

### (3) The other items

- **Weakening undone by the wrong share: fixed.** `weakFor(…, mult)` cut power by `mult`, but its end (`spells.ts` tick) and `cleanse`
  always divided by 0.7. Now a weakening not of the Hex's share keeps it (`Unit.weakMult`, `src/sim/battle.ts`; set in
  `src/sim/ailments.ts` `weakFor`), and both ends divide by `weakMult ?? 0.7` and clear it. Two callers were affected: Askel's 0.55
  (foe was left at 0.55/0.7 = 78.6% attack for the rest of the fight, now 100% after the 10 s) and one king's spell passive at 0.65
  (`spellPassiveFx.ts` `PV.fear`; was left at 92.9%, now 100%). Every 0.7 weakening plays exactly as before. Left alone and stated: a
  foe already weakened takes no second cut, only a longer time.
- **Frontier I and ice: fixed** (plainly unintended: the perk is "not slowed", and it removed a speed-up). `perkFoot` in
  `src/sim/traitPerks.ts` now answers false for `'ice'`, so `GROUND_COST.ice` (-0.5) applies to a Frontier party as to any other. Measure:
  Frontier I/II/III unchanged (69.3 / 39.0 / 70.7 before and after; the hero table's fights have little ice).
- **Arena hazards (left, restated):** boss arenas (`hazards.ts` `ARENA_HAZARDS`) run on their own clocks (rockfall every 9 s, grasp 7 s)
  while the codex tips quote the ordinary fields' `TRAPS.CLOCK` (10 s, 8 s); and arena-only hazards (lava flare, healing spring, stampede,
  timed spikes, a river's current) have no codex entry.

### (4) Marrow Chalice: whole lives

- **Did:** `rankValue` stepped evenly: +1, +1.5, +2, +2.5, +3 lives at ranks I to V; the card read "11.5 lives".
- **Does now:** `rankValue` (`src/sim/keptRelics.ts`) rounds the `lives` key with `Math.round`, the rounding the file and `keptFight.ts`
  use for ranks and health (the half goes up): **+1, +2, +2, +3, +3**. This is also what a fight already did with the half (a raise is
  allowed while `left > 0`, so 11.5 gave 12 raises): no run has fewer lives than it had, and the hearts no longer show a half. The card
  (`keptRule`) and the rank diff read whole lives through the same function. Other relics' numbers untouched (the Inkwell's mana still
  1.5 at rank II).
- **Road words:** `waystoneLines(p, lives = LIVES)` (`src/roadRules.ts`) now builds "Your lives are refilled to ten." / "…to 13." from
  the number passed (`livesMax(run)`). Note: that line is shown nowhere at present (`passedLines`, the only caller in the page, filters
  it out; the card's summary says "lives refilled" with no number), so nothing false was on screen.
- **Old runs:** `run.lives` counts lives spent, so a run under way with the Chalice at rank II or IV simply has its all at 12 or 13
  where it was 11.5 or 12.5. Nothing lost or doubled.
- test/fix-words-boons.test.ts did not pin 11.5 (it builds from `rankValue` at ranks 1, 3, 5): unchanged, passes.

### (5) "No one fell" wave star: fails when a life raised a hero

- **Did:** `ratingOf` (`src/sim/stars.ts`) asked only that every hero be alive at the end, so a hero raised by a life kept the star.
- **Does now:** also asks `!u.lifeRises` (the count `lives.ts` `raise` keeps on the fighter, per fight), the same reading as the quests'
  flawless. Free risings that spend no life (Holy III, the Phoenix Feather, the Chronal Anchor) do not set `lifeRises` and do not cost
  the star. Stars already earned are kept (the meta keeps each stage's best).

### (6) Docs

- docs/notes/trait-perks.md: the ladder table's nine stale rows now read as the code (Echo, Foxfire Twin a fifth, Shield Wall 8%,
  Consecrated Ground 0.2%, Flux 8%, Trailblazers' grounds, Blood Thralls a quarter/40%, Sanctuary within 3 tiles, Spell Sling 5%); the
  tuning line "Spell Sling a tenth" -> 5%; a new section "FIX-RULES" with the fixes, the Holy decision and the table above.
- docs/notes/eidolon-riders.md: its first table already matched `EFFECT` (it was the cards' rider lines that were stale, fixed in pass
  one); added a paragraph on the weakening's end.

### Tests

- Added test/fix-rules-traits.test.ts (8 tests): the Yokai's slip per hero and per trait; the legacy team dodge with perks off; the
  measure's `only`; a weakening's end and cleanse for 0.55 and 0.7; `perkFoot` on ice and the slowing grounds; the Chalice's whole lives,
  card words and `livesMax`; the waystone line at ten and with the Chalice; the star lost to a life's raising.
- Updated pins: test/traits.test.ts:58 and test/trait-perks.test.ts:186 read the Yokai's slip from `traits.dodgeOf.yokai` (was
  `traits.dodge`); test/fix-words-traits.test.ts reads the waystone line's template (was the fixed "ten" string).
- Ran: `npx tsc --noEmit` clean for these files; esbuild + `node --test` in out/test-traits2 over the 81 test files that mention the
  Yokai heroes, Frontier, Askel, `weakFor`, `lifeRises`, `ratingOf`, the Chalice, `waystoneLines`, `perkFoot` or `dodgeShareOf`:
  969 tests, 969 pass, none needing a re-pinned fight.

### Files changed

src/sim/traits.ts, src/sim/traitPerks.ts, src/sim/blow.ts, src/sim/battle.ts (one field), src/sim/ailments.ts, src/sim/spells.ts
(two lines), src/sim/keptRelics.ts, src/sim/stars.ts, src/roadRules.ts, src/unitInfoRules.ts; tests as above; the two notes.

### Could not do / for the lead

- No caller passes `livesMax(run)` to `waystoneLines` yet, because the line is not shown anywhere; if it is ever shown, pass it.
- A run whose spent lives were clamped at exactly 11.5 or 12.5 by a road event with the old Chalice (very unlikely) would read half a
  life left; a fight treats that as one life. Not hardened: `run.ts` is another worker's file this pass.
- The corrected measure shows Yokai III (+27.3) and Holy III (+23.3) over the +20 line; other traits with old hooks (Marksman, Guardian,
  Trickster, Vampire) would also read differently from the note's table if re-measured. Not re-measured (about 2 minutes a tier).

## Area: quests

Nothing here changes a fight: every change is in what a settled fight counts for, in words, or in a record kept beside the run. No
recorded fight or pinned number moved, so there are no before/after fight numbers.

### 1a. A clear's riders are asked of the whole clear

**Was:** `goalGain` for `clearArmy` and `roadStretch` ran `condMet` on the one fight that cleared (the last wave). A hero could fall in
waves 1 to 14 and "Clear X with no hero falling" still counted.

**Now:**
- `src/sim/clearLog.ts` (new): `WaveFacts`, one small entry a wave (stage, hero kinds, flawless, spells cast, ultimates fired, highest
  level fielded, whether the save's best hero fought, weak-to count); `readClearLog` reads a saved one safely; `CLEAR_LOG_MAX` 40.
- `src/sim/run.ts`: `Run.clearLog?`; `catalogueRun` (every run load goes through it) keeps a sane record and drops an odd one.
- `src/sim/quests.ts`: `logWave(run, fight)` writes the settled fight into the record and hands the fight back with `log` on it;
  `wholeMet(cond, fight)` asks the riders of every recorded wave; `goalGain` `clearArmy` / `roadStretch` now need `condMet && wholeMet`.
- `src/sim/modes.ts` `settleRun`: the one call, `logWave(run, questFightOf(...))`. The Eidolon chains' parts (`noteChains`) read the
  same fight, so their clear goals follow the same rule.
- `src/sim/road.ts` `walkOn`: the record ends with the stretch; the next stretch starts its own.

**Riders held to every wave:** `flawless`, `most`, `exactly`, `noSpells`, `spellsOnly`, `noUlts`, `with`, `all`, `only`, `without`,
`levelCap`, `benchBest`, `weak`. **Flawless fails if a life raised a hero in any wave** (the record keeps `questFightOf`'s `flawless`,
which is false for `lifeRises`; a lost fight is recorded too). Riders of one fight stay the last fight's: `quick`, `lowHp`, `ultsIn`,
`stage`, `boss`. `noHeart` and `noHires` were the run's own counts already. A clear with no rider counts exactly as before.

Quests this changes: harvestClear, glassBloom, choirCoda, winterSpring, hardNewsForge, edmundVerdict (Edmund must fight in every
wave now, as its paper says), provThinLine, provIronDiscipline, weddingProcession, mythic-astrax-rite, roadKnowTheEnemy, and any chain
part that is a clear with such a rider.

**Old saves and runs under way (my decision, as asked):**
- The record begins only at a run's first wave. A run saved before the fix has no record and never gets one, so **it is judged by its
  last wave alone, as it always was**. A run at wave 9 when the game updates finishes under the old rule; the next run is held to the
  whole clear. Lenient on purpose: nothing a player had under way is taken away.
- A quest read mid-run is judged by the whole clear when the run has a record (the paper is about the clear, not about when it was read).
- A record that is junk, too long, or does not start at wave 1 is dropped on load and the run falls back to the old rule. No crash path.
- A wave noted twice is kept once (a fall in either telling stands). Pay is unchanged: `handIn` still pays once.
- Only army runs and the Long Road keep a record (the only modes a clear goal counts); the daily and quest battles keep none.

### 1b. A streak with an amount a day

**Was:** `noteQuests` marked the day on any gain, so Knocking Cellar ("Fell 80 foes in the daily challenge, 3 days running") needed one
foe a day. **Now** (`quests.ts` `noteQuests`, `QuestActive.dayOn` / `dayGot`): when a streak's goal count is more than 1, the day's
gains are summed and the day joins the streak only when the amount is met; a new day starts from nothing; the partial day is saved and
read back safely (`readQuests`), and cleared with the other counts.

Data: three "daily, n days running" quests had the streak length in the goal's count too (`provDrillEveryMorning` 5, `musterDaily` 3,
`freshBreadAgain` 2). Under the new rule that would ask five dailies in a day, so their goals are now `n: 1` (the streak is unchanged;
`needOf` reads the streak, so progress and the papers read the same). Knocking Cellar is the only streak asking more than one a day.

Old saves: a streak's days already won are kept (progress is the day count). Not done: the paper shows no "50 of 80 today" line
(the progress line is the days); say if you want one.

### 1c. keysLast (The Chain of Eleven)

**Decision: the code now counts what the paper says.** The paper ("Fell 4 bosses of any army on Hard, with no ultimate fired") and the
gaoler ("a boss I cannot name ... Fell four bosses on Hard") agree; the goal's list of seven bosses had no reason I could find in code,
notes or the audit. Goal is now `{ bossDown, n: 4, mode: 'army', tier: 1, noUlts: true }` (`questData/campaigns1.ts`). Mid-bosses
count, as on every other "boss" paper. An old save's count is kept; its next boss can be any.

### 2. The Castle's shut card (`src/home.ts` `drawCastle`)

It is shown only while `castleUp(m)` is false: before the guided first run is over (and under 6 stars, which is always true then). So
it can only be seen on a brand-new save's Castle tab. It said "Opens at 6 stars · n/6 stars / Win stars on the armies to open the
gate." Now: "The castle is shut / Opens after your first battle / Fight your first battle and the gate opens." (the same words
`gateWords` and `siteOffer` use). Unused `opensAt` import removed.

### 3. The Reliquary's build scene (`src/sim/sceneFamilies.ts`, site `armoury` kept)

name "Reliquary"; title "The Glass Sealed"; cap "Reliquary built"; the builders' lines retold for relics behind dragonfire glass,
same three beats and length (the roof quarrel kept, the slate now falls "upon the glass"; the joke is the labels locked inside the
cases). `docs/lines/new-lines.json` updated to match (`test/new-lines.test.ts` holds them together: passes) and the title in
`docs/notes/cine-painted.md`'s table. `docs/lines/gemini-lines.json` still has the old lines (the writer's raw file; no test reads it).

### 4. The Chapel

**What level 1 gives today** (every reader of `spellsOpen` / `chapelBuilt` / `chapelLevel`):
- Nothing in a fight. It is the step before its rooms: Vigil at level 2, Last Rites at level 3.
- `spellSlots.ts` `tellSlots` / `slotWaiting`: with the Chapel built a newly opened spell slot is left empty for the player and the
  Spells tab wears its mark; without it the slot is filled for them. **Leftover** from "the Chapel is the spellbook".
- `quests.ts` `needMet` `'spellbook'` (one quest, smokeTheBees): hidden until the Chapel stands. **Leftover**, same reason.
- `sceneReveal.ts`, `castleSpots.ts` `builtWords`, `castle.ts` `CHAMBERS`: already tell the rooms. `library.ts` `lockWhy` still says
  "Build the Chapel ... to open your spellbook" but is never shown (`open = true`).

**Words fixed:** `home.ts` the unbuilt and built Chapel cards (both said "A place to study the ruler's spells; ...") now "The keep's
chapel: its rooms watch over a hero that a life raises. The Vigil opens at level 2, Last Rites at level 3."; `castleTab.ts`
`siteBenefit('chapel')` "Unlock spellcraft" / "Spellcraft & sacred rites" now "Rooms for the fallen, from level 2" / "Rites for the
fallen"; `tutorialRules.ts` the Chapel tip said "Vigil chooses how a hero rises", now "the Vigil shields a hero a life raises".

**Not changed (your call):** the two leftover readers. Pointing both at `featureOpen(m, 'spells')` (the Mage Tower) is the plain
fix, but it changes who gets a slot auto-filled and when smokeTheBees appears, and `tools/quest-audit/rules.ts` and
`test/spell-slots` still model "the spellbook opens at the Chapel (10 stars)". I judged that more than a leftover one-liner.

### 5. Options for the owner (nothing changed)

### The Watchtower (levels 1 and 2 buy nothing; 120 + 350 crowns)

**Settled: the owner chose B, and it is done** (`watchtower-gone.md`). What follows is the choice as it was put.

- **Option A: bring the march orders back** as a small button on the War Council, shown only when there is something to choose.
  Code: one caller for the existing `openMarchOrders` card and passing its picks into `onArmy` (about 20 lines; the rules in
  `march.ts` are still tested). Player: Lookout, Night Watch, Far Sight's roads and the Vigil's three choices all work as first
  written (I would put the Vigil and Far Sight lines back to "choose"). Cursed and Forced marches return with it (crowns x1.4 and the
  like). Cost: about half a day with the phone-size checks. Risk: low in the sim; it undoes the owner's own PARTY-LINE 2 call
  ("they don't add much") and puts a button back on a screen that was cleared.
- **Option B: retire the Watchtower** as the Smithy was. Not offered any more; a standing one is taken down once on load, its crowns
  paid back (120 / 470 / 1,270 by level), its plot freed; Far Sight's next-wave line either given to everyone or dropped. Code: a
  settle modelled on `gearGone.ts`'s Smithy part, `ROOM_BUILDING_IDS` loses it, the castle's top rank drops by 3 (the keep's six
  stages by rank shift a little), tests for castle, keep map and rooms. Cost: about a day. Risk: medium (a save migration and the map).
- **Recommendation: B.** The owner already chose to drop the orders; B makes the castle honest without reversing that. If the orders
  are wanted back for their own sake, A is cheaper.
- Until then the Watchtower's words stand as they were (still false): Lookout, Night Watch, its blurb, and `siteBenefit` "March
  orders & scouting".

### Last Rites (Chapel level 3, 1,000 crowns; spent with no effect while the run has lives)

- **Option A: keep the rule, fire it only when no life can.** `ritesFall` marks a hero only when the fight has no life left, so the
  rite is "an eleventh rising": once an army run, with your lives gone, the first hero to fall rises at 15% after 10 s. Code: one
  condition in `chapelRooms.ts`, the room's line, `test/chapel-rooms`. Fights with lives left play as today, minus the wasted rite.
  Cost: an hour or two. Risk: low. Worth to the player: small, and only in a run that is already nearly lost.
- **Option B: make it a free rising.** Once an army run, the first hero a life raises costs no life (the 10 s / 15% rule goes).
  Code: `lives.ts` `tickLives` (do not count the spend when the rite is ready), `chapelRooms.ts`, the line, tests. Player: felt in
  every army run, easy to say. It is about +1 life in 10 for Chapel-3 owners, so `node tools/ten-lives/run.mjs` should be re-run.
  Cost: half a day with the measure. Risk: low to medium (touches the lives rule).
- **Recommendation: B**, if a small measured lift for a 1,000-crown level is acceptable; A if no balance change is wanted now.

### 6. Docs

`docs/notes/quest-possible.md`: the "Every quest checked" table made again with `tools/quest-audit/audit.ts --md` (373 rows, all
"ok"; it had 349 rows of old paper texts), with a line saying so. The note's prose above it is history and left as written.

### Tests

- **New:** `test/fix-rules-quests.test.ts`, 13 tests: flawless over the whole clear (a fall in wave 1, 7, 14 or 15; a life's raise);
  every held rider broken in one middle wave; the ten board quests clean and spoilt; the Long Road stretch and `walkOn`; a run with no
  record and a run at wave 9 at the update (old rule); a wave noted twice and the cap; the saved record read safely through
  `catalogueRun`; an old-save quest done once and paid once; the streak's amount a day, partial day saved, old streaks kept;
  one-a-day streaks unchanged; keysLast; `settleRun` writing the record for a real run (and a risen hero); the Chapel's and
  Reliquary's words.
- **Updated:** `test/fix-words-quests.test.ts`: the test that pinned the three old behaviours now holds the corrected ones.
- **Ran:** `npx tsc --noEmit` clean. All 89 test files that touch the quest data and rules, `modes`, `road`, the scenes and
  new-lines, the tutorial, `castleTab`, the chains, `catalogueRun` / `walkOn` / `settleRun`, in `out/test-quests2`: 866 of 866 pass
  (run before the last test and two comment edits; the four files touched after that re-run: 32 of 32).
- **Not run:** `npm run web`, the phone-size screens for the two `home.ts` cards and the build scene, the balance tools (no fight
  changed).

### Could not do / left

- The two Chapel leftovers in code (section 4) and the Watchtower / Last Rites words (section 5), by instruction or judgement.
- No on-paper sign that a clear has been spoilt mid-run, and no "today" count for Knocking Cellar: both would be new UI.
- `docs/notes/<topic>.md` for this pass not written (left for the pass's own note).
- Seen in passing, not mine: `modes.ts`, `run.ts` and `road.ts` each took a small edit for the record; `src/home.ts` comment on the
  Chapel card still says "the spellbook with it, still waits for 10".

## The screens builder's words faults (after the first push)

Six faults found walking every page, each checked on main 0.793.0 first:

| Fault | State on main | What was done |
| --- | --- | --- |
| The Unlocked card: "...led by a lich. Led by the Lich King." | there (`sceneReveal.ts`; the Night Parade's blurb did the same) | "Led by the ..." is left off when the army's blurb names its leader already |
| "12850 crowns" in the pay-back notices where the gear card writes "48,250" | there, and on other pages | one helper, `commas` (`src/sim/numWords.ts`), used wherever a sum of crowns is written: the four pay-back notices and the lectern's, quest rewards (`rewardWords`), chests, achievements, the codex, the shop, the castle's costs, respecs, the Hall's set, the save code's summary, the War's pay; 31 lines in 23 files. Gold in a run is left: it does not reach a thousand |
| "Build the Hall to seat a martial mentor" / "Retire to the Hall" | already gone (FIX-WORDS: the Mentors' Lodge in both) | nothing |
| "their gear goes to the stash" | already gone (FIX-WORDS) | nothing |
| "Moonmilk Pearls drops from..." | there (`awakenView.ts`) | "drop" for an ore whose name is plural |
| The Auto-spend card and the tome sheet titled with the unit's name | there (`talentView.ts`, `tomeView.ts`; the court's hero choice in `castle.ts` too) | the hero's own name (`heroName`), as the talents panel's head now is |

Pins moved to the comma in `test/release-trim`, `stand-gone` and `iphone-saves`; `test/fix-words-ui.test.ts` holds the rest.
Ran: typecheck, the web build, the whole suite (3,954: the three pins above failed, were moved and their files pass).

## One more reading, of the lines changed since 0.795.0

Every line of `src` changed between 0.795.0 and 0.797.0 was read for wrong counts, a wrong he, she or it, and words the code no longer keeps
to. Two faults:

| Fault | Now |
| --- | --- |
| Hester's shelf and the caravan: "Needs 1 more crowns" (and no comma in a large sum) | "Needs 1 more crown", "Needs 2,590 more crowns" (`count`) |
| The Kinship Cord from rank IV: "two strongest traits each count one hero more; its heroes +7% attack" | "their heroes" when two traits count |

Rhys and Zofia have since been renamed Rhian (she) and Zenon (he), the owner's choice, to match their paintings (`fix-words.md`).
