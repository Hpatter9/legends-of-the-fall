# KING-FIRST 7: the king quests

The owner-approved design (`docs/design/king-first.md` section 8): each of the five kings won by play is earned through a short quest, opened
by an army's first clear, rather than handed over at the clear (KING-FIRST 4). The two sold in the Shop stay owned by their entitlement.

## The rules (`src/sim/kingsOwned.ts`, `quests.ts`)

- **An army's first clear opens its king's quest.** The Undead Legion the Gilded Necromancer's, the Wildwood the Frost Witch's, the Labyrinth
  the Rose Duchess's, the Ogre Clans the Storm Corsair's, the Yokai Night Parade the Moon Oracle's (`KING_MILESTONES`, `KING_QUESTS`). The
  quest goes up on the tavern's board at once and stays there, as a hero tale does (`slot` 'tale', `offerTales`), and the clear's result says
  so: "The Frost Witch sends a summons · answer it at the tavern" (`kingSummons`).
- **Three parts, one after another**, each a quest battle (`goal` `battle`); the last part pays the king (`Reward.king`, `winKing`). The
  quest card, its words (`rewardWords`) and the Quest complete card (`rewardRows`, a `king` row in the king's face) say "The Gilded
  Necromancer joins your banner".
- **The two starting kings not chosen** still join at the Beast Packs' clear, as KING-FIRST 4 had it: they have no quest.
- **A save from before this phase** (no `KingRecord.quests`) is settled once: it owns every king whose army it had cleared, quietly, as it did
  (`settleKings`); after that a quested king is won by its quest alone. Its quests stay to be played as story: the last part then pays its
  other reward (`king.instead`: crowns and a gold chest), as a hero tale's end does for a hero already had.
- **A save still choosing its first king** is never paid one (`winKing`).
- The ruler pickers (Settings and the castle) say how a king is won: "Clear the Wildwood, then answer her summons at the tavern" (`kingWay`).

## The quests (`src/sim/questData/kings.ts`, `questBattleData/kings.ts`)

Each told by the king in their own face (five new givers, `kNecro`, `kWitch`, `kRose`, `kCorsair`, `kOracle`), three battles of that army's
own troops on its own lands, a little stronger each time (`like`: the army's Normal at waves 6, 10 and 14), no required cast (the party is the
player's own; its first hero answers the king, `party:0`), a boss with a title of its own in the second and third. The last battle's beat after
the win is the king's arrival ("The Gilded Necromancer joins your banner").

| King | Quest | The battles |
| --- | --- | --- |
| Gilded Necromancer (Undead) | The Gilded Debt | The Debt Collectors · The Audit Below (the Auditor) · Paid in Full (the Lich of Arrears) |
| Frost Witch (Wildwood) | The Annotated Winter | Notes in the Margin · The Footnote · The Annotated Winter (the Last Reader) |
| Rose Duchess (Labyrinth) | A Rose by Any Other Name | An Invitation · The Thorned Hall (the Gardener) · A Rose by Any Other Name (the Host) |
| Storm Corsair (Ogres) | The Lucky Coin | Heads, You Fight · Double or Nothing (the Bookmaker) · The Lucky Coin (the High Roller) |
| Moon Oracle (Yokai) | Written in the Stars | Foretold · The Nine Tails (the Other Reader) · Written in the Stars (the Unwritten) |

**Their strength** (`ease`), `npm run quest-rate -- 20 0 --search --prefix=kb` (the tool's new `--prefix`): the largest a party at the army's
level, with no castle, gear or spells, wins half the time or more; the Moon Oracle's three at fifteen levels over the Yokai's own (`-- 20 15`),
since the Yokai are a wall at their level and the quest opens only once they have fallen. As set, 20 tries each:

| Battle | Won | | Battle | Won | | Battle | Won |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Debt Collectors | 60% | | Notes in the Margin | 70% | | An Invitation | 55% |
| The Audit Below | 70% | | The Footnote | 65% | | The Thorned Hall | 55% |
| Paid in Full | 80% | | The Annotated Winter | 70% | | A Rose by Any Other Name | 60% |
| Heads, You Fight | 50% | | Foretold | 50% | | | |
| Double or Nothing | 60% | | The Nine Tails | 75% | | | |
| The Lucky Coin | 75% | | Written in the Stars | 70% | | | |

## Art

The kings' faces are the owner's painted portraits (PR #767; `tools/king-first/faces_crests.py` sizes them to
`src/art/king/<id>-face.webp`, 256 x 256), as the tavern's other tellers have: on the quest card, in the stories' dialogue box and on the
Quest complete card. The pixel stand-ins and the tool that cut them are gone. The attack cutscene of the opening stays a placeholder, as
agreed.

## The starting groups: the Holy, the Frontier and the Knightly

The owner's call ("Let's do Holy, Frontier and Knightly. This will give a nice variety for starting options."): a new save picks one of three
groups, each one family of simple heroes, its family's perk working from the start (three of a family is its first tier), in place of the
Samurai, the Restless Dead and the Yokai (`FIXED_PACKS` in `src/sim/starter.ts`).

| Group | Heroes | Family | Its chips |
| --- | --- | --- | --- |
| The Holy | Paladin (front), Inquisitor (caster), Cleric (support) | Holy | Shield · Fire · Prayer |
| The Frontier | Beastmaster, Mercenary (strikers), Ranger (shooter) | Frontier | Beast · Blade · Bow |
| The Knightly | Knight, Minotaur, Banneret (all front-liners) | Knightly | Sword · Horns · Banner |

- **Who could be picked.** The Holy from the Cleric, High Priestess, Paladin and Inquisitor (not the Seraph or Ilyra, as asked); the Frontier
  from the Ranger, Gunslinger, Mercenary, Beastmaster and Mirage Dancer; the Knightly from the Knight, Peasant, Minotaur, Samurai Commander
  and Banneret. The simplest three of each, a front-liner and a back-liner where the family has them. The Samurai Commander is a content
  hero (won by its own tale), so it cannot be a starter. **Two caveats:** the Knightly family has no back-liner (the Banneret, its most
  supporting hero, stands at the back of it), and the Frontier's Beastmaster and Mercenary are strikers rather than front-liners proper; both
  groups still clear as the Holy does (the tries below).
- **Old saves keep their heroes.** The three groups before are kept in `FORMER_PACKS` (the Sword and Shield and Blade and Spell first, as
  before, then the Samurai, the Restless Dead and the Yokai), so a save that started with one has it still.
- **The weaknesses re-laid** (`ARMY_MATCH`, `docs/notes/army-weakness.md`), so every group covers the first two armies: the **Orc Warband**
  weak to Guardian and Marksman (the Paladin, the Ranger, the Knight), resisting Beast; the **Undead Legion** weak to Warden and Support
  (the Beastmaster, the Cleric, the Banneret), resisting Assassin and Marksman; the **Ogre Clans** weak to Trickster and Vanguard (Trickster
  in place of Marksman, now the Orcs'), so all thirteen classes are still some army's weakness.
- **The Orc Warband's start 0.47 to 0.44** (`armies.ts`; `army-pace` records it), so each group clears it on Normal in 2 to 3 tries with each
  starting king.

**The tries** (`BOT_KING=<king> BOT_REACT=4000 BOT_CASTS=2 node tools/first-hour/pace.mjs --saves 20`: the casual hand-casting player, 4 s to
react and two casts a wave; 20 new saves each, every one cleared within 12 tries), mean tries to clear the Orc Warband on Normal:

| King | The Holy | The Frontier | The Knightly |
| --- | --- | --- | --- |
| Iron Stag (Steel) | 2.9 | 2.4 | 3.0 |
| Ash Empress (Fire) | 2.9 | 2.6 | 3.0 |
| Sun Viper (Sun) | 2.5 | 2.4 | 2.6 |

(At 0.47 they were 2.7 to 3.5.) **The Warlord is still a wall at level 1:** a level-1 party clears the Orcs 19 times in 96 (20%; the bound,
25% or less, kept as it was). **The tiers** with the new lists (`npm run balance -- --no-tables
--weakness --weak-parties auto --only orcs,undead,ogres`, the auto team, rule off -> on): the Orcs 97% -> 97% on Normal and full through
Elite; the Undead's Normal 88% -> 94% (the Cleric now a match); the Ogres unchanged by the rule (91%, 97%, 63% on Normal, Hard and Elite:
the auto team has no Trickster or Vanguard, where its Archer was a match before).

## The King First art (PR #732)

Wired in this phase: the 45 painted emblems (eight sheets, cut to 64-pixel cells by `tools/king-first/emblems.py` into
`src/art/fx/kings/emblems-kf.webp`, used first by `spellIcons.ts`), and the King page's tree band, node frames and king's plate and the king
card's arched window round each king in the first pick (`tools/king-first/ui_art.py` into `src/art/king/`; `src/kingFrames.ts` hands them to
the stylesheets). The node frames' sheet did not sit on its grid (the Key Passive's star reached into the passives' row), so the tool finds
each frame by its solid pixels and lays it in a clean cell. The frames tell a node's state (locked, open, learnt, maxed), so the nodes lost
their own rims; a short phone (800 pixels tall or less) has the plate a little narrower and the detail well a little shorter, so the page
still fits without scrolling. The first crest sheet showed the old groups and is not used. The owner's second sheet (PR #767) has the Holy's
sun-and-censer shield, the Frontier's wolf-and-bow and the Knightly's bull-and-castle, left to right as the prompt asked. It is cut into
`src/art/king/crest-{holy,frontier,knightly}.webp` and stands at the head of each group's card on the group pick, before its name
(`GROUP_CREST` in `src/starter.ts`). The cards' words keep an inner margin clear of the gilded frame (16 px at the sides: "tap to pick" and
"chosen" had clipped at the right edge and the first hero's name ran into the left frame; `shots4.mjs` checks every word stands 10 px
or more inside the card). The sheet still fits with nothing scrolling. Checked with `shots4.mjs` (the group pick) and `shots7.mjs` (the
Necromancer's quest card, story and Quest complete card) at the three phone sizes; pictures in `docs/samples/king-first-art/` (with the
five faces and three crests as cut, `faces-crests.webp`).

Checked with `tools/king-first/shots3.mjs` (the King page; its fight check now reads THUMB-HUD's spell fan) and `shots4.mjs` (the king and
group picks) at 393 x 852, 360 x 780 and 412 x 915, every check passing.

## Checks

- `test/king-first-7.test.ts`: the five quests (three parts each, its army's troops and lands, the last paying the king); a new save's clear
  putting the quest on the board and its end winning the king; an old save keeping its kings and playing the quest for its other reward; no
  king for a save still choosing, nor twice; the summons.
- Changed to the new rule: `king-first-4` (a clear wins no quested king; the way words), `quests` and `quests-content` (a king is pay).
- `tools/king-first/shots7.mjs` at 393 x 852, 360 x 780 and 412 x 915: the Necromancer's card on the board, the story before, the fight, the
  arrival after, the Quest complete card with his row; no page errors. Pictures in `docs/samples/king-first-7/`.
- Seen on the way, not this phase's: a painted story's wide shot on a land with no painted panel (every land but the Highlands, which fall
  back to the battle's backdrop layers) shows a white band at the top of the picture.
