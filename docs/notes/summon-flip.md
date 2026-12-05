# SUMMON-FLIP: the summoning's cards, face down at centre stage

The owner: "I want the cards when summoning to not show or flip automatically. They need to be clicked on or have a button for flip all.
Make them the center point of that screen with no other info until they're all flipped and summons get their reveal."

## What it does now

- **Every pull is a card, face down.** That includes a new hero's. Nothing turns by itself: the cards' own timing (`cardTimes`,
  `FIRST_CARD_MS`, `CARD_GAP_MS`) is gone.
- **Centre stage.** While any card is face down, the sanctum is on its stage (`#gacha.flipStage`, `src/summonFlip.css`). Hidden there:
  - the heading and the stones held;
  - the result line, the pity line and "How summoning works";
  - the row nearest to joining and the collection;
  - the totals;
  - the draw buttons and Continue.

  The cards are all there is, centred and as large as fits (`spreadFit` in `render/summonRules.ts`): the columns that give the widest
  card for the sanctum's own box, less Flip all's room, with a short last row centred. On the stage a card's words are only its name and
  what it gave.

  | Draw | 393x852 | 360x780 | 412x915 |
  | --- | --- | --- | --- |
  | Ten cards, three across | 91 px each | 79 px | 102 px |
  | One card | 300 px | 300 px | 300 px |

  Before, ten cards were five across at about 67 px.
- **Turning:**
  - A tap turns one: a lift and a flip with a little overshoot, the card's flourish (SUMMON-SHOW's Blender sparkle), a paper turn's
    sound (`rustle`), and a chime besides for a new ally or a lucky draw (`holyChime`).
  - **Flip all** sits under the cards. It is the old "Reveal all" button (`#revealAll`, in its own `#flipFoot`), and turns the rest one
    after another, 90 ms apart (`flipAllTimes`, SUMMON-SMOOTH's stagger).
  - A single draw has no Flip all: its one card is tapped.
- **The backs hint** (`deckOf`; `drawOrder` already knew which pulls are new heroes):
  - a new hero's card glows gold and breathes;
  - a lucky draw's shimmers green;
  - the rest are the plain back.

  A new hero's card turns to a sealed gold face ("A new ally!", "Revealed next"), so who it is is kept for its reveal.
- **After the last turn**, and only then (`stageHeld`, `allTurned`):
  - a moment to see the last card (900 ms, or 350 ms when every card is a new hero);
  - each new hero's full reveal, one after another as before (`queueReveal`, `heroShowAt`), the last held until a tap;
  - each hero's sealed card in the spread becomes the hero once its reveal closes.

  Then the stage is let go: the heading, the stones, the result line, the totals, the rows and the draw buttons come back. A draw of
  shards only rests 700 ms on its last card, then the screen comes back.
- **Reduced motion:** a turn is an instant swap, with no flip, no lift, no breathing glow and no flourish. The hints stay, still.
- **Kept from SUMMON-SMOOTH:**
  - a shard card's face is drawn from its sheet once that is decoded, and a turn asked for before then waits for it;
  - the new heroes' sheets are warmed while the cards are turned;
  - Flip all's stagger;
  - the flourishes capped and queued (`flourishWait`).

## Tests

- **New: `test/summon-flip.test.ts`.**
  - Every pull is a card in draw order, with its hint.
  - Nothing turns by itself: the draw sets no timer and clicks no card; only a tap and Flip all turn one.
  - Flip all turns every card still down.
  - The stage hides the rest until every card is turned and the reveals have played.
  - The reveals come only after the last turn.
  - The fit: one big card, ten in a grid larger than the old five across.
  - Reduced motion.
- **Updated for the owner's changed rule:**
  - `summon-show`: the automatic turning (`cardTimes`) is gone.
  - `summon-smooth`: "Reveal all" became "Flip all"; a new hero's sealed card has no face to decode, while a shard card's still waits for
    its sheet.
- **Test run:** `npm test -- summon`: 65 pass, 0 fail. `npm run typecheck` and `npm run web` pass.

## Shots and the clip (`node tools/summon-flip/shots.mjs [--clip]`)

The shots are at 393x852, 360x780 and 412x915 at DPR 3, in `docs/samples/summon-flip/`:

- an ordinary ten-stone draw face down (`ten-down`), five tapped (`ten-half`), all turned by Flip all (`ten-all`), and the screen back
  (`ten-after`);
- a ten-stone draw made lucky by the automation's own hook (`__forceLucky`), so it brings new heroes: their gold backs (`lucky-down`),
  nine turned to sealed faces with no reveal yet (`lucky-sealed`), the reveal after the last turn (`lucky-reveal`), and the screen back
  (`lucky-after`);
- a single stone face down (`single-down`) and turned (`single-up`).

Every check passes at all three sizes:

- nothing turns by itself in two seconds;
- the stage hides the rest;
- five taps turn five;
- Flip all turns every card;
- a gold back for a new hero;
- no reveal while a card is down;
- the reveals after the last turn;
- the screen back after them;
- no page errors.

The clip, `flip-393.mp4` (393x852, 48 s), is the lucky ten-draw: face down, two taps, Flip all, then each new hero's reveal.

## Cost (`tools/summon-smooth/measure.mjs --runs 3`, CPU x4)

`measure.mjs` now taps the single draw's card (it used to turn by itself) and waits for the stage to be let go before it calls a draw
settled.

The "cards" window for the ten-draw is longer now: it runs from the draw to the last card turned, which now waits for Flip all's press.
The figures:

MEASURE_TABLE

Stale already, and not changed: `tools/summon-result-checks.mjs` tests the card layout SUMMON-SHOW replaced (`.summonCaption`,
`.resultReward`).
