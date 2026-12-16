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

**The large kept sheets are lean** (`LEAN_SHEETS`, `leanSheet`, about 86 MB):

- the four spell atlases of 9 MB and more: `g-spells` 23, `f-martial` 18, `a-toolkit` 10, `h-kings` 9;
- the KING-FIRST spells' two Blender atlases: `bfx-px-91` 16, `-92` 10.

These stay kept as before:

- the six small spell atlases (4 to 6.5 MB each, 32 MB in all);
- `bfx-px-1`, the aura pools, drawn in every fight;
- `bfx-px-0`, the old spells' and ultimates' (17 MB).

A first version made all fourteen lean. In WAVE-DELAY's hand-played waves the small ones and `bfx-px-0` were then handed over
mid-fight: they were sheets a fight drew without its record saying so (an ultimate's full show by hand, a merged hero's skills).
Keeping those 49 MB costs little and keeps that from happening.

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
- **`bfx-px-0`** (16.7 MB) is drawn by four heroes in the record (more by hand-fired ultimates: it stays kept).
- **`bfx-px-91` and `-92`** are drawn only for the KING-FIRST spells a loadout carries.
- **`a-toolkit`, `f-martial` and `g-spells`** are drawn by 38, 23 and 20 of the 70 heroes.

A starter party (knight, archer, wizard, Heal and Meteor, the orcs) keeps one of the six lean sheets (`f-martial`). Re-run the recorder
when a hero, spell or army is added or its looks change; until then the recent-use rule covers the new one from its second fight.

**Letting go: between fights, never in one** (`mayLetGo`).

- **On the board:** on its quiet frames (the deploy, MARCH-STUTTER's still frames), at most three a frame (`LET_GO_PER_FRAME`). It only
  uses a frame with nothing to hand over: warming comes first, so the deploy's quiet frames go to what the next fight needs. (A version
  that let go first took those frames from the warming, and a wave's first fight handed more sheets over in the fight.)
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
| varied (30) | 148 198 253 293 303 285 260 286 299 313 322 336 322 354 354 364 346 357 329 348 354 365 362 353 368 388 370 405 407 413 | 148 170 184 177 181 186 184 196 208 198 198 204 207 254 276 254 252 247 242 250 269 254 246 254 250 259 267 250 250 253 |
| waves (16) | 257 265 266 268 268 269 270 269 270 270 271 272 273 274 278 269 | 209 217 218 219 220 221 215 221 217 218 219 220 221 222 230 214 |

- **The ceiling:** 413 MB before, 276 MB after. The varied mode settles at about 250 from its fourteenth fight; the waves mode is flat at
  about 220 from its second.
- **The varied mode's step at fight 14** is the kept set's last sheets reaching the card: the glows, `bfx-px-0` and the small spell
  atlases, about 47 MB. The tool gives the deploy few quiet frames, so they go up slowly. After that it is flat.
- **Varied, at the end, after** (253 MB):
  - the kept atlases, 135 MB, against 161:
    - every always-kept one (`bfx-px-0` and `-1`, the glows, the six small spell atlases), about 71 MB;
    - the lean ones this fight draws (`a-toolkit`, `f-martial`, `g-spells`, `bfx-px-92`), 60 of the 86 MB;
    - the runes' atlas, 4 MB;
  - the fighters' sheets, the current fight's only: 13 files, 29 MB, against 61 files and 160 MB;
  - the rest as before.
- **Each step's share,** measured as it was built (varied, its last fights):
  - every spell and Blender atlas lean: 413 down to about 350;
  - past fighters let go on the deploy's quiet frames: about 330;
  - let go at the camp too (where the tool, like a player between runs, spends time), with the hi-res foe sheets no group held: about
    190;
  - the small atlases and `bfx-px-0` kept again, warmed before anything is let go (the final rule): about 250.

  The leanest version (every atlas lean, about 190 to 220 MB) is there to take if the owner wants it. Its cost is a sheet handed over
  in the fight the first time a fight draws one the record missed.
- **Page errors:** none in any run.

**FREEZE-FIX's soak** (`soak.mjs --minutes 20`, four pages at once, CPU x4):

| | before (0.765.0) | after |
|---|---|---|
| fights | 90 | 43 |
| most texture memory (auto, hand, horn, spells) | 330, 153, 163, 429 MB | 258, 165, 194, 229 MB |
| flags | 62 | 13 |
| wave ends shown, worst | 1750 ms | 1750 ms |
| page errors | 0 | 0 |

The flags are the tool's own on both builds: stalls with nothing holding and a card up, from the tab being hidden and the horn's fan
waiting for a pick. The after run shared the machine with the climb and fewer fights were played.

**WAVE-DELAY**, `delays.mjs --real --cpu 4 --waves 6` (auto1, auto2, hand1, hand2). Both builds were run side by side, so the machine
was shared equally:

| | before (0.765.0) | after |
|---|---|---|
| slow frames carrying a picture of 0.25 M px or more | 16, 16, 38, 39 (109) | 18, 13, 39, 40 (110) |
| large pictures handed over in a fight (any frame) | 9, 9, 34, 35 (87) | 11, 6, 33, 36 (86) |
| of them, spell and Blender atlases | 23 | 23 |
| of them, lean atlases | 10 | 8 |
| atlas releases in a fight | none | none |

No rise. The atlases still handed over in a fight are a config's first wave, which the tool starts before the deploy has given the
kept set its quiet frames: the same on both builds. The hand configs' long stops are the tool's own tap opening the live stats
(ULT-BAR's pause), on both builds.

**MARCH-STUTTER**, `measure.mjs --waves 4` (412x915 x3, CPU x6), each run alone:

| | before | after (two runs) |
|---|---|---|
| frames over 33 ms | 9 | 6, 8 |
| frames over 50 ms | 7 | 5, 5 |
| frames over 100 ms | 6 | 4, 4 |
| worst frame | 229 ms | 266, 259 ms |
| long animation frames | 26 | 17, 16 |
| page errors | 0 | 0 |

The same within its run-to-run spread. A first after run, made while the other build's WAVE-DELAY was still running, read 30 frames over
33 ms; run alone it did not.

## Checks

- tsc is clean.
- `test/keep-lean.test.ts` (8 tests) and the wave-delay, march-stutter and eidolon-smooth tests pass.
- The full `npm test` passes: 3741 of 3741.
- `npm run web` builds.
- No page or renderer layout changed (nothing to check at the three phone sizes). The camp's frame and the deploy's quiet frames do
  more work: a deletion is cheap, and none is made in a fight.
