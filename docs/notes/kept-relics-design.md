# KEPT-RELICS: hero equipment out, a relic collection in (phase 1: the design)

The owner: "Let's get rid of the hero equipment from the game. I don't care for this system, it's too complicated. I'd rather work out a
relic system, with dozens of relics for lots of combos, but only 3 can be equipped at a time. And rarities, so some are better. And some are
super amazing and unique, with special unique effects. Let's start with 20 relics for now."

And their answers:

- The **king carries 3 relics for the whole party**. There are no relics for a single hero.
- "Relics are set in the main menu before battle. They're unlocked like heroes and are set like the heroes' party."
- They are found from all four places: drops and chests, Hester's Stall, boss and milestone rewards, and summoning.

**This is a design for approval. No rule of the game changes until the owner says yes.** Questions for the owner are marked **(Q)**, and
are gathered at the end.

---

## 1. The idea in one page

- **A collection**, like the heroes. Each relic is unlocked by gathering its **shards**. More shards **rank it up** from I to V, so it grows
  stronger, the way a hero's rank shards do. Past rank V a shard turns into crowns.
- **A loadout of three.** In the War Council, beside the five heroes, are three relic sockets. The king carries what is set there into
  every fight of every mode that uses the party: armies, the Daily, the Weekly Trial, quests and the Muster.
- **Five rarities:**

  | Rarity | Count | What it is like |
  |---|---|---|
  | Common | 5 | A plain, useful number. |
  | Rare | 6 | A combo with one system (runes, the king's spells, summons, lives, the Decree). |
  | Epic | 4 | Bends a rule of the game. |
  | Legendary | 2 | Big power with a price. |
  | Unique | 3 | One of a kind: an effect nothing else does, from one named feat or boss. |

- **Built for combos.** Every Rare and above plays off something the player already builds around: traits and classes, the king's spells
  and the Decree, runes, the ten lives, the army's weakness. Three relics that feed one another, and a party that fits them, is the game
  inside the game.
- **Gear goes.** The hero page's Equipment tab, Hester's gear shelf, wear and repair, the Smithy and its rooms, reforge and glyphs all go.
  The Armoury becomes the **Reliquary**. Section 5 has the full list.

---

## 2. The 20 relics

Each has a name, a line of lore, its rule, and its numbers at rank I and rank V. Ranks II to IV step evenly between them.

The "Plays with" column says what it combos with. "Shape" uses the run relics' shapes from `relics-redesign.md`:

- **plain**: a number;
- **condition**: only while something is true;
- **growing**: builds up through a fight;
- **price**: strong, with a cost.

### Common (5)

| # | Relic | Lore | Rule (rank I → rank V) | Plays with | Shape |
|---|---|---|---|---|---|
| 1 | **Squire's Signet** | "Every knight's first ring, and every king's." | Every hero: +6% → +14% attack. | anything | plain |
| 2 | **Barracks Quilt** | "Stitched by the keep's widows, warm as a promise." | Every hero: +8% → +16% max health. | anything | plain |
| 3 | **Royal Scribe's Inkwell** | "The first decree of every reign is written in this ink." | The king starts each fight with +1 → +3 mana (of 10). | the king's spells | plain |
| 4 | **Scout's Ledger** | "Every army's weakness, written small." | Heroes of a class the army is weak to deal +8% → +20% more (on top of the ×1.3). | army weakness, classes | condition |
| 5 | **Mourning Bell** | "It rings once for each who rises." | A hero a life raises comes back at 60% → 80% health (not 50%). | ten lives | plain |

### Rare (6)

| # | Relic | Lore | Rule (rank I → rank V) | Plays with | Shape |
|---|---|---|---|---|---|
| 6 | **Rune-Setter's Loupe** | "See the rune truly, and it gives more." | Every rune a hero wears gives +10% → +30% more. | runes | plain |
| 7 | **Astrologer's Lens** | "The stars agreed to the king's request." | The king's spells deal and heal +10% → +25% more. | the king's spells; Mystic | plain |
| 8 | **Gravecaller's Bell** | "The dead and the tamed answer it alike." | Everything a hero calls up (skeletons, wolves, sentries, images, thralls) has +15% → +35% health and attack. | Undead, Beast, Machine, summoners | plain |
| 9 | **Herald's Horn** | "When it sounds, the king's word comes sooner." | The Decree fills 20% → 45% faster. | the Decree | plain |
| 10 | **Last Light Lantern** | "It burns brightest in the last watch." | While the run has 3 lives or fewer left: +12% → +25% attack, and blows on heroes land 8% → 15% lighter. | ten lives | condition |
| 11 | **Blooded Whetstone** | "Each foe felled sharpens it." | +2% → +4% attack for each foe felled this wave, up to +12% → +24%. | fast killers, Assassins, splash | growing |

### Epic (4)

| # | Relic | Lore | Rule (rank I → rank V) | Plays with | Shape |
|---|---|---|---|---|---|
| 12 | **Kinship Cord** | "Kin fight as one more than they are." | The party's strongest trait counts one hero more. From rank IV, so do the two strongest. Rank I to III also give +4% → +8% attack to that trait's heroes. | traits | rule-bender |
| 13 | **Spellwoven Crown** | "Each spell the king speaks becomes a war cry." | Each spell the king casts gives every hero +4% → +8% attack for 6 seconds, stacking up to 3 times. | the king's spells, Mystic (cheaper and echoing spells) | growing |
| 14 | **Codex of Weakness** | "Every foe has a page; this book has them all." | The army's weakness hits harder: ×1.3 becomes ×1.4 → ×1.5. From rank III, its resistances (×0.9) are ignored. | army weakness, classes | rule-bender |
| 15 | **Marrow Chalice** | "Drink, and come back sooner." | The run starts with 11 → 13 lives (not 10). A hero a life raises rises after 4 → 2.5 seconds (not 5). | ten lives; the Mourning Bell; the Last Light Lantern | rule-bender |

### Legendary (2)

These are folded in from the run relics: the strongest two, made kept, with their painted icons.

| # | Relic | Lore | Rule (rank I → rank V) | Plays with | Shape |
|---|---|---|---|---|---|
| 16 | **Ember of the Great Hall** | "The hall's last coal, carried out of the fire." | Every hero: +20% → +30% attack. **Price:** heroes start each wave at 90% health. | healers, Holy; the Mourning Bell | price |
| 17 | **Phoenix Feather** | "It has burned before. It will burn again." | Once a wave, the first hero to fall rises at once, at 50% → 100% health, **without spending a life**. | ten lives; the Last Light Lantern (keeps the lives up) | plain |

### Unique (3)

There is one of each, unlocked whole (no shards) by one named feat. They have no ranks. Each does something nothing else in the game does.

| # | Relic | Lore | Rule | Where from |
|---|---|---|---|---|
| 18 | **Karnok's Hourglass** | "Karnok ended every road. This is the one he could not." | Once a fight, when the last hero standing would fall, the battle **turns back 6 seconds**: every hero and foe back where they stood, with the health they had. (Support 4's Chronal Anchor already turns time back, so the engine has the means.) | Beat **Karnok the Calamity**, the Calamity's last guardian. |
| 19 | **The Lich King's Phylactery** | "He kept his death in a jar. Now you keep it." | A hero that falls **fights on as a shade** for 8 seconds: it cannot be hurt, it strikes at 60% attack, then it falls. With Undead 4 in the party, the shade lasts until the wave ends. A shade spends no life until it falls. | Clear the **Undead Legion on Legendary** (its Lich King). |
| 20 | **Crown of the First King** | "Two voices spoke from the first throne." | The king may call **the Decree twice** a fight. The second fills from the first's overflow, and the first comes full at the start. | **Clear all nine armies** (on any tier). |

Two more Unique ideas, held back as a reserve for a later 20:

- **The Boar King's Tusk:** heroes walk through foes on their way to a target.
- **Malphas's Mirror:** the first king's spell each fight is cast twice, the copy on the mirrored tile.

### Some combos the 20 are built for (the owner's "lots of combos")

| Build | Relics | Why it works |
|---|---|---|
| The spell king | Royal Scribe's Inkwell + Astrologer's Lens + Spellwoven Crown | More mana at the start, stronger spells, and each spell lifts the party. With Mystic 2 to 4 (cheaper, echoing, free spells) it snowballs. |
| The undying | Marrow Chalice + Mourning Bell + Last Light Lantern | Thirteen lives, quick rises at 80% health, and a party that hits hardest when the lives run low. |
| The weak spot | Scout's Ledger + Codex of Weakness + Kinship Cord (on the class trait) | A party picked to the army's weakness strikes at about ×1.8. |
| The horde | Gravecaller's Bell + Kinship Cord (on Undead) + The Lich King's Phylactery | Skeletons that last, Undead 4 sooner, and fallen heroes fighting on as shades until the wave ends. |
| The Decree | Herald's Horn + Crown of the First King + Astrologer's Lens | Two Decrees a fight, the first full at once, the second sooner. |
| The runesmith | Rune-Setter's Loupe + Blooded Whetstone + Squire's Signet | Runes at up to +30% more, and attack stacking through the wave. |

### How strong three relics should be

Gear's weight today was measured two ways:

- **Power** (the hero card's number, `powerOf`), five heroes with and without a full seven-piece kit:

  | Point in the game | Kit | Party power, bare → kitted |
  |---|---|---|
  | Hero level 20 | Rare, item level 5 | +21% |
  | Hero level 30 | Epic, item level 10 | +77% |
  | Hero level 45 | Legendary, item level 15 | +97% |
  | Hero level 60 | Mythic, item level 20 | +118% |

- **Fights won** (`tools/gear-balance.mjs --kits-only --new-seven`): random teams at stage 13 against the field bands, with a whole kit of
  each rarity, as the plain health-and-attack lift that wins as often. Without gear, 13% of the teams won.

  | Kit on every hero | First army (item level 1) | Third (7) | Fifth (13) | Seventh (19) |
  |---|---|---|---|---|
  | Common | +6% | +6% | +6% | +7% |
  | Rare | +7% | +9% | +11% | +11% |
  | Epic | +19% | +19% | +25% | +29% |
  | Legendary | +23% | +27% | +27% | +30% |
  | Mythic | +27% | +35% | +36% | +40% |

  In fights won, a whole kit is worth about +6% (Common) to +40% (Mythic). That is much less than its Power number says, because Power
  counts every stat at full weight.

Gear is a big lever: its Power roughly doubles a late party, and in fights won a late kit is worth about +30% to +40% health and attack.
Three well-chosen relics can give back most of what a kit wins. A loose three gives back less. They are three choices, not
twenty-one pieces. The aim:

| Loadout | Its lift (as health and attack) | Against gear today |
|---|---|---|
| Three Commons at rank I | about +10% | about a Rare kit in fights won |
| Three Rares at rank III, fitted to the party | about +20% to +30% | about an Epic or Legendary kit in fights won |
| Three rank-V relics in a real combo | about +35% to +50% | about a Mythic kit in fights won |

The rest of gear's weight is taken out of the **foes**: when gear goes (phase 4), the armies' strengths and tiers are retuned with the
balance tools (`npm run balance -- --no-tables --deep`, the tier tables), so each tier's clear rate stays where it is today. A party with
three good relics then finds the game a little easier than today, and one without relics about as hard. **(Q)** Is that the right feel, or
should relics be worth more?

---

## 3. Unlocking

### Shards, like heroes

| Rarity | Shards to unlock | To rank II / III / IV / V | Past rank V, a shard is worth |
|---|---|---|---|
| Common | 3 | 3 / 5 / 8 / 12 | 25 crowns |
| Rare | 6 | 5 / 8 / 12 / 18 | 60 crowns |
| Epic | 10 | 8 / 12 / 18 / 26 | 150 crowns |
| Legendary | 16 | 12 / 18 / 26 / 36 | 400 crowns |
| Unique | whole, from its feat | (no ranks) | (none) |

So a **duplicate ranks the relic up**, the way a hero's rank shards do, and only past rank V does it turn into crowns. A Common is set in
the first hour. A Legendary at rank V is a long goal.

### Where shards come from

| Source | What it gives | Rate (a first guess, tuned in phase 3) |
|---|---|---|
| **Army star chests** (bronze, silver, gold, mythic) | A bundle of shards in place of the gear piece | Bronze: 3 shards, Common 70% / Rare 30%. Silver: 5 shards, Rare or better. Gold: 8 shards, Epic 40%. Mythic: 12 shards, Legendary 25%. |
| **The Daily's chest** | A bundle in place of its gear chance | 3 shards (+1 per bonus star), Common or Rare. |
| **Hester's Stall** | A **Relic shelf** in place of the gear shelf: 3 bundles a day, from the day's seed | Common 3 shards for 150 crowns; Rare 3 for 400. At standing 2, an Epic 3 for 1,200. At standing 3, a Legendary 2 for 3,000. |
| **Rustam's caravan** (weekly) | His two Epic gear pieces become one Epic bundle | 6 Epic shards. |
| **The Gloaming Dealer** | His Legendary piece becomes a Legendary bundle | 4 Legendary shards. |
| **Bosses and milestones** | A named relic's shards for an army's first clear, per tier | Normal: 6 shards of the army's own Rare or Epic (each army is tied to one, e.g. the Infernal Host to the Codex of Weakness). Legendary tier: 8 shards of a Legendary. |
| **Feats** | The three Uniques, whole | Karnok the Calamity; the Undead Legion on Legendary; all nine armies cleared. |
| **Summoning** | A **Relic Altar** beside the heroes' altar in the Sanctum, so hero pulls stay as fair as today | 1 stone: 2 shards, Common 55% / Rare 30% / Epic 12% / Legendary 3%. Every 30th pull on the altar gives Legendary shards (its own pity). Uniques are never in the pool. |
| **Quests** | Quest chests that held gear hold a bundle instead | As the star chests. |

**(Q)** Should summoning stones buy relic shards at all, or should stones stay for heroes alone? The altar keeps the heroes' odds untouched
either way.

---

## 4. The menus

| Place | What the player sees |
|---|---|
| **The War Council** (`party.ts`, `partyLine.ts`) | Under the hero grid, beside "Bonds of battle", a **row of three relic sockets** (`plExtras`, compact, so the page never scrolls). A tap on a socket opens a **picker drawer** (the ornate standard; pages, never scrolls): every owned relic with its rarity frame, rank pips, one-line rule, and a **gold "combo" mark** when it plays off the party now on the board (its traits, its classes, the army ahead's weakness). Set, swap or clear. It is saved like the party (`Meta.relics`, three ids). |
| **The deploy screen** | The three relics sit as small medallions by the king's disc. A tap says what each does. A relic that fires lights its medallion (the run relics' `relicMark` over a hero is reused). |
| **The Reliquary** (the collection) | **A building on the Castle map, in the Armoury's place** (same plot, same art slot until its own lands). A tap opens a full page: the 20 in a grid by rarity, locked ones as dim silhouettes with "x / 6 shards", each card with lore, rule, ranks I to V and **where to find it**. The Uniques show their feat. A "Relics" entry in the War Council opens the same page. The Reliquary's levels (it keeps the Armoury's 7) give a little: +1 shard from each chest at levels 2, 4 and 6, and Hester's relic shelf a fourth bundle at level 5. **(Q)** Or should the Reliquary be plain, with no levels? |
| **Hester's Stall** | The Gear, Sell, Repair and Enchant tabs go. A **Relics** tab takes Gear's place (its shelf as above). The tabs left are Books, Relics, Tomes and Chests. |
| **The Summoning Sanctum** | A second altar, **the Relic Altar**, with its own odds line and pity counter. |
| **The hero page** | The **Equipment tab goes**. The tabs are Overview, Progression and Skills. The Overview's figures lose gear and keep talents, rank, level and awakening. |

---

## 5. Taking gear out: everything it touches, and what replaces it

The gear system is about 6,000 lines in 27 files of its own, and touches about 180 more.

| Area | Today | Replaced by |
|---|---|---|
| Hero page **Equipment tab** (`equipView.ts`, `menuHeroes.ts`) | Seven slots, Equip best, Equip all, combine, repair, sell | Gone. The Reliquary and the War Council's sockets. |
| Gear data (`equipment.ts`, `equipBases*.ts`, `legendBases.ts`, `legends.ts`, `gearSets.ts`) | Pieces, grades, levels, sets, named Legends | Retired behind a switch, then deleted (phase 5). Saved fields left alone. |
| Gear in a fighter's numbers (`heroStats` in `talents.ts`, `power.ts`, `statPower.ts`) | Worn stats, piece abilities, set powers | `heroStats` keeps talents, awakening, books, skill levels and the Hall; the gear part reads nothing. `EquipStats` stays as the container those use. |
| Piece abilities and set powers in fights (`equipFx.ts`, `setPowers.ts`) | Signature abilities, set bonuses | Gone, **except** the awakening passives, which are equipment abilities today (`awaken.ts PASSIVES`). They stay as the hero's own, moved out of the gear files. |
| **Hester's gear shelf**, Sell, Repair, Enchant (`stall.ts`, `stallView.ts`) | Four pieces a day; selling and smith work | The Relic shelf. |
| **Rustam** and **the Gloaming Dealer** (`traders.ts`) | Epic and Legendary pieces | Epic and Legendary relic bundles. They keep their books and ores. |
| **Run gear** (`runGear.ts`), boss trophies (`bossTrophy`, `keptTrophies`, `foundHome`) | Runs find runes now; bosses still bring a trophy piece home | Runes stay as they are. A boss's trophy becomes 2 relic shards (its army's relic). |
| **Awaken gear** (`awaken.ts`) | The passive, an equipment ability | Kept, as the hero's own passive (see above). |
| **Wear and repair** (`wear.ts`), patch, reforge, glyphs (`enchant.ts`, `glyphs.ts`) | Pieces wear in waves; mending, scars, rerolls | Gone. |
| **The Armoury** (+5% attack a level, cheaper repairs) | A levelled building | **The Reliquary**, on the same plot. Its +5% attack a level is kept as it is, so the castle loses nothing. Repairs go. |
| **The Smithy** and its rooms (Field Anvil, Patchwork, Master's Mark) | Gear care | Gone. Its crowns are paid back. Its plot is free to build on. |
| **GEAR-POPUP** (`gearRules.ts`, `gearPlates.ts`) | A plate when gear changes | Gone. A small plate when a relic ranks up reuses HERO-RISE's look. |
| **The fight's info card** (`unitInfoRules.ts gearLines`) | Lists worn pieces | Lists the three relics instead. |
| Gear on the fighters' sprites (`render/gearTex.ts`) | Trophy and gear textures | Gone. |
| **Chests** (star, daily, shop, quest; `armyStars.ts`, `chestShop.ts`, `quests.ts`) | A gear piece by chance | Relic shards. |
| **Calamity clear** (`calReward.ts`), tower and Stand gear chances | A Legendary or Mythic piece | Legendary shards; the Stand's chance becomes shards. |
| **Comeback advice** (`comeback.ts`) | "Gear up" card to the Equipment tab | "Set your relics" card to the War Council. |
| **Tutorials** (`tutorialRules.ts`, `firstStepsRules.ts`) | Lines about gear | A new "Relics" tutorial at the first unlock. The gear lines go. |
| **Codex** (`codexView.ts`, named Legends) | Renown verses of the Legends | The Reliquary page. The Legends' verses go with them. **(Q)** Keep the Legends as story only? |
| Achievements | None mention gear | One or two new ones: "Set three relics", "A relic at rank V", each Unique. |
| Release notes (`updates.ts`) | History | Left as they are. |
| Tests (about 90 files touch gear) and tools (`gear-balance`, audits, icon tools) | | Gear-only tests and tools go with gear (phase 5). Fight fingerprints are kept stable by switches (section 7). |

---

## 6. The run relics (Last Stand and Calamity)

There are 48 today:

- 24 of the keep's, in six Chapters with set bonuses;
- 6 Storied;
- 18 Eidolon relics in reliquaries.

They last one run, are bought and found in the Last Stand and the Calamity, and all 48 have painted icons.

| Choice | For | Against |
|---|---|---|
| A. Retire them all | One relic idea in the game | The Last Stand and the Calamity lose their best between-fight choice and are tuned around it (the Stand's late growth was raised for it). 48 painted icons are wasted. |
| B. Fold them all into the kept collection | One idea | 48 + 20 is too many to collect, and most are built for one run's choices (growth by waves, Chapters), not a loadout of three. |
| **C. Keep them as their own thing, renamed "Boons"** (recommended) | The modes keep their tuning and art. The kept 20 stay a clean collection of three-to-carry. Players see two different words for two different things. | Some renaming across the Stand's and the Calamity's pages. |

**Recommendation: C.** The run relics are renamed **Boons**: "Boons of the road", found and spent within a run. The three strongest are
**folded into the kept 20** and leave the Boon pool, with their painted icons:

- Ember of the Great Hall;
- Phoenix Feather;
- Crown of the First King (remade: two Decrees).

So the word "relic" means only the kept collection. **(Q)** Is "Boons" the right word?

---

## 7. Saves, and keeping the fights stable

- **No save version bump.**
  - The gear fields (`equipment`, `equipped`, `cart`, `legends`, `enchants`...) are read and kept as they are, so nothing is lost if the
    owner changes his mind.
  - New fields: `relics` (the three set), `relicShards` (by id), `relicRanks`, `relicPulls` (the altar's pity).
- **An old save's gear is paid back once on load**, like the Assault (`settleAssaultGone`), with a card that says so:
  - **Crowns:** each piece at its Hester sell price ×1.5, and each repair and enchant paid back. The Smithy's building cost is paid back
    too.
  - **Relics to start:** every save gets **Squire's Signet, Barracks Quilt and the Royal Scribe's Inkwell unlocked**, set in its three
    sockets, so no one opens the game to an empty row.
  - **Shards by what they owned:** each Legendary or Mythic piece pays 4 shards of a random Legendary; each named Legend pays 8. A long
    player starts with something real.
- **The fights stay as recorded** (`ailments-identical`, `spells-identity`, the balance tables), behind two switches as every new system
  has:
  - `KEPT_RELICS.on`: the relics' rules. They are off for the recorded fights, so a recorded fight has no relics.
  - `GEAR.on`: gear's numbers. They stay on for the recorded fights until phase 5 re-records them once, with the owner's approval of the
    retune.
  - The relics draw nothing from a fight's stream. The shards and the altar have their own side streams (new salts), so no other fight
    or draw moves.

---

## 8. Art

| Need | Have | Gap |
|---|---|---|
| 20 relic icons, 128×128, painted | The 48 run-relic icons (`src/art/relics/`). Ember of the Great Hall, Phoenix Feather and Crown of the First King reuse theirs when folded. | **17 new icons.** Prompts are in [kept-relics-art-prompts.md](kept-relics-art-prompts.md), one per icon. They join `docs/art-needed.md` once the design is approved, so nothing is painted before the owner says yes. |
| Rarity frames (5) | Gear's grade frames (`gearIcons.ts`), Common to Mythic | **Reused** as Common, Rare, Epic and Legendary. **1 new**: a Unique frame. |
| The Reliquary building on the keep map | The Armoury's render | The Armoury's render stands in. **1 new** Blender look (the castle's kit, KEEP-MAP 3) in phase 3. |
| The Relic Altar in the Sanctum | The Sanctum's altar art | **1 new** painting (a plinth with a reliquary). |

Until the new icons land, a relic shows a plain stand-in: its rarity frame with a glyph.

---

## 9. Phases (each one shippable)

| Phase | What ships | The player sees |
|---|---|---|
| **1** (this) | The design | Nothing. Approval. |
| **2. The relics** | The 20's rules in the sim behind `KEPT_RELICS`; the War Council's three sockets and picker; the save fields; three starting Commons for every save; tests for every rule; stand-in icons | Three relics to set, and they work. Gear is still there. |
| **3. Finding them** | Shards and ranks; chests, Hester's Relic shelf, Rustam and the Dealer, bosses and milestones, the Uniques' feats, the Relic Altar; the Reliquary page and building | The collection grows. Gear is still there. |
| **4. Gear out** | `GEAR` off in the game. The Equipment tab, gear shelf, wear, Smithy, reforge and glyphs, and gear popups hidden. Chests and traders switched. The pay-back card. **The armies retuned** with the balance tools so the tiers hold. | The game without gear. |
| **5. Clean-up** | Dead gear code and its tests deleted; the recorded fights re-recorded once; run relics renamed Boons; tutorials and codex updated | Tidier text. |
| **6. Art** | The 17 icons, the Unique frame, the Reliquary and the altar, as they land | Painted relics. |

Phases 2 and 3 can ship together if the owner wants to see the whole loop at once.

---

## 10. Questions for the owner

1. **Power:** three relics give back part of gear's power and the foes are eased to make up the rest. Is that the right feel, or should
   relics be worth more?
2. **Summoning:** should stones buy relic shards (a Relic Altar beside the heroes'), or should stones stay for heroes alone?
3. **The Reliquary:** in the Armoury's place, keeping its attack bonus, with small relic bonuses by level. Or plain?
4. **Run relics:** rename them "Boons" and keep them in the Last Stand and the Calamity, with the best three folded into the 20? Is "Boons"
   the word?
5. **The named Legends** (Hester's one-of-a-kind pieces with their verses): pay them back as Legendary shards, and keep their verses in the
   codex as story, or let them go?
6. **The 20:** any to swap? The two held back are the Boar King's Tusk and Malphas's Mirror.
