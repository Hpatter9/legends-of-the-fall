# FIRST-HOUR-2: the first hour, quieter and plainer

The fixes from the new-player review (`docs/notes/new-player-review-1.md`) that needed no design call (1 to 9), then the owner's two answers
(A: the War Council's pick stays a band to hire from, and says so; B: the first runs' party is easier to fill) and a part ready for
CASTLE-GATES (C: each coach card waits for its feature to be open).

## 1. One card a fight in the first runs

`src/firstHourRules.ts`. A save is in its **first runs** while the guided run is on, or until `FIRST_RUNS` (3) army runs have begun
(`Meta.runsBegun`, counted once a run by its seed in `startRun`, `countRunBegun`). A new save starts the count at 0; a save from before
has no count and is past its first runs, so nothing changes for it.

- In the first runs at most one card stops a fight (`fightCardCap`, `mayStopFight`). `main.ts` keeps the fight's list (`fightCards`,
  emptied at each fight's start): the coach's mark (through the coach's new `shown` hook), the Decree's first card (`'decree'`, and never
  while a coach card is up) and the unlock tutorials all count. A coach mark meant for a fight waits for a fight with room
  (`roomInFight` in `firstStepsRules.ts`); off a fight it is never held back.
- The unlock tutorials meant for a fight's start are told on the deploy screen instead in the first runs (`dueAtDeploy`, `dueAtFight`
  in `tutorialRules.ts`), still two at most (`WAVE_CAP`).
- Moved to where they apply: the **Pause** and the **Daily** are told on the camp (`at: 'camp'`, raised by `home.ts` as the Battle tab
  shows; the Daily not at all when the guided camp tour already showed it); the **talent points** on the Hero Field (`at: 'tavern'`,
  where a hero is tapped for its Progression page).
- Guided-run steps cut: the coach line about Auto ultimates (`spellAuto`: there is nothing to switch until a hero has an ultimate) and
  the coach's Decree step (the Decree's own first-time card already says it, so it was said twice). The skills step moved to wave 2's
  fight, so wave 1's fight has only the spell's mark.

The order now: wave 1's deploy (hire, place, hire, place, fight), wave 1's fight (the spell, one card), wave 2's deploy (the lone copy
and Recycle, merge), wave 2's fight (skills), then the camp's tour; the Pause and the Daily on the camp, the talents on the Hero Field.

**Cards in the first five waves:** see "What the play tool saw" below. A page's cards (the camp's, the Hero Field's) also wait for a hero's
reveal, showing or queued, to close (`offerPageTutorials` asks the reveal's own `revealing()`, handed in by `bindTutorials` so the module stays free of the reveal's drawing); they had come up over it.

## 2. Next is loud, Skip is quiet

`firstSteps.css`: Next keeps the gold primary plate even while it waits for the deed (shut, at 0.88); "Skip tutorial" is a small
underlined word with no plate (`.coSkip`). The words did not change.

## 3. Runes and Recycle

- A new tutorial, `runeFirst`, at the deploy once a rune has first floated over the bar (`Meta.runeMet`, set by `deployTips`): three
  short lines, what it is, drag it onto a hero, drag two alike together. The old speech-bubble tip for runes is marked seen with it.
- The lone-copy line now says where the Recycle spot is: "drag it off the bench onto the Recycle spot for gold".

## 4. Hide what cannot be used yet

Checked: the ULT ring is already hidden on a row whose ultimate is locked (`.fhRow.locked .fhRing`), and the Auto ultimates switch
already hides until `anyUltimate`. What was left was the coach line about Auto ultimates, now gone (above). The "chests on the cart" tip
is reworded: chests wait at the camp, bottom left of the Battle tab (`tips.ts`, `sim/comeback.ts`, `questCompleteRules.ts`). The mana
tip no longer names the SPELL switch (gone since KING-FIRST 6).

## 5. Auto-pick fills every slot

`fillParty` (`sim/suggest.ts`): after the suggester's pick, the open slots are filled strongest first from the rest owned (the quest's
own fits in a quest; a Mythic's limits kept). `party.ts`'s Auto-pick calls it. The review's shut March ("1 more hero needed") could not be
reproduced from the suggester's own rule (it returns every hero when the pool is no bigger than the slots), so this guarantees it
whatever the cause.

## 6. The Overmatched army

`src/campAdviceRules.ts`, reading the War Room's own estimate (`armyChallenge`); no balance number changed.

- When the next army is Overmatched for the party, the camp's "Next army" banner becomes a warning: "<Army>: Overmatched, you are likely
  to lose. First <play the X on Tier / try the Daily / level your heroes>." (`campWarning`, `home.ts`).
- On the army page a red box says "You are likely to lose: ..." with two suggestions (a harder tier of a beaten army that is not
  Overmatched, tapping it opens it; the Daily; levelling, with the party's level against the army's). **Prepare Battle** becomes the
  second button there (not the gold primary); the Suggested button is hidden when it would only repeat the same tier.

## 7. One class vocabulary

Two systems meet: the **role** a hero plays in the line (`roleOf`: Front-liner, Striker, Shooter, Caster, Support; shown on the
starter pick and in the Council's role chips) and the **class trait** armies are weak to or resist (`classOf`, the second trait:
Guardian, Marksman, Warden, Arcanist, Assassin, Beast...). They are truly two systems (a Warden is a Support by role, a Banneret a
Front-liner with the Warden's class), so they were not merged; they are shown side by side wherever a hero is chosen, so a player can
match a hero to "Weak to" (`src/classWordsRules.ts`):

| Hero | Role · Class |
|---|---|
| Paladin | Front-liner · Guardian |
| Inquisitor | Caster · Arcanist |
| Cleric | Support · Warden |
| Beastmaster | Striker · Support |
| Mercenary | Striker · Assassin |
| Ranger | Shooter · Marksman |
| Knight | Front-liner · Guardian |
| Minotaur | Front-liner · Beast |
| Banneret | Front-liner · Warden |

Where: the starter pick's rows (`roleAndClass`), the War Council's detail line ("Name · Class (card class) · Power"), the hero's live
stats in a fight ("Lv N · Class"), and the army's Weak to / Resists chips on the army page now name the heroes owned of that class
("Guardian (Paladin)"). The Beastmaster's "Striker · Support" reads oddly but is true: its class trait is Support.

## 8. A title beat; the first fight's camera

`src/titleBeat.ts`: before the king pick on a new save, a standard ornate card over the starter's backdrop: "A tale of the fall",
**Legends of the Last Keep**, one line of story, "Begin". Not on seeded test pages.

The camera: the wide first shot is not a setting. The follow camera frames both lines until they meet (`combatRange` in
`render/followCamRules.ts`) and then closes in; that is a rule every fight shares, so it was left alone.

## 9. Art

`docs/notes/first-hour-2-art-prompts.md` (the opening backdrop and the summon dais), with rows in `docs/art-needed.md`. Nothing painted
in code.

## A. The warband: the War Council's words

The owner keeps the pick as it is ("i like having to hire heroes and merge, not always having everyone out there is a choice"): the heroes
chosen are the band a run hires from, not a party that starts on the field. The words now say so:

| Where | Was | Now |
|---|---|---|
| The War Council's head (`index.html`) | THE LAST KEEP / War Council | CHOOSE YOUR WARBAND / War Council |
| Its power | Party Power | Warband Power |
| Its button (`party.ts`) | ⚔ March to battle | ⚔ March with this warband |
| Its foot line | 5 of 5 ready / 2 more heroes needed | Warband of 5: hired in battle / Choose 2 more for the warband |
| Auto-pick's hint | Draft a party with... | Draft a warband with... |
| Its first-visit card (new, `warband`) | none | **Your warband**: "Choose the heroes you can hire in this run. None of them starts on the field." "In battle, gold hires them one at a time from this band; two of a kind and grade merge into a stronger one." |
| The deploy's first line (`main.ts`) | no heroes yet: hire two | Hire from your warband |

## B. The first runs fill their party more easily

`src/sim/firstHires.ts`, behind its switch (`FIRST_HIRES`) and side stream (`HIRE_SALT`). A run marked `Run.easyStart` (a new save's first
runs, `easyStartFor`: the guided run, laid as the camp's board on the first load, and the runs begun while `firstRuns` holds) hires so:

- never a copy while a hero of the band is not yet held: the draw is from the band's kinds the run lacks (`freshHire`), on its own stream;
  once every kind is held, the ordinary draw, so copies come to merge. One of a kind stands on the field, so a band of three fields three:
  a new save owns three heroes, and its first run can field no more than three whatever it hires;
- the Hire's price rises by `EASY_STEP` (2) a hire, not `SUMMON_STEP` (5): 30, 32, 34... against 30, 35, 40...

A run without the mark (every later run, the recorded fights, the tools and tests) hires exactly as before; a test writes the old draw out
and holds it to it.

Measured with the play tool on a fresh save (393x852, the first king, The Holy, one run each; `docs/samples/first-hour-2/393/` before,
`docs/samples/first-hour-2/hires/` after). Heroes on the field at each wave's Fight!:

| Wave | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10–15 | The run |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Before | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2–3 | 3 | 3 | lost at wave 15, all 10 lives spent |
| After | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | the Orc Warband beaten, 2 lives spent |

The band's three stand from wave 2, not wave 9 (three is the most a new save can field). One play each, so the run's end is a sample, not a
rate; the party size by wave is the rule's own doing.

## C. Coach cards wait for their feature (ready for CASTLE-GATES)

CASTLE-GATES (on its own branch) opens the summoning, the Heroes tab, the spells, the relics and the Eidolons by building. `src/featureGate.ts`
holds a stand-in `featureOpen` (every feature open, the game as it is) and `shutFeatures`; when CASTLE-GATES lands it becomes theirs
(`sim/castleGates.ts`) and nothing else changes. A coach step names the feature it teaches (`CoachStep.needs`); the page tells the coach
which are shut (`CoachScreen.shut`), and a step whose feature is shut waits. The spell's mark is now loose and needs the spells: it comes
the first time a fight has a spell ready with the spells open, in the guided run (the first fight, as before, while they are open) or any
run after (once the Mage Tower stands), never on a fixed wave, and it no longer goes for good when a fight ends without a cast. The mana
tip asks `featureOpen(meta, 'spells')` too. (CASTLE-GATES' own edit of `firstStepsRules.ts`, `spellsShut`, is covered by this and can go.)

## Tests

New: `test/first-hour-2.test.ts` (the first runs and the card cap, the coach's room in a fight, the tutorials moved, the rune card, the
coach's buttons, Recycle and the chests' words, the title card before the king pick, the class words, `fillParty`, the Overmatched
advice with the estimate unchanged, Prepare Battle as the second button).

Changed, because the director's brief changed what they checked: `first-steps` (the guided run's order without `spellAuto` and
`decree`, skills in wave 2), `pause-tips` (Pause and Daily on the camp, talents on the Hero Field), `decree-explain` (the Decree card's
condition now also asks for room in the fight; the coach no longer repeats it), `first-hour` (the mana tip names the spell button),
`quest-complete` (the chest waits at the camp). For C, `first-steps`: the spell's mark is no longer let go when a fight ends without a
cast (it waits for a later fight with the spells open), and a test of the gate was added.

## What the play tool saw

`tools/new-player/play.mjs` (from the review, now with `SIZE=` and the title card), a fresh save played by touch at 393x852 for one run
(The Holy, the first king); 58 shots and the log in `docs/samples/first-hour-2/393/`. The cards it met in the first five waves:

| Where | Cards |
|---|---|
| Wave 1 deploy | Hire a hero, Set them on the field, One more, Front and back, To battle (5) |
| Wave 1 fight | Your king's magic (1) |
| Wave 2 deploy | Ten lives, A rune (new), Spend the spoils, A lone copy, Traits, Again (6) |
| Wave 2 fight | Your heroes' skills (1) |
| Wave 3 deploy | The road ahead, a speech-bubble tip, Merge a pair (2 cards and the tip) |
| Wave 3 fight | Your Decree is ready (the Decree's card) (1) |
| Waves 4 and 5 | none |

Sixteen cards and one tip, against the review's eighteen; but **three stop a fight, one in each of the first three fights**, where the
review met four inside the first fifteen seconds of the first fight alone. The Talent points card now comes on the Hero Field after the run
(it did there, shot 051), and the Pause and the Daily on the camp once the first army is beaten (the bot lost the Orc Warband at wave 15
with three heroes on the field, the hire economy the owner is deciding, so the scripted shots show them).

`node tools/first-hour-2/shots.mjs` (saves in `saves.ts` beside it) takes each changed screen at 393, 360 and 412, as
`docs/samples/first-hour-2/<scene>-<width>.jpg`: `title`, `starter` (roles and classes), `coach` (Next loud, Skip quiet), `camp` (the
Overmatched line), `army` (the risk box over the second button, the class chips naming the heroes owned), `council` and `council-auto`
(Auto-pick filling the five), `warband-card` and `warband` (A's words), `camp-pause` and `camp-daily`, `rune` (the first rune's card at a deploy).

## Checks run

`npm run typecheck` (clean), `npm run web`, the related tests and the full `npm test` (3914 of 3914 pass with A, B and C); the shots above,
looked at at each size. The mana tip keeps "you begin with Heal" (`spell-slots` checks it).
