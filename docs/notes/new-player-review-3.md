# NEW-PLAYER-REVIEW 3: relics

Part 3 of 3 of the new-player review (0.742.0, `fad602cfa`). This is a review only: no game code changed. The owner's words: "I feel like relics needs a home still and more sense made of it."

How it was done:

- `node tools/new-player-3/journey.mjs` plays the game at 393x852 with real taps: tabs, the camp's chest, the War Council plate, sockets, the Reliquary's pager, the Altar's pull, the war table's camp, Prepare Battle, Hire, a drag from the bench, a held finger on a hero, and Fight.
- It uses three saves:
  - a new-ish save: the first army beaten on Normal, its first-clear chest unopened, the Castle shut, the Relics tutorial not yet told;
  - a later save with the Castle open;
  - the same later save with the Reliquary built.
- The shots are numbered in `docs/samples/new-player-3/` (01 to 38). Each screen's own words are in `journey.json` beside them, and the quotes below come from there.
- The proposal for a home is `docs/design/relics-home.md`.

## What a relic is, in one sentence

> **A relic is a treasure the king keeps for good and carries into every battle, three at a time, each giving the whole party a lasting edge, and each growing from Rank I to V as you gather its shards.**

The game never says this in one place. The tutorial comes closest: "The king carries three relics into every battle, for the whole party".

## The journey, as a diary

**01. The camp.** The first army is beaten, and its chest sits on the stash marked "Normal". Nothing on the camp says "relic", and nothing on it ever will (`campSaysRelic: false`).

**02. The first-clear chest.** A tap opens it, and its lines roll out:

- 130 crowns
- 1 summoning stone
- 2 small XP tomes
- **3 Barracks Quilt shards**
- **6 Blooded Whetstone shards**

This is the first time the game says a relic's name. It doesn't say what a Quilt or a Whetstone is, or that one of them has just been unlocked (the Whetstone) and the other ranked up (the Quilt, to II). Collect closes the chest and nothing follows: no "A relic is yours", no relic reveal (`revealAfterChest: false`).

**03–04. Still nothing.** The camp is unchanged. The Castle tab says "The castle is shut · Opens at 6 stars · 3/6 stars".

**05. The War Council: the first word.** Tapping the plate opens the War Council, and the Relics tutorial ("A word of advice") appears:

1. "The king carries three relics into every battle, for the whole party: set them in the three sockets here."
2. "More relics are won from chests, army stars, first clears and the Relic Altar; their shards rank a relic up, I to V."
3. "Open the Reliquary in the Castle to see every relic, its story and what its next rank gives."

The card is short and clear. But the third line sends me to the Castle, which I saw shut one tap ago. It doesn't say that the "Relics" button right under the card opens the Reliquary.

**06. The sockets.** The relic row sits at the right of Bonds, about halfway down the War Council: a "Relics" label and three small medallions (Squire's Signet, Barracks Quilt, Royal Scribe's Inkwell), all set for me already. Nothing says what they do, and there are no ranks on them.

**07–08. The picker.** I tap the third socket. "The King's Relics · Socket 3 · Royal Scribe's Inkwell is set: tap another to swap it" lists four relics (the new Whetstone first) with their ranks, plus "4 of 20 held · a gold star: a combo with this party", Close and Clear socket. I swap the Whetstone in.

**09–10. The Reliquary, and the reveals that were held back.** "Relics" opens the Reliquary over the War Council, and only now do the chest's two reveals play:

- "A relic grows · Barracks Quilt · Rank I → Rank II · Health +8% → +10%"
- "A relic is yours · Blooded Whetstone · Rare · Unlocked! · +2% attack for each foe felled this wave, up to +12%."

They are good cards in the wrong place: four screens after the chest that paid them.

**11–16. The Reliquary.**

- Its head: "4 of 20 relics held · the king carries three, set in the War Council".
- There are three pages: Common; Rare; then Epic, Legendary and Unique. Cells show a name and a shard bar ("0 / 3"), and "???" for relics not yet held.
- A held relic's card is very good:
  - its story ("Every knight's first ring, and every king's.");
  - its rule;
  - its next rank;
  - "Shards: 0 of 3 to Rank II";
  - where it is found;
  - the socket buttons.
- A locked Common says "Found in chests, the Relic Altar, Hester's Relic shelf."
- The Uniques show "A feat". Crown of the First King's card says "Clear all nine armies. Won whole by its feat."

**17–19. The Relic Altar.**

- Its card says "The Summoning Sanctum" at the top, though I came from the Reliquary inside the War Council.
- It reads: "15 stones held · A Legendary's shards in 30 pulls at most · 2 shards a stone · Common 55%, Rare 30%, Epic 12%, Legendary 3%". The only button is "Pull ×10 · 10 stones".
- The pull shows a grid of ten icons, each "×2", two with tiny "Rank up" and "New!" marks. There are no names.
- No reveal plays for the new relic (the Scout's Ledger, unlocked by the pull) or the rank up (the Signet, to II). Those reveals wait for the next time the Reliquary opens.
- The button is now "Pull · 1 stone".
- What I changed was kept: after a reload, the Whetstone was still in socket 3 and 10 stones were spent. But the save on the device didn't hold it until the page was left (`socketsSavedAfterLeaving` still had the old set).

**20–22. The war table and the next army.** The army's page and its "Tiers & rewards" page list the first-clear crowns, the stars, the chests and the Rift ores. **They name no relic**, though the first clear pays this army's own relic's shards (and a Legendary first clear pays a Legendary's).

**23–26. Into the fight.**

- The War Council shows the relic row again; "March to battle" goes to deploy. Nothing on the deploy board says relic.
- Holding a hero opens its card. Under a heading still called "Equipment" are the only words in a run that name the carried three:
  - "King's relic: Squire's Signet (Common, Rank II)"
  - "King's relic: Barracks Quilt (Common, Rank II)"
  - "King's relic: Blooded Whetstone (Rare, Rank I)"
- Fight! The flourish fires for the Signet and the Quilt. Each is a 32 px icon with no name, and it popped at the left edge of the screen (x 7, y 257), because the camera was swinging away from the king as the fight began. Had I not been looking for it, I wouldn't have seen it.

**27. Mid-fight.** The relics can't be seen (the owner's call). Nothing says the Whetstone is counting kills.

**28–30. The Recruit tab.**

- Nothing there says relic.
- "View heroes →" opens the Sanctum, where a plain, unstyled row reads "Relic Altar · stones for relic shards".
- That is three taps to the Altar, under a button about heroes.

**31–32. Hester's stall.**

- The Relics tab sells shards: Mourning Bell, Rune-Setter's Loupe, Kinship Cord, and Ember of the Great Hall (standing 3).
- Its footer is the clearest line in the game: "Relic shards: enough unlock a relic, more rank it up. The king carries three, set in the War Council."

**33–37. The Castle, open.**

- An open plot's build list has a "Reliquary · 60 crowns · +5% hero attack" row. It doesn't mention relics.
- Built, the Reliquary stands on the map with no name, only a "1/7" chip. The Hall of Heroes beside it has a name plate.
- Tapping it opens its card: "Open the Reliquary", "The keep's relics behind glass, and the old weapon racks", and a Level 2 line that promises "+1 relic shard in every chest".
- "Open the Reliquary" shows the same page as the War Council's button. It is three taps from the camp, once built.

**38. The king's page.** The king's portrait in the top bar opens the Spells tab. This is the king's own page: the king's banner, "Battle slots" (the three spells the king takes into battle) and the spell tree. It has nothing about the three relics the king carries.

## How you reach things (taps from the camp)

| What | Route | Taps | Notes |
|---|---|---|---|
| The sockets | plate → War Council's Relics row | 1 (+1 a socket) | The War Council also comes up on every march |
| The Reliquary | plate → "Relics" | 2 | It opens over the War Council |
| The Reliquary | Castle → building → Open the Reliquary | 3 | Only once the Castle is open (6 stars) and the building stands |
| The Relic Altar | Recruit → View heroes → Relic Altar | 3 | The button is unstyled |
| The Relic Altar | plate → Relics → Relic Altar | 3 | |
| Hester's relic shards | Castle (or Heroes) → Shop → Relics | 2–3 | |
| The carried three, in a run | hold a hero on the deploy board → its card | 1 hold, then scroll | Under "Equipment"; deploy only |

None of these are open from the camp itself, the king's page (Spells), or the Recruit tab's own face.

## Ways to get relics, checked

- **Star chests and first-clear chests:**
  - they pay relic shards (step 02), with no reveal at the chest;
  - an army's first clear pays its own relic's shards in its chest, but the army's page doesn't say so.
- **The Relic Altar:**
  - 1 stone for 2 shards; every 30th pull is a Legendary's;
  - the reveals are held back (steps 17–19).
- **Hester:** a Relics tab of shards for crowns, with standing gates (steps 31–32).
- **The Gloaming Dealer:** unreachable. It appears only after a Calamity guardian falls, and the Calamity is hidden (`hiddenModes.ts`). Yet every Legendary's card still says "Found in … the Gloaming Dealer" (`relicLookRules.ts` `whereFound`).
- **Feats (the Uniques):**
  - "Clear the Undead Legion on Legendary." and "Clear all nine armies." can be done;
  - "Beat Karnok the Calamity." (Karnok's Hourglass) can't, while the Calamity is hidden.
- **An army's Legendary first clear:** 8 shards of a random Legendary, besides the army's own relic. Nothing on the army's page says so.
- **Boss trophies** (2 shards each) and **Calamity clears:** the second is unreachable.

## Ranking, shards, sets, Uniques

- **Ranking up is automatic.** Enough shards and the relic ranks up at once; there is no button. The card says how far it is ("Shards: 0 of 3 to Rank II"). This is good, but the reveal that says so comes late.
- **The Reliquary's cells show the shard bar but not the rank.** The rank shows only on the relic's card, in the picker and on the hero card.
- **There are no relic sets.** The only set-like thing is the picker's gold star, "a combo with this party". The Boons have sets (the Chapters, and the Eidolons' "<X>'s Reliquary" sets), but a player never sees them now.
- **Uniques** are won whole by a feat, never from shards. Their cards say so plainly. One of the three can't be won today.

## Boons, Burning Boons, runes, and relics

- **Boons** were the old run relics, renamed in 0.737. They come from the Last Stand, the Calamity and the run's road events. All of those are hidden or off (`hiddenModes.ts`, `events.ts` `RUN_EVENTS.on = false`), so a player meets no Boon today. I met none in this walkthrough.
- **Burning Boons** (Chapter III, "The Burning") are the same: the "What's new" entry for 0.737 names two new ones nobody can find.
- **The one place the game says how Boons and relics differ** is that same "What's new" entry: "The relics found within a run are now called Boons, so 'relic' means only the king's collection." A player who skips the notes is never told.
- **Runes** float over the deploy bar, are set into heroes and last one run. Nothing compares them with relics. They don't clash in practice, because nobody calls a rune a relic.
- **Leftovers that still say "relic" about Boons:** `sanctuaryView.ts` and `mystery.ts` (both unreachable now). The Nemesis War's Spoils promise "A Boon choice for your next army run" (`nemesisView.ts`). Army runs don't offer Boons today, so check that promise if the Spoils are reachable.

## Names: two names for one thing, one name for two

| Word | What it means | Problem |
|---|---|---|
| **relic** | the king's collection (20) | Once also the run's Boons; some leftover lines and older docs still use it that way |
| **kept relics** | the same collection | Only in patch notes and code names |
| **Boon / Burning Boon** | a run's power-up (old "relics") | Unreachable; named in the notes |
| **Reliquary** | 1) the collection page; 2) the castle building (once the Armoury); 3) the Eidolons' Boon sets ("Askel's Reliquary"…) | **One name, three things** |
| **Armoury** | the same building | Still the name in quips and scenes ("the Armoury adds attack") |
| **Relic Altar** | stones for relic shards | Its card's eyebrow says "The Summoning Sanctum"; "altar" also means the Calamity's patron altar, the blood-altar event and the black altar |
| **Sockets / Socket 1–3** | the king's three places | Also the word for a hero's rune places |
| **shards** | relic shards; hero shards | **One name, two things**, both on the Recruit side and both bought with stones |
| **Rank** | a relic's I–V; a hero's Rank up | **One name, two things** |
| **trophies** | boss trophies that pay relic shards; the Trophies button (achievements) | **One name, two things** |
| **Equipment** | the hero card's heading over "King's relic" | The gear is gone; the heading is stale |
| **Phoenix, Ember, Crown of the First King** | names in both the relic and the Boon catalogues | Same names, two catalogues |
| **artefact, trinket** | once each, in event text | Loose synonyms |

## Findings

Severity: **3** = a new player is stuck or misled; **2** = they will be confused or miss it; **1** = polish.

**BROKEN**

- **BROKEN 3: a Unique and a source can't be reached, yet the game names them.**
  - Karnok's Hourglass's feat ("Beat Karnok the Calamity.") can't be done.
  - Every Legendary's card names the Gloaming Dealer, who can't appear.
  - Both depend on the hidden Calamity. Either hide those words while the Calamity is hidden, or give the Hourglass another feat.
- **BROKEN 2: the tutorial sends a new player to a shut Castle.** "Open the Reliquary in the Castle…" shows at 3 stars, with the Castle shut until 6 (steps 04–05). The "Relics" button under the card goes unmentioned.
- **BROKEN 2: the reveals play in the wrong place.**
  - A camp chest's relic news (unlocked, ranked up) is not shown at the chest (`chestStash.ts` never calls `revealRelics`). It waits until the Reliquary is next opened, or a run's result is closed.
  - The Altar's pull is the same: its "New!" and "Rank up" reveals are held back.
  - So the player meets "A relic grows" four screens after the cause.
- **BROKEN 1 (a risk; not lost in my test): socket and Altar changes reach the device's save only when the page is left.** After leaving the War Council, the stored save still had the old socket. The new one was there after a reload, so the leave-save caught it. A phone that kills the page could lose the change (`relicCouncil.ts`, `relicAltar.ts` from the Sanctum). Worth one `saveMeta` on each change.

**CONFUSING**

- **CONFUSING 3: no single sentence says what a relic is.** The chest names "Blooded Whetstone shards" before the game has said the word "relic".
- **CONFUSING 2: Boons are announced but can't be found.** "What's new" for 0.737 speaks of Boons and Burning Boons; no run offers one.
- **CONFUSING 2: an army's page doesn't name its relic.**
  - "Tiers & rewards" lists crowns, stars, chests and ores, but not the army's own relic shards from its first clear, or a Legendary's from the Legendary first clear.
  - That is the most direct way to chase a relic, and it is hidden.
- **CONFUSING 2: the flourish is easy to miss.** It is a 32 px icon with no name, and it can pin to the screen's edge while the camera swings away at the fight's start (step 26). It plays only for relics that act; the Whetstone acts quietly on each kill.
- **CONFUSING 2: the Altar pull's grid has no names.** It shows ten icons with "×2", with tiny "New!" and "Rank up" marks.
- **CONFUSING 2: the only list of the carried three in a run is the hero card's "Equipment" section.** It needs a held finger on the deploy board and a scroll.
- **CONFUSING 1: the Altar's card says "The Summoning Sanctum"** wherever it is opened. Pull ×10 is the only button until fewer than 10 stones are left.
- **CONFUSING 1: "shards", "Rank" and "Reliquary" each mean two or three things** (see the names table).
- **CONFUSING 1: the guided first run carries no relics.** The three starters are set but don't fight until the second run, so the first flourish a player can see comes well after the tutorial.

**NO HOME**

- **NO HOME 3: relics have no place of their own.**
  - The sockets live on the War Council, a party screen.
  - The collection opens over the War Council, or from a building that needs 6 stars and a build.
  - The Altar lives under "View heroes →" on the Recruit tab.
  - The shards are sold at Hester's.
  - The king, who carries them, has a page (the Spells tab, which the portrait opens) that never mentions them.
- **NO HOME 2: the Reliquary building is hard to read.** On the map it is unnamed (a "1/7" chip, while the Hall of Heroes has a plate). Its build row says "+5% hero attack" with no word of relics, and the quips still call it the Armoury.
- **NO HOME 2: the Altar is three taps deep under a button about heroes**, as a bare, unstyled row (`#relicAltarBtn` has no CSS rule).
- **NO HOME 1: the camp, where a player spends most time between runs, shows nothing of the relics.**

**ART**

- **ART 2: the Sanctum's "Relic Altar" row is unstyled** among the painted Sanctum (step 29).
- **ART 1: the War Council's relic medallions are small** and show no rank (step 06).
- **ART 1: the flourish's icon is a 32 px picture** with no rarity frame you can make out at a glance (step 26).

**GOOD**

- **GOOD: the relic card.** Its story, rule, next rank, shards to go, where it is found, and the socket buttons all fit on one card with no scroll.
- **GOOD: the reveal cards** ("A relic is yours", "A relic grows") with before → after, once they play.
- **GOOD: the tutorial's card** is three short lines, told once, at the moment the sockets are on screen.
- **GOOD: the picker.** It shows ranks, a combo star for the party, a swap and Clear socket.
- **GOOD: Hester's footer line** about shards, the clearest explanation in the game.
- **GOOD: the hero card lists the relics by name and rank**, apart from its stale heading.
- **GOOD: no page errors** in the whole walkthrough.

## Checks

- `node tools/new-player-3/journey.mjs` ran: 38 shots, no page errors.
- `node docs/design/relics-home/render.mjs` rendered the four mock-ups.
- No game code was changed, so no typecheck or test run was needed.
