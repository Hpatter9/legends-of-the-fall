# RELICS-HOME: a home for the king's relics

A proposal, following `docs/notes/new-player-review-3.md` (the walkthrough is in `docs/samples/new-player-3/`). The owner's words: "I feel like relics needs a home still and more sense made of it."

The mock-ups are static pages drawn over the real shots at 393x852. Each is in `docs/design/relics-home/`: `option-a.html`, `option-b.html`, `option-c.html` and `in-run.html`, with a rendered picture beside each (`*-393.jpg`). `node docs/design/relics-home/render.mjs` renders them again.

## What the game should say a relic is

> **A relic is a treasure the king keeps for good and carries into every battle, three at a time, each giving the whole party a lasting edge, and each growing from Rank I to V as you gather its shards.**

This one line belongs:

- on the first relic's reveal;
- at the head of the Reliquary;
- in the tutorial.

## Where things are today

| Piece | Lives in | Reached from |
|---|---|---|
| The three sockets | the War Council (a party screen) | the camp's plate, or every march |
| The Reliquary (collection) | a sheet over the War Council; also the Reliquary building | War Council → Relics (2 taps); Castle → building → Open (3 taps, needs 6 stars and a build) |
| The Relic Altar | the Sanctum, under "View heroes →" | Recruit (3 taps); the Reliquary's foot |
| Relic shards for crowns | Hester's Relics tab | the Shop |
| The carried three, in a run | the hero card's "Equipment" section | a held finger on the deploy board |
| The king | the Spells tab (the portrait opens it) | 1 tap, open from the first run |

## Option A: the Reliquary as a real building on the Castle map

![Option A](relics-home/option-a-393.jpg)

**What it is**

- The Reliquary building already exists (it was the Armoury). Make it the relics' home:
  - named on the map, as the Hall of Heroes is;
  - with a red dot when a relic is new or can rank up;
  - **standing from the day the castle opens**: it is there without a build, and building it up only raises its attack and shard bonus.
- A tap opens its page with three tabs:
  - **Collection** (the Reliquary as today);
  - **Relic Altar** (moved here from the Sanctum);
  - **Building** (its levels).
- The carried three sit at the foot of every tab, as sockets.

**What moves where**

- The Altar leaves the Sanctum; the Sanctum keeps only a link.
- The War Council keeps its Relics row.
- The quips and scenes stop saying "Armoury".
- The build list's row says "+5% hero attack · the king's relics".

**Cost:** medium, about 2 days. That covers:

- the map's name plate and dot (`keepMapView.ts`, as the Hall's);
- the building standing at castle open (`settleKeep` lays it, as the Hall);
- the building card turned into a three-tab page (`ornateMenu`), and the Altar's card hosted inside it;
- the quips' and build row's words;
- tests for the building standing unbuilt, and for the dot.

**Weakness:** the Castle is shut until 6 stars, and a player meets relics well before that (the first army's chest). So the home is locked when it is first needed, unless relics are also reachable elsewhere (which brings back today's split).

## Option B: the king's page (recommended)

![Option B](relics-home/option-b-393.jpg)

**What it is**

- The king carries the relics, and the king already has a page: the Spells tab, which the portrait in the top bar opens. It is open from the first run.
- Its "Battle slots" row is the king's three spells for battle. Put **"Relics · the king carries three into every battle"** right under it:
  - the three sockets, with their ranks;
  - **Reliquary** (with the red dot) and **Relic Altar** beside them.
- The tab reads **King**, not Spells. It is the king's loadout: spells and relics.

**What moves where**

- The sockets' home moves from the War Council to the king's page. The War Council keeps a small read-only Relics row (the three icons) that opens the king's page, so the party screen still shows what marches with it.
- The Altar's main door moves to the king's page; the Sanctum keeps a styled link.
- The Reliquary building on the Castle map stays as a bonus building, and its card keeps "Open the Reliquary" as a second door.
- The tutorial's third line points at the king's page, not the Castle.

**Cost:** small to medium, about 1 to 1.5 days. That covers:

- a `menuSection` row on the king's page reusing `relicCouncil.ts`'s sockets and picker;
- the tab's label, and its badge reading `unseen()`;
- the War Council's row made read-only;
- the tutorial moved to the king's page (its `page` key) with new words;
- the UI-standard test kept green;
- checks at the three phones.

The king's page has room. The tree scrolls sideways already, and the panel under it can give up a row. Check at 360x780 that the tree keeps two rows of nodes.

**Why this one**

- It answers "who carries them?" with the place you look: the king.
- It is open from the first run, with no stars, build or Castle.
- It puts the king's three battle choices (spells, Decree, relics) on one page.
- It is the cheapest real home.
- It keeps every door that works today and removes the misleading one (the tutorial's Castle).

## Option C: a relic strip on the camp

![Option C](relics-home/option-c-393.jpg)

**What it is:** the three carried relics as a strip on the camp (the Battle tab), under the top bar, with a red dot for unseen news. A tap opens the Reliquary.

**What moves where:** nothing moves. It is a window onto the relics, not a home.

**Cost:** small, about half a day. That covers:

- a strip in `camp.ts`, laid clear of the plate, the chest, the Trial and the Daily;
- the dot;
- checks at the three phones (the camp is busy at 360x780).

**Weakness:**

- The camp already holds a lot.
- It answers "what am I carrying?" but not "where do relics live?". The sockets, the collection and the Altar stay scattered.

It is a good addition to B, not a replacement.

## Recommendation

**Option B, with C's dot.**

- The king's page becomes the relics' home: sockets, the Reliquary and the Altar.
- The War Council shows the three, read-only, with a link.
- The red dot for unseen relic news goes on the King tab (and, if wanted, on C's camp strip later).
- Keep the Reliquary building as a bonus building, named on the map, its words fixed (Option A's cheap parts: the name plate and the build row's words).

Whatever is chosen, fix these first (from the review):

- the tutorial's Castle line;
- the reveals at the chest and the Altar;
- the Dealer and the Hourglass's feat while the Calamity is hidden;
- the army page's missing relic line;
- the stale "Equipment" heading;
- saving on each socket and Altar change.

## Introducing the first relic

Today the starters are set without a word, the guided first run carries none, and the first relic named is a chest line ("6 Blooded Whetstone shards") with no reveal.

Proposed:

1. **The guided first run carries the Squire's Signet alone.** At the first fight's start, its flourish plays large and named ("Squire's Signet: every hero +6% attack") and flies into the king's seal in the top bar (see below). That is the first sight of a relic, in a fight, where it acts.
2. **After the guided run's result**, one reveal: "A relic is yours · Squire's Signet · Common". It carries the one-sentence definition and a single button, "See the king's relics", which opens the king's page with its Relics row lit. The Quilt and the Inkwell join there ("The king's first three"), already set.
3. **The Relics tutorial** moves to the king's page and loses its Castle line:
   - "The king carries three relics into every battle, for the whole party: set them here."
   - "Chests, an army's first clear, Hester and the Relic Altar give their shards; shards unlock a relic and rank it up, I to V."
   - "Tap a relic for its story and what its next rank gives."
4. **Every later relic news** plays its reveal where it was won: at the chest, after the Altar's pull, on the run's result. There is a red dot on the King tab until it is seen.

## One always-visible place in the run: the king's seal

![In the run](relics-home/in-run-393.jpg)

The owner wants the relics hidden during the match. So the run shows **a seal, not the relics**: one small round medallion in the fight's top bar, by the coin. It is there on deploy and in the fight, with a "3" pip.

- **A tap opens a small card**: "The king carries", the three with name, rank, rule, and what each did this fight (for example "at the start", or "×4 · +8%"). The fight pauses while it shows, as a hero's live stats do (`inspectPaused`).
- **Each flourish ends by flying into the seal**, so the player learns where relics live. This also cures the flourish that pins to the screen's edge: the seal is always on screen.
- **The hero card's "Equipment" heading becomes "The king's relics"**, and stays as a second place to look.

**Cost:** about 1 day. That covers:

- the seal and its card (`ornateMenu`, reading `b.keptRelics` and the fight's `kept` events);
- the flourish's flight;
- a test that the card reads the battle only;
- checks at the three phones (the top bar is tight at 360).

## Art

- **Option B** needs no new art: the relic icons and the menu standard are enough.
- **The seal** can use the Signet's icon in a gold ring to start with. A painted king's-seal medallion (a 96x96 icon in the game's style) would be the one new picture. If it is taken up, it gets a prompt in `docs/notes/relics-home-art-prompts.md` and a row in `docs/art-needed.md` at build time.
- **Option A's name plate** reuses the Hall's plate.
