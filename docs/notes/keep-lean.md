# KEEP-LEAN: keep only what this fight can draw

MEMORY-CLIMB left the most a long session holds on the graphics card at about 410 MB (the varied mode's ceiling). That is too much for a
mid-range Android phone, where losing the graphics context is what FREEZE-FIX guards. The director asked for the kept set to hold only
the sheets the fight can actually draw, with the rest let go between fights, never in one, and the ceiling well under 300 MB.

## What held the memory

At the 0.765.0 ceiling (varied, fight 30, 413 MB):

- **The kept set, 161 MB.** These are WAVE-DELAY's sheets, held on the card for good whatever the fight could draw. The ten royal spell
  atlases (`spell-sheet-<session>`, about 92 MB) are drawn by hero skills, painted ultimates, foes and a few king's spells. The four core
  Blender atlases (`bfx-px-0`, `-1`, `-91`, `-92`, about 51 MB) hold the KING-FIRST spells and the aura pools. The glows, the aura atlas,
  the painted sheets and the king's are small and drawn in every fight.
- **The fighters' sheets, about 160 MB in 61 files.** That was three or four fights' parties and armies, not one. A past fight's sheets
  were only let go by Pixi's own tidying, which waits a minute unused and runs every thirty seconds. The hi-res foe sheets (up to 9 MB
  each) never joined a kept group, so even EIDOLON-SMOOTH's group swap did not mark them.
- The rest was steady: sheets by file about 55 MB, canvases 28 MB, baked sections 4 MB.

## The rule

All of it is in `render/texReadyRules.ts` (pure) and `render/texReady.ts`.

**The large kept sheets are lean** (`LEAN_SHEETS`, `leanSheet`, about 103 MB):

- the four spell atlases of 9 MB and more: `g-spells` 23, `f-martial` 18, `a-toolkit` 10, `h-kings` 9;
- three of the core Blender atlases: `bfx-px-0` 17, `-91` 16, `-92` 10.

The six small spell atlases (4 to 6.5 MB each, 32 MB in all) and `bfx-px-1` (the aura pools, drawn in every fight) stay kept as before.
A first version made every spell atlas lean. In WAVE-DELAY's hand-played waves the small ones were then handed over mid-fight: sheets a
fight drew without its record saying so (an ultimate's full show by hand, a merged hero's skills). Keeping those 32 MB costs little and
keeps that from happening.

A fight keeps a lean sheet when either of these holds:

- it is **predicted** for the fight (`predictKept`), from:
  - every hero of the run, on the field or the bench, since any can be swapped in;
  - the board's units, foes included;
  - the king's castable spells (`kingCastList`);
  - the run's army.
- it was **drawn** in this fight or the one before (`KEEP_RECENT`, 2). This is the safety net for anything the record missed:
  - `spellFrames` and `bfxFrames` mark their sheet as drawn (`touchKept`);
  - a sheet drawn once and not predicted stays for the next fight, then goes if nothing draws it.

Every other kept sheet (glows, auras, painted sheets, the king's, the fighters' groups) is kept as before.

**What a content draws is recorded, not guessed.** `node tools/keep-lean/record.mjs` writes `render/keptNeedsData.ts`:

- each of the 70 heroes fights the orcs alone at level 34, its skill and ultimate filled every five seconds;
- each army is met by two heroes in turn;
- each of the 80 royal spells is cast in a knight's fight (Resurrect and Phoenix need a fallen hero and are left to the recent-use rule);
- the page's clock is stepped by hand, with real time between steps so an ultimate's show is not held back;
- what every fight drew is `always`, what the orcs drew in every hero's fight is the orcs', the rest a hero's or a spell's.

It found:

- **`h-kings`** (9.4 MB) was never drawn: the king's spells now use the painted sheets.
- **`bfx-px-0`** (16.7 MB) is almost never drawn (four heroes).
- **`bfx-px-91` and `-92`** are drawn only for the KING-FIRST spells a loadout carries.
- **`a-toolkit`, `f-martial` and `g-spells`** are drawn by 38, 23 and 20 of the 70 heroes.

A starter party (knight, archer, wizard, Heal and Meteor, the orcs) keeps one of the seven lean sheets (`f-martial`). Re-run the recorder when a hero, spell or army is added or its looks change.
Until then the recent-use rule covers the new one from its second fight.

**Letting go: between fights, never in one** (`mayLetGo`).

- **On the board:** on its quiet frames (the deploy, MARCH-STUTTER's still frames), at most three a frame (`LET_GO_PER_FRAME`). A frame
  that lets one go hands none over.
- **At the camp:** as the board is left for it (the camp stops the board's loop with no frame of its own: `main.ts` calls `readyStep`
  there), all at once, since nothing of the board is drawn.
- **What goes:**
  - each lean sheet this fight does not keep;
  - each fighter's sheet let go from its group (`LET_GO`);
  - any fighter's sheet (`art/units/`, `fighterSheetUrl`) that no group keeps.

  The last two go only once undrawn for three seconds (`LET_GO_MS`, read from Pixi's own last-drawn time, `staleSheet`). A fighter
  marching off or still on the screen is never taken from under it.
- A lean sheet not kept is also left to Pixi's own tidying (`autoGarbageCollect`).

**Warming: what becomes needed goes up before the fight.**

- Out of a fight the prediction is looked at again three times a second (`keptNeed`), so these are warmed on the deploy's quiet frames,
  one a frame, before the fight starts:
  - a hero hired or swapped in;
  - a spell set in the loadout;
  - the next wave's board.
- The march hand-over keeps MARCH-STUTTER's rule: sheets are handed over only on its still frames.
- In a fight nothing is handed over or let go (WAVE-DELAY's rule).

`test/keep-lean.test.ts` holds the rule:

- the lean ids;
- predicted and recent sheets kept, the rest dropped;
- the prediction from heroes, spells and the army;
- the recorded data names only real sheets, heroes and spells;
- the starter fight's few;
- the three-second stale rule;
- letting go only between fights;
- a fighter's file.

## Before and after

`tools/memory-climb/climb.mjs` at 393x852, CPU x4, MB on the graphics card after each fight. Before is 0.765.0 (MEMORY-CLIMB's
after); after is this branch. The tool now also lists the fighters' sheets on the card, each with its seconds since drawn, and the kept
set's state (`window.__kept`, under automation only).

| mode | before | after |
|---|---|---|
| varied (30) | 148 198 253 293 303 285 260 286 299 313 322 336 322 354 354 364 346 357 329 348 354 365 362 353 368 388 370 405 407 413 | 148 169 185 179 181 186 184 197 209 193 194 199 203 210 220 200 190 193 188 197 214 199 191 198 193 204 211 196 191 196 |
| waves (16) | 257 265 266 268 268 269 270 269 270 270 271 272 273 274 278 269 | 192 200 201 202 203 204 198 204 201 201 202 203 203 204 212 197 |
| same (16) | 107 134 148 148 148 148 152 152 158 163 202 226 226 226 229 225 | 111 134 151 151 151 149 173 171 173 172 186 185 185 184 188 185 |

- **The ceiling:** 413 MB before, 220 MB after (the varied mode's fifteenth fight; the waves mode's worst is 212). Both are flat after
  the first few fights.
- **Varied, at the end, after:**
  - the lean sheets the party draws: `a-toolkit`, `f-martial` and `g-spells`, 51 of the 103 MB;
  - the small spell atlases and `bfx-px-1`, 41 MB, kept as before;
  - the fighters' sheets, the current fight's only: 13 or 14 files, 29 to 47 MB, against 61 files and 160 MB.
- **Each step's share,** measured as it was built (varied, its last fights):
  - every spell atlas lean: 413 down to about 350;
  - letting past fighters go on the deploy's quiet frames: about 330;
  - letting them go at the camp too (where the tool, like a player between runs, spends the time), and the hi-res foe sheets no group
    held: about 190;
  - the small spell atlases kept again (the final rule): about 200, worst 220.
- **Page errors:** none in any run.

TIMING
