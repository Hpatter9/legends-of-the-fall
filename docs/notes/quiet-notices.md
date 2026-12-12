# QUIET-NOTICES: one card for new spells, and no unlock or building card during a run

The owner: "when new spells are unlocked by upgrading the spell tower, it shouldn't have a popup for each spell, maybe just one saying new
tier unlocked or something. also i dont want those popups or the construction popup to happen during a run, only when getting back to the
main menu".

## What there was

- **(a) Spells, one popup each.** Each Mage Tower level teaches one spell of every school: 8 at once, or 15 at level 1, which opens two
  rows. `grantSpells` (`sim/spellSources.ts`) is called when a build stands (`onBuilt` in `main.ts`) and after every fight settles. Each
  spell it taught got its own toast ("Spell learnt: … · equip it in the spellbook", `toastSpells` in `achievementsView.ts`), so a tower
  level queued 8 or 15 toasts back to back. A chest's spell scroll is told on the chest's own reveal, and the King page's "X learnt" plate
  follows a tap of the player's own; neither is a tower unlock, and neither changed.
- **(b) The construction popup.** It is "Built" (`builtCard.ts`, `#builtPop`): the building's picture and what its new level gives. On a
  gate building's first level it is that gate's card instead (`gateCard.ts`: "The Mage Tower stands" `#gateOpened`; the Reliquary's first
  relic `#gateFirstRelic`). Both are raised from `onBuilt`, which the home page calls when the builders' works fall due. That happens in
  two places: the builders' clock, `Home.tickWorks`, every second, **whether a run is on or not**; and `Home.refresh`, a build that finished
  while the game was away.
- **(c) During a run.** Builds take real minutes, and the builders' clock ticks during a run, so a build started before a run finished in
  it: its "Built" card and all its spell toasts came up over the march, the deploy screen or the fight. A gate card was held only while a
  fight ran (FIRST-HOUR-3's `gateWaiting`), and then shown on the next deploy screen, still in the run. The spells taught after a fight
  settled were toasted over the wave's result.
- **(d) The same family.**
  - SPELL-SLOTS' notice (`tellSpellSlots`) tells nothing since KING-FIRST 3b: every slot is open from the start.
  - Every other unlock card (an army, the Calamity, an Ascension level: `tellUnlock`) was already held until the camp, by UX-FIXES'
    `heldReveals`.
  - CASTLE-GATES' "Raise the …" is a call on the camp itself, never in a run.

  Left alone, as told in the report:
  - The king's level plate after a wave, and the one-time tutorial or toast for an earned deploy helper (Auto merge, Auto place). Each
    tells something about the run being played, at the moment it can be used.
  - A hero's join reveal, which is shown once the wave's result has closed.
  - `heldReveals` itself, which still lives only in memory.

## What it does now

- **One card for spells** (`spellTierCard.ts`, the standard ornate menu `#spellTier`):
  - Eyebrow "The Mage Tower", title "New spell tier unlocked" ("tiers" when several were owed together; "New spell learnt" for one taught
    by no tier), and a line saying how many spells there are to learn on the Spells page.
  - Under each tier ("Tier 3 · Mage Tower level 3") the spells sit in a wrapped row of their emblems and names. The emblems shrink with the
    count, so 15 still fit at 360x780 with nothing scrolling.
  - "To the spells" opens the Spells page; Close closes it.
  - A tower level that taught spells has this card **in place of** its own "Built" card, since the tier names the level, so one tap of
    Build gives one card. The tower's first level is a gate: its "The Mage Tower stands" card comes first, then this one.
- **Never in a run.** Every one of these is now owed, never shown at once (`noticeRules.ts`, pure; `notices.ts`, the queue):
  - `onBuilt` only owes: `oweGate`, `oweBuilt` (a later level of the same building replaces one already owed) and `oweSpells`, which
    merges into the one spells notice owed, so the card lists tiers and there is never a stack of spell cards.
  - The building itself stands the moment its time is up, as before; no rule or timing changed.
  - `mayShowNotice({ menus, cardUp, coachUp })` is the hold. A notice shows only on the main menus (the camp, the Castle and their pages,
    `#home` showing), with no card, sheet, film, reveal, tutorial counsel or Settings over them, and not under the coach.
  - In a run, from its march to its last card closing, nothing is looked for. The camp's opening (`Home.open`, `onOpened`) pumps the queue,
    and the next notice shows a beat later (`NOTICE_BEAT_MS`, 650 ms).
  - One at a time: the next waits for the one up to close, then another beat. The order is a gate's card, then the spells, then the
    buildings.
  - The coach waits while a notice is due (`coachScreen`'s `clear`), so the coach and a notice never land together.
- **Nothing is lost.** The queue is kept on the device (`legends.notices`), the notice up now with it until it closes. A notice owed when
  the app is closed mid-run shows at the next camp, and a missing or broken key reads as an empty queue. A save's own state is untouched:
  the spells are owned and the building stands either way.
- The per-spell toast (`toastSpells`) is deleted. In UNLOCK-ONCE's table a spell's announcer is now `notice`.

## The coach and the first hour

- **FIRST-HOUR's** camp tour raises the Sanctum, the Hall, the Mage Tower and the Reliquary from the camp. Each card still comes up there,
  owed and shown at once, since the camp is clear when Build is tapped. The coach waits for it.
- **The Mage Tower's** first level now has its spells card after its gate card.
- **FIRST-HOUR-3's** rule changes: a gate card held through a fight no longer comes on the next deploy screen, but at the camp
  (`test/first-hour-2.test.ts` updated to the owner's rule).
- `node tools/castle-gates/shots.mjs` walks the flow. At 393x852, its Sanctum, Hall and Mage Tower scenes pass: the gate card, then
  "To the spells", then the one spells card over the Spells page. Its Reliquary scene stops on a coach card ("Your king's spells") over
  the camp before the tool taps the Castle tab. Main (0.749.0) stops at the same point, so that came before this change.

## Checks

- `test/quiet-notices.test.ts`: the hold rule; a tower level owing one card, not one a spell; one spell alone the same card; spells owed
  again merged, with their tiers; a building owed twice kept once, at its newest level; the order; the queue kept on the device and read
  back, coping with a missing or broken key; and the page owing the cards rather than raising them.
- `node tools/quiet-notices/shots.mjs` (`SIZES=393` for one) uses real taps at 393x852, 360x780 and 412x915. Shots go into
  `docs/samples/quiet-notices/`:
  - `tower-<w>`: a tower upgrade at the camp, one card of 8 spells.
  - `midrun-<w>`: the Treasury finishing in a fight, nothing shown.
  - `back-<w>`: the app opened again, its card at the camp.
  - `two-a-<w>` and `two-b-<w>`: the Mage Tower's first level finishing on the deploy screen, and Home tapped. Its gate card shows, then
    its 15 spells on one card, one after the other and never together.

## QUIET-NOTICES 2: names never split inside a word

At 360 across, "Thunderclap" on the spells card broke as "Thundercla / p". The fix:
- A name on the card now breaks only at its spaces (`word-break: keep-all`, no hyphens, no `overflow-wrap`).
- The cell's column is a little wider than its emblem (22 px, not 14 px).
- A name whose longest word is still wider than its cell takes the type a step smaller, then another (`fitNames` in `spellTierCard.ts`:
  `fit1`, `fit2`). It runs as the card is built and again once the game's font has loaded.

`tools/quiet-notices/shots.mjs` now checks every spell in the game: the 80 of `SPELL_IDS`, read from the sim's own list. Each is shown on
the card at each of its three cell sizes (6, 12 and 15 a card) at the three phones. The check fails on any word drawn across two lines, or
any name wider than its cell. Shot: `names-<w>`. Against a build with the old wrapping, it fails on "Earthquake", "Thunderclap" and
"Moonbeam" at 360.
