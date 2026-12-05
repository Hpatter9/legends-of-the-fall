# DECREE-EXPLAIN: what the Decree is, and why you would use it

The owner: "What is the decree? There's nothing that says what it is and why you'd use it."

Before, the only words were a `title` on the Decree's crown in the spell fan and on the Last Stand's mana box, which a phone never shows.
Now the Decree is told in the fight, out of it and in the guided run. Every place reads the same words from one file,
`src/decreeWords.ts`.

## The card (`src/decreeCard.ts`, the standard ornate menu)

It shows the crown (the fan's own `ui/ic-crown.png`), the ruler's Decree by name, and five lines:

1. what it does: its name and `DECREES[id].text`;
2. that it is the king's own great call, once a fight, with no aim, reaching every foe or every hero at once;
3. that it fills from the mana that will not fit in the bar, from the mana the spells spend, and slowly by itself;
4. how to cast it: "When the crown in the spell fan glows gold, tap it" (in the Last Stand: "When the mana box glows gold and reads
   DECREE, tap it");
5. why: "Once a fight: best saved for a boss, or for a wave about to break you."

## In the fight

- **The first time it fills.** The first time a Decree is full in a fight the player plays, the game raises the card. The fight is
  held, as the wave's tutorials hold it (`pauseFight('tips')`), and runs on at "Got it".
  - It waits for every show (an ultimate's moment, an Eidolon's call, a cut-in, the boss's card, the wave's own tutorials).
  - It is never raised in an auto-replay.
  - It is shown once a save: it is kept in `Meta.tutorials` as `decree`, a tutorial of its own moment (`'decreeFull'`), so the
    camp's "Show tips again" shows it again too.
  - It is `newer`, so a veteran's save meets it once as well.
  - The full Decree was chosen over the first sight of the crown: every fight has a Decree from the first, and a new player's first
    fight already holds for the spell. The full one is also the moment its "tap when it glows" applies.
- **A hold, any time.** A long press (450 ms) or a phone's long tap on the crown in the spell fan opens the same card ("The king's
  Decree", "Close") and casts nothing (`holdForDecree`).
  - A finger that slides more than 10 px is a drag, not a hold.
  - In a fight the card holds the fight while it is up.
  - In the Last Stand, the same hold on the mana box opens it, the wave held while it is up (`decreeHud.ts`, `standView.ts`).
  - Both `title`s now add "(hold to read it)".

## Out of the fight

- **Settings, Ruler and Duchess.** Under the Ruler row is a Decree row: the crown, "Stand Fast: Every hero gains a shield..." (the
  ruler's own), the why in gold, and "What is it?" for the card.
- **The King page.** The plate carries "Decree · Stand Fast" with its crown under the level's trough; a tap opens the card. With
  nothing picked, the well tells the Decree's line and the why under its hint. The page still never scrolls, at all three phones.
- **The king's choice** (a new save's first screen). Each king's card adds "Decree: Stand Fast, once a fight".
- **Settings, Tutorials** lists "Your king's Decree" under "In the fight" (the group was "As the fight begins"; it holds both). Reading
  it opens the card for the ruler's own Decree.
- **The codex** has no section for the king (its tabs are the Bestiary, Heroes, Last Oaths, Scenes, Terrain and Legends), so it has no
  entry.

## The guided run (FIRST-STEPS, refreshed in 0.705)

It told the king's spells but not the Decree. A step comes right after "Spells by your hand", with Next as the others have (and the
tutorial's own Skip):

> "Your king's Decree": The crown in the spell fan is your king's Decree, once a fight. Tap it when it glows: best for a boss or a wave
> about to break you.

It lights the spell button. The first-steps tests that pin the run's order now include it.

## Checks

- **`test/decree-explain.test.ts`:**
  - every Decree's five lines;
  - the tutorial is kept once a save and is never due at a deploy or a fight's start;
  - the fight's trigger (never auto, never over a show, held);
  - the hold on the fan's crown and the Last Stand's box casts nothing;
  - the card is an ornate menu ("Got it", "Close");
  - the ruler's row, the King page's chip and words, the king's choice and the stylesheet;
  - the guided run's step after the spells.
- **`test/first-steps.test.ts`:** the run's order with the new step, for the owner's changed requirement.
- **Test runs:** `npm test -- decree-explain ui-standard first-steps tutorial-refresh pause-tips king-first king-spells stand`: 232
  pass, 0 fail. `npm run typecheck` and `npm run web` pass.
- **`node tools/decree-explain/shots.mjs`:** 393x852, 360x780 and 412x915 at DPR 3, into `docs/samples/decree-explain/`:
  - `first-card-<w>`: the fight's first-time card; the fight is held and the card is marked seen, and "Got it" runs it on;
  - `hold-card-<w>`: a long press on the crown; nothing is cast;
  - `ruler-page-<w>` and `ruler-card-<w>`: the Decree row and its card;
  - `king-page-<w>`: the chip and the well; the page still fits.

  It fails if a card does not come, the fight is not held, a hold casts, the King page scrolls or a page throws. All checks pass.
