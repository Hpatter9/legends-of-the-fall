# TUTORIAL-REFRESH: the tutorials brought up to the game as it stands, and the coach card's buttons

The owner: "update the tutorial with all the new changes. also it shouldnt have such a big skip tutorial button. it should have a next and
skip tutorial buttons. smaller skip though in red."

## The coach card's foot (`src/firstSteps.ts`, `src/firstSteps.css`)

- **"Next"** is the main button, on the right, on every mark. On a step that waits for something done (hire, place, merge, Fight!, cast a
  spell, tap a tab) it stays where it is but **dimmed and shut** (`disabled`, the grey "off" plate at 60%, its title "Do this step first"). I chose dimmed over hidden: the card keeps one shape from step to step, the two buttons never jump, and the line and the lit
  thing already say what to do.
- **"Skip tutorial"** is small and red, on the left: the standard's new danger way out. It still asks once more; the confirm's **Skip** is
  on the oxblood plate too, beside "Keep going".
- **The standard** (`src/ornateMenu.ts`, `ornateMenus.css`, `paintedButtons.css`): `menuFoot` takes `danger` on its way out (small, a
  smaller word, no chevron, the oxblood plate, never the full width) and on its primary (full size on the oxblood plate). The class is
  `omDanger`, listed in `OM_CLASSES` and styled, so `test/ui-standard.test.ts` covers it. The oxblood plate is the painted
  `ui/buttons/plate-danger.webp` the other danger buttons wear.

## The audit

Every line, step and target of the guided run (`src/firstStepsRules.ts`) and the unlock tutorials (`TUTORIALS` in `src/tutorialRules.ts`)
was read against the game at 0.701 and the release notes since the tutorials were last touched (0.698), and back to 0.640 for what the
lines name. Every point and target was checked to be on the page still (a test now does this).

**Changed** (what each named that is gone or moved):

| Tutorial | Was | Now |
|---|---|---|
| First steps, "Your king's magic" | the spell button "low on the left" | low on the right (COMBAT-KING) |
| First steps, "Merge a pair" | drag one onto its twin | tap the one wearing a rising star, or drag it onto its twin (0.687) |
| First steps, "Your heroes" | gear, skills and rank "in the Heroes tab" | tap a hero on the field in the Heroes tab (the Hero Field) |
| First steps, "The War Room" | every army, its tiers | the war table: tap an army's camp; the quest board waits by the keep |
| First steps, "The Castle" | tap it to raise a building | tap it, then a glowing + on the map |
| A second spell slot | "the Spell switch casts them for you" | the spell button's fan, low on the right; spells cast by hand alone (KING-FIRST 6) |
| The Eidolons | "a summoner waits in the Recruit tab" | the Summoner's plaque in the Recruit tab's Sanctum |
| Rune Auto | runes "floating over the bar" | floating above the panel (0.686) |
| The Chapel | "once it stands, the Spells tab opens" | the King page is open from the start; the Chapel's rooms: Vigil and Last Rites |
| Talent points | "its Progression page in the tavern" | tap the hero on the Hero Field, its Progression page |
| The War Horn | "sits by the board", tap to call the strike | low on the left; tapped full, the fight holds and the Eidolons float out to choose (0.687) |
| Ultimates | "its portrait glows" | the gold ring fills, flares and pulses ULT; Auto is top left (0.675) |
| Auto merge | shows "on the bench" | over the bench; a ready hero wears a rising star and a tap merges it |
| The Hero Field | (already the field) | rows dragged along, a hero's sheet to upgrade, gear and spend talents, the crowd of the locked |
| Weaknesses | "on its card" | tap its camp on the war table |

**Added:**

- **The quest board** (`quests`, a new page moment, `'quests'`, offered as `openBoardPage` opens the board): six papers under way at once, a
  paper counts only once read, stamped Complete when done, claimed and torn down, its place filled the next time the board is opened.
  `newer`, so a save from before is told once.
- **Each Eidolon's mark** (`eidolonMarks`, at a fight once the horn is held): 0.694's riders (Askel burns and weakens, Nivra freezes,
  Voltara stuns then slows, Gorm shields, Aurelan heals and blinds, Vaelkhar falls hardest) and the Blinded ailment (every blow misses).
  `newer`, so a save that already holds the horn is told once. Its picture is the lit horn: the Blinded icon is still only in
  `art-source/eidolon-riders/` and not yet cut for the game.

**Checked and left:** the pause, the daily, the Castle, the Nemesis War, duels, second skills, Auto place, summoning, the Dark Council,
hunts, spare or slay, the tiers, the Hall of Heroes (since 0.698 on the Castle tab), the Weekly Trial (gone since TRIAL-GONE) and the Shop. The battle vistas
(0.697) and the falls (0.699) are looks only, with nothing to teach. The ids of changed tutorials are kept, as saves record them (the Hero
Field's is still `tavern`).

**Outside the tutorials, noticed:** the Chapel's building card in `src/castle.ts` still says it "Opens the Spells tab"; the King page has
been open from the start since KING-FIRST 4. Left for its owner.

## Tests (`test/tutorial-refresh.test.ts`)

- No tutorial or mark names the Roster, Upgrade all, the tavern or the Spell switch; none puts the spell button on the left.
- Every `point` a tutorial lights, and every thing the guided run lights (`q('...')` in `firstSteps.ts`), is still put on the page: its id
  written in the page or a source file, its class set by one.
- The quest board's tutorial is due as the board first opens, and `openBoardPage` offers it; each Eidolon's mark opens only with the horn.
- The coach's foot: Next on every mark, shut where the step waits; Skip with `danger`; the confirm's Skip `danger`; the standard's
  `omDanger` named, styled small and on the oxblood plate.

`npm test -- tutorial first-steps pause-tips ui-standard quest`: 179 pass.

## Tools

- `node tools/tutorial-refresh/shots.mjs` (new): at 393x852, 360x780 and 412x915, a fresh save's first mark (Next shut), the skip confirm,
  and every changed or new card from Settings › Tutorials, with checks (Skip red, narrower than Next and on its left; Next shut on a waiting
  step; the confirm's Skip red; each card on the screen). Shots in `docs/samples/tutorial-refresh/`.
- `tools/first-steps/walk.mjs`: a new game now picks its king first (KING-FIRST), so the walk does too; it presses Next only when it is
  open; `CLIP=<file.mp4>` films the 393 walk and `STOP_AFTER=<n>` ends it after n marks. The walk's shots for this change are in
  `docs/samples/tutorial-refresh/walk/`, and `first-steps-393.mp4` films the first steps.
