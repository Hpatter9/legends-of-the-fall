# First steps (FIRST-STEPS): a guided first run

The owner: "We need a tutorial for the game. There isn't anything for a new player to know what to do."

## What a new player meets with no guide (the fresh save, by hand)

Played at 393x852 on the build before this one (0.636.0): storage cleared, touch events only, nothing set through `__game`. Every moment a
new player would not know what to do, or what something means:

1. **The starter pick.** Two bands of three; clear enough. The chips (SHIELD, SWORD, BOW, SAMURAI) are not explained, but nothing hangs on
   them yet.
2. **Straight into wave 1.** The ten hearts at the top left, the "vs Orc Warband · Weak to Trickster and Marksman" chip and the Runes pull
   bar are not explained. The big Fight! button is lit with no hero on the field. The hint over the bench says to Hire, and that is all.
3. **The first hire.** The bubble "Drag your heroes onto the blue tiles" comes up over the board, but nothing shows *how*: no motion from the
   card to a tile, and nothing says the card on the bench is the hero to drag.
4. **"Press Fight!"** came as a bubble over the bench card that still had to be dragged: it hid the very thing still to do.
5. **The first fight.** The mana bar (3/10), the Heal orb with its "3", the SPELL switch, the ADVANCE button, the skill chips with their SP
   and the locked ones (Lv 10, Lv 20) are not explained. The spell's bubble never came: a new save has Auto spells on, so Heal was cast for
   the player and the bubble's moment (mana at 3) had gone. A new player never learns the king casts at all.
6. A bubble left open by a stray tap carried on into the next wave; the bubbles never block, so the fight went on under them.
7. **The wave's end.** The won card goes by in two seconds; a "First Blood" achievement toast says to claim crowns and stones, but not where.
8. **Wave 2.** One bubble put Hire, merge by drag, merge by tap, the grade cap and Auto merge in four lines, over the bench and Fight!.
9. **Merging.** Nothing says when a pair is ready; the player has to know to drag a card onto its twin.
10. **The trait chips** ("Samurai 1/2") are not explained until the first army is beaten.
11. **The road's events.** "The crown drinks 5 of your lives": the lives have not been told (their tip comes only once a life is lost).
12. **Home in the middle of the run.** The bubble said "Tap Choose your battle to send your heroes out", while the run waited under
    Continue: a new player would start over.
13. **The camp.** Five tabs (one locked), Trial and Daily, crowns, stones and a trophy with a badge: nothing says where to go first. The War
    Room opens with its Weaknesses card (good); the Heroes and Recruit tabs have their own cards once opened.
14. That heroes keep their levels after a run is said only on the run's recap.

## What was built

A guided first run of coach marks, then a short tour of the camp, each one step at a time. A mark is: the page dimmed but for the one
thing to do (and, for a drag or an aim, the field), a brass ring on it, a pointing hand (a stand-in; FS1 in
[first-steps-art-prompts.md](first-steps-art-prompts.md)), and a small standard ornate card beside it with a title, one or two short lines,
"Skip tutorial" and, where the step only tells, "Next". The step waits for the player to do the thing, then the next comes.

| # | Step | Lights | The line | Done by |
|---|---|---|---|---|
| 1 | Hire a hero | Hire | Gold hires heroes from the band you chose. Tap Hire. | a hire |
| 2 | Set them on the field | the bench card (the hand drags it to a free tile) | Drag your hero up onto a lit blue tile: those are your side of the field. | a hero on a tile |
| 3 | One more | Hire | There is gold for a second hero. Tap Hire again. | a hire (passed over with no gold) |
| 4 | Front and back | the bench card | Drag this one onto a tile too. Fighters stand nearest the foe; shooters do best behind them. | the bench empty |
| 5 | To battle | Fight! | Press Fight! when you are ready: from here your heroes fight on their own. | Fight! |
| 6 | Your king's magic | the Heal orb (the hand drags it onto the heroes), the fight **held** | The fight waits for you. Drag Heal onto your heroes, or tap it and then a tile. | a spell cast |
| 7 | Spells on Auto | the SPELL switch | While SPELL is lit, your spells cast themselves. Leave it on, or cast by hand. | Next, or the switch |
| 8 | Your heroes' skills | a skill chip | Each hero casts its skills on its own, paid from the bar under its face. Tap a skill to read it. | Next, or the skill's sheet |
| 9 | Ten lives | the hearts | The run has ten lives. A fallen hero rises after five seconds for one; with none left, the fallen stay down. | Next |
| 10 | Spend the spoils | Hire | Each win pays gold, and the gold carries over. Hire again. | a hire |
| 11 | Into line | the bench card | Drag the new hero onto a tile. Up to five can stand on the field. | the bench empty (passed over when no tile takes it) |
| 12 | Traits | the trait chips | Heroes who share a trait fight better together; these chips show which are working. The first marks with ▲ a hero this army is weak to. | Next |
| 13 | Again | Fight! | Press Fight! for the next wave. | Fight! |
| 14 | The road ahead | Home | Win every wave to beat the army; its warlord comes last. Between waves, hire, merge and move your heroes; Home keeps the run for later. | Next |
| — | Merge a pair | the bench card of a pair (the hand drags to its twin) | Two of the same hero make one stronger. Drag one onto its twin. | a merge (whenever a pair is first ready in the run) |
| — | Your run waits | Continue, on the camp | The run is kept where you left it. Tap Continue to march on. | the tap (on the camp mid-run) |

Then the camp, once the first run has ended, each the first time it matters, one at a time:

| Step | Lights | The line | When |
|---|---|---|---|
| Achievements | the trophy | Deeds done pay crowns and summoning stones. Tap to claim them. | something to claim |
| Your heroes | the Heroes tab | Heroes keep their levels after a run. Their gear, skills and rank are in the Heroes tab. | the first camp after the run |
| Summoning | the Recruit tab | You hold summoning stones. Spend them in Recruit for new heroes. | stones held |
| The War Room | Choose your battle | Choose your battle: every army, its tiers and what it is weak to. Win stars to open more. | on the Battle tab |
| The Daily | the Daily | A new battle every day, the same for every player. Try it whenever you like. | on the Battle tab |
| The Castle | the Castle tab | The Castle is open. Tap it to raise your first building. | the Castle open |

### Folded into what was there

- The tabs' own cards (`tutorialRules.ts`: the tavern, Summoning, Weaknesses and the tiers in the War Room) follow the tap on the camp's mark:
  the mark says where to go in a line, the card that opens says what is there. Nothing is said twice; a mark waits while any card is up.
- The old speech-bubble tips the guided run says better (`home`, `deploy`, `fight`, `mana`, `skill`, `summon`, `retry`, `crowns`) are
  counted seen while it is on (`COVERED_TIPS`, `tips.cover`); the rest of the bubbles wait until the run's steps are over, and none shows
  while a mark is up (`tips.quiet`). A hero's quip is let go while a mark is up.
- The fight is held for the first spell alone, with the unlock tutorials' own pause (`pauseFight('tips')`); the rest of the fight runs.

### Skip, replay and old saves

- **Skip tutorial** is on every mark; it asks once more ("Skip the tutorial? ... You can replay it any time from Settings › Tutorials"), then
  no mark shows again and the old bubbles are counted seen too.
- **Settings › Tutorials › Replay the tutorial** starts it again: the next army run is guided from its first deploy (a run under way picks
  up where it can: steps with nothing to do are passed over), then the camp.
- **Old saves** (`settleFirstSteps`, on load): a save with no `Meta.firstSteps` is guided only if it is still at its starter pick or has
  done nothing (no star, no army beaten, no stone pulled, no hero with XP). Any other has played past its first run and never sees it.
  `Meta.firstSteps` is optional (`{ done, ran?, off? }`); no save version bump. A stored record that is not one is dropped and settled afresh.
- **The first run's end** (`ran`): its last wave lost, the army beaten, or the camp with no run waiting after the first Fight!. Later runs
  are not guided.

## Where it lives

- `src/firstStepsRules.ts` (pure): the steps (`STEPS`, `RUN_ORDER`), the screen the page reads (`CoachScreen`), which step is due
  (`currentStep`), what passes one over (`settleScreen`), what finishes one (`finishStep`), skip, replay, old saves (`settleFirstSteps`), and
  where the card goes (`placeCoach`: beside the lit thing, never over it, clear of the tiles a hero is dragged to and the heroes a spell
  is aimed at where it can be).
- `src/firstSteps.ts` (the page): the coach (`coach`): reads the screen a few times a second, draws the dim with its holes, the ring, the
  hand and the card (the standard ornate menu, `asked` so the popup guard leaves it alone), holds the fight for a step that pauses, and
  swallows taps outside the holes (a capture on the window, before the page or the board hears them). `src/firstSteps.css`.
- `src/main.ts` (`bindCoach`, `coachScreen`, the events: a hire, a merge, Fight!, a spell cast), `src/home.ts` (`coachInfo`),
  `src/tips.ts` (`quiet`, `cover`, `skipAll`), `src/tutorialView.ts` and `src/settings.ts` (Replay the tutorial), `src/quipView.ts`.
- `test/first-steps.test.ts`: the steps' words, the first deploy, the passes, the held spell, the merge, the camp's order, mid-run, skip,
  replay, old saves and the load, and the card's place at 393x852, 360x780 and 412x915.
- `tools/first-steps/walk.mjs`: a fresh save played through the whole guided run by touch, each mark photographed and checked (the card off
  the lit thing and on the screen, a tap elsewhere swallowed). `contact.py` makes the contact sheet.

## Checks

- `npm run typecheck` passes; `npm run web` builds.
- Tests: `npm test -- first-steps ui-standard tips pause-tips quips settings popup-guard phone-back meta starter first-hour` (124 pass,
  among them the 23 of `test/first-steps.test.ts`).
- **The walk-through** (`node tools/first-steps/walk.mjs`): a fresh save played by touch through the whole guided run and the camp's tour,
  at 393x852, 360x780 and 412x915; every check passed at all three (each card off its lit thing and on the screen, a tap off the mark
  swallowed). A run shows only the steps its game calls for (no gold for a third hire, no pair: those are passed over), so the 393 shots
  are from two walks put together (`combine.py`): [docs/samples/first-steps/](../samples/first-steps/), one a step (`01-...` to
  `20-...-393.jpg`), `steps.json` and the contact sheet [contact-393.jpg](../samples/first-steps/contact-393.jpg). The 360 and 412 shots
  were looked at and not kept.
- Not photographed: "Your run waits" (the camp mid-run: seen by hand on the way, and tested) and "The Castle" (it needs the Castle's stars;
  tested).

What the walks found, and was fixed on the way: the hand at first pointed to the middle of the tiles, which the first hero already held (it
now shows a free tile, never one behind a standing hero); a third hire that was a lower-grade copy of a hero already on the field could be
neither placed (one of each) nor merged, and "Into line" waited for it (a drag step is now passed over when no tile takes the hero); a
hero's quip started just before a mark lay over its card; the Spell switch was not where the coach looked.

## FIRST-STEPS 2: a lone copy

The owner's call on the open point: hiring a copy of a hero who stands on the field at another grade leaves a hero that can be neither
placed (one of each) nor merged until another of its grade comes. The first time a save's bench holds one, in any run (the guided run or
long after it, as most players meet it), one mark lights that bench card (the game already badges it "On field"): **A lone copy**, "A copy
merges only with another of the same grade. Hire one more like it to merge them, or drag it to Recycle for gold." Next, a merge, or the copy
put right (merged, recycled or placed) finishes it; it is told once a save. It is a step like the others (`lone`, part `any`, in
`firstStepsRules.ts`; the card found by `Game.coachLone`): a skipped tutorial and an old save never show it, Replay shows it again. In the
guided run, "Into line" is passed over for it. No mark stops an auto-replay. Tested in `test/first-steps.test.ts`; photographed in place by
`node tools/first-steps/lone.mjs` at 393x852, 360x780 and 412x915 (`docs/samples/first-steps/lone-<w>.jpg`; the ring on the card, the card
clear of it and on the screen: all passed).

## Still open (for the director)

- (A copy at a lower grade: answered by the owner, FIRST-STEPS 2 below.)
- **Art.** The pointing hand is a CSS stand-in until FS1 lands ([first-steps-art-prompts.md](first-steps-art-prompts.md)).
- The road's events, the run's recap and the result card are not coached: each reads well on its own.
