# NEXT-FIGHT: the camp points at the fight the party is most ready for

The director's brief, after FIRST-HOUR-3's walk 3: the bot won the Orc Warband's Hard tier and was then sent to its Elite (Overmatched; the
Orc Warlord's wall at wave 15) three times running, while the Undead Legion's Normal stood open. After a win, the camp's "enemy below", the
war table's glowing camp and the battle button's suggestion should point at the fight a player is most ready for, by the game's own
readiness rating, with no balance number changed. Also, the coach's card must not cover the "tap a tile" line or Advance while a spell is
aimed.

## What sent walk 3 to the Elite

With no run in progress, the camp's "enemy below" and the glowing camp were already the Undead Legion after the Hard win: the first open
army not cleared, and the Orcs' Normal counts as cleared. Three things led past it:

1. **The win's focus.** `armiesFocusAfterClear` opens the war table on the army just beaten when the clear earned a chest. The Hard win
   earned one, so the Orcs' page came up.
2. **The army page's tier.** Unpicked, the page opens on the first tier without all its stars: the Elite, Overmatched, though the page
   itself suggested "Hard · Matched" (walk 3, shot 223).
3. **The walk tool** tapped the first camp on the screen, not the glowing one.

## The rule (`src/nextFightRules.ts`, pure)

- **The fights.** For each army open to the save, its first tier that is open and not yet cleared (`openFights`, `tierCleared`).
- **The rating.** The War Room's own estimate, `armyChallenge`: Comfortable, Matched, Stretch or Overmatched.
- **The pick** (`nextFight`). Of the fights not Overmatched, the one the party is strongest against: its strength over the fight's target,
  highest. A tie goes to the army earlier in the campaign.
- **Every fight Overmatched, or no party.** `nextFight` returns null and the camp keeps its old pointer: the first open army not cleared,
  and FIRST-HOUR-2's warning, which suggests the Daily or levelling up.

Read by:

- the camp's "enemy below" (`home.ts`, `drawBattle`);
- the war table's glowing camp (`campStates` takes the ready camp, which glows even when its army's Normal is beaten, since its next tier
  is the fight; `warTableView.ts`);
- a win's focus (`main.ts`, `armyWon`; before the chest's army);
- the army page's tier, when the page is the ready fight's army (`armiesView.ts`).

`test/next-fight.test.ts` covers:

- after the Orcs' Hard win at level 8, the Undead's Normal (Matched) is picked over the Orcs' Elite (Overmatched);
- at level 14, where both are in reach, the one the party is strongest against;
- at level 1, every fight is Overmatched: none is picked, and the camp's warning stays;
- `tierCleared`;
- the glow;
- the four readers.

## The aiming card

While a spell is aimed, the coach card is its title and its button alone ("Cast to go on"; the line and the eyebrow hidden, `.coAim`). It
stands at the foot of the screen, over the heroes' rows, when it fits under every fight control low on the board:

- the spell button;
- its "tap a tile" line, `#spellHint`;
- Advance, `#tacticDock`;
- the Auto ultimates switch, `#ultDock`.

Otherwise it stands at the top of the screen, over the HUD bar. It is never in the board's middle third (`aimPlace` in
`firstStepsRules.ts`). On the boards the shots met, there was no room under the controls, so it stood at the top, and the controls, the
line and the foes were all clear (`aiming-393/360/412.jpg`).

## Shots (`docs/samples/next-fight/`)

- `camp-after-hard-*`: the camp after the Orcs' Hard win, "The enemy below · Undead Legion".
- `war-table-*`: the Undead camp glowing.
- `war-room-*`: its page, Normal, Comfortable.
- `aiming-*`: the compact card at the top.

All at 393x852, 360x780 and 412x915. They were taken from a copy of walk 3's save by `tools/next-fight/shots.mjs`, which puts the run in
progress away first.

## The walk

From walk 3's save after its six runs, with the run in progress put away and the coach's spell step shown again (`walk/`):

- the bot followed the glowing camp to the Undead Legion's War Room (Normal, Comfortable);
- it marched;
- it won all 15 waves at the first try, with six heroes.

Walk 3 had lost the Orcs' Elite three times from the same save.

The walk tool learnt on the way:

- it taps the glowing camp first;
- `DROP_RUN=1` puts away a run in progress;
- `FORGET=<steps>` shows coach steps again;
- the helper's port is `PORT`. A save is kept per origin, so a walked profile opens on the port it was played on.
