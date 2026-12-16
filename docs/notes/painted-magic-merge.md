# PAINTED-MAGIC merge: PR #904 brought up to main

PR #904 ("Refresh all 70 hero ultimates and 35 royal spells with painted battle effects", `art/painted-magic`, head b22a7002b) was one
commit on 0.627.0, 181 commits behind. It was made outside our flow, so its code was read before anything ran, its art was opened only
with PIL, and its tools were read before use. `claude/painted-magic` is that commit with main 0.763.0 merged in; b22a7002b is kept as a
parent, so the PR closes when this ships. The PR's own notes (`painted-*.md`, `battle-effects-review.md`) describe the art; this note is
the merge and what was measured.

## The merge

Five files conflicted; everything else merged as written. The branch differs from main only in the PR's own files. Main's removals since
0.627 (the Calamity, the Last Stand, the old keep watch) stay removed.

- **CREDITS.md:** both sides' new sections are kept.
- **docs/TASKS.md:** main still uses it (last in 0.758.0), so the PR's entries stay, after main's.
- **`src/sim/battle.ts`:** the hit event keeps main's EIDOLON-EPIC change (the `eidolon` event's `hit` phase) and gains the PR's `crit?`.
- **`src/render/fx.ts`** takes:
  - the PR's import list, plus main's `ENTRANCE`;
  - the PR's loaders, plus MERGE-FLAIR's `loadMergeFlairArt`;
  - both new fields (`spellArrivals`, `flairs`) and both clear-ups;
  - the PR's aftermath, which paints its own and plays the wizard's cooling rock.
  - Main's `bfxFly` goes: the PR replaced the royal sky falls with `fallingRock`.
  - Every `settings().saver` in the PR's new calls (23) is now `saverOn()` (COOL-RUN: every loop asks the automatic cool mode, not only
    the player's switch).
- **`test/blender-fx.test.ts`:** the PR's checks, with `bfxBudget(saverOn())`.

Two of the PR's tests were written for 0.627's spells and failed against main:

- **Snare** runs up one column since OWNER-LIST C (`spellShapes.ts`), so the test's cast missed its foe. It is now aimed at the foe's own
  tile; the test still holds the real recipient.
- **"All royal spells have one painted treatment"** is no longer true. The PR paints the 35 royal spells of 0.627's spellbook; KING-FIRST
  has added 45 since, and they keep their own looks. The test now holds the 35 to one painted treatment each.

The 45 unpainted spells are absoluteZero, armyOfDead, ballLightning, boneSpear, briarLash, cinders, comet, corpseBurst, dawn, deathMark,
eclipse, ember, eyeOfStorm, fallingStar, flameLeap, frostArmour, gardensDue, glacier, graveBolt, gravityWell, hail, hearthfire, heatHaze,
iceShard, inferno, ironSkin, mendingFrost, moonbeam, phoenix, pikeWall, radiance, rosewater, seaSpray, shieldBash, spark, spearThrow,
squall, staticShock, sunspark, thornDart, thornMantle, timeSlip, unbroken, viperStrike and wilt.

All 70 playable heroes' ultimates are painted. The 15 kits without one are bosses and trial or elite forms.

## What was added in the merge

- **The four painted sheets are kept ready** (`keepReady` in `battlePaint.ts`, `paintedMagic.ts`, `paintedFields.ts`,
  `paintedCommand.ts`). They are 640x960, 512x1152, 512x1664 and 512x512, about 8.7 MB decoded in all. They were decoded before use
  (`loadImage`) but never kept ready, so each one's first cast would have handed it to the graphics card mid-fight (WAVE-DELAY).
- **The measuring tools' saves were brought up to today's game** (`tools/lib/settledSave.mjs`). WAVE-DELAY's, FREEZE-FIX's and
  EIDOLON-SMOOTH's saves predate CASTLE-GATES and the newer tutorials. On main their measured fight sat under the gates' one-time note and
  a tutorial card (`paused: 'tips'`), and the battle's clock never moved.
- **`tools/painted-magic/shots.mjs` and `montage.py`.** The PR's own tools (`tools/painted-battle/`) draw an arena of their own, 464 px
  square with no HUD and no camera. This tool fires six ultimates and casts eight royal spells in real fights at the three phones, then
  runs each fight to its end.

## Offline and credits

- The four sheets are emitted as files (`art/fx/painted-*-<hash>.webp`), and the build lists them in `sw.js` FILES from its own metafile,
  so the game still plays offline.
- `game.js` grows by about 46 KB.
- The art is credited in CREDITS.md as original art made with ChatGPT image generation, and `test/store-credits` passes.

## The sim change

`settle` in `battle.ts` tags a hit from a rolled critical with `crit` through `Object.defineProperty`: non-enumerable and read-only. It
is presentation only: no battle state, no RNG, nothing serialised.

The same 60 fights (60 seeds, the field bands, stages 1 to 12) were hashed on main and on the branch, every event's JSON and every final
state: 19,381 events, the same hash (4af4b17a…). The branch's only difference is the hidden tag, on 360 of those hits. No worker or
`postMessage` carries events, so nothing drops it on the way to the renderer.

## Measured on the throttled phone (CPU x4, 393x852)

WAVE-DELAY, `delays.mjs --real --cpu 4 --waves 6`, main's build beside this one:

| config | stops ≥ 250 ms (main / branch) | frames over 100 ms | frames carrying a large picture | atlas releases |
|---|---|---|---|---|
| auto1 | 1 / 1 | 144 / 109 | 15 / 16 | 0 / 0 |
| auto2 | 0 / 0 | 252 / 289 | 15 / 15 | 0 / 0 |
| hand1 | 37 / 19 | 545 / 455 | 60 / 33 | 15 / 0 |
| hand2 | 15 / 16 | 321 / 484 | 54 / 43 | 9 / 0 |

- **Showcases:** the hand configs' stops are mostly the ultimates' showcases, which hold by design. Their middle is 4.4 to 4.8 s on main
  and 4.7 s on the branch.
- **A shared artefact:** both builds have one or two stretches of about 380 s with "nothing holding". They are the tool's own: its tap on
  a hero's row opens HERO-LIVE-STATS, which pauses the fight (ULT-BAR).
- **The worst frames:** 680 and 1123 ms, both single.

FREEZE-FIX, `soak.mjs --waves 40 --cpu 4 --minutes 20`:

- **No page errors** on either build.
- **Horn mode stalls on both builds**, 10 of 10 fights at the battle's time 0, waiting on HORN-QUIET's fan ("choose who answers"),
  which the soak never picks.
- **Spells mode** stalled 8 times on the branch and twice on main. Six of the branch's eight are the same fan, at time 0; the other two
  are a showcase's aftermath. Main's two are one of each. It is the soak blowing the horn in that mode too, not a freeze.
- **Peak texture memory runs higher on the branch:**

  | mode | main | branch |
  |---|---|---|
  | auto | 243 MB | 346 MB |
  | spells | 294 MB | 364 MB |
  | hand | 209 MB | 256 MB |
  | horn | 352 MB | 362 MB |

  It is not from the four painted sheets (about 9 MB). It is unexplained so far, and is the one cost to watch on a phone.

EIDOLON-SMOOTH, `measure.mjs --cpu 4`: each call's frames are the same within the run-to-run noise.

| Eidolon | call middle frame (main / branch) | p95 | over 100 ms |
|---|---|---|---|
| Aurelan | 53 / 42 ms | 83 / 67 ms | 8 / 7 |
| Vaelkhar | 56 / 53 ms | 83 / 100 ms | 10 / 11 |

## The shots (`docs/samples/painted-magic-merge/montage-<w>.jpg`)

The shots cover six ultimates (samurai, beastmaster, kraken, paladin, druid, wizard; wind-up, strike, hold) and eight royal spells
(meteor, chain, frost, firewall, sunbeam, quake, gale, mirage; strike, after), at 393x852, 360x780 and 412x915. Every check passed with
no page errors.

- **On screen:** the painted strikes stay on the board, inside the camera's frame, and none is drawn over the HUD (the top bar, the
  buttons or the rows).
- **At the fight's end:** the PR's painted moment layer is empty a few seconds after the fight is won, and no show is up. The effects'
  other lasting items left (1 to 9) are the same count on main's build; the next board's clear takes them.
- **The wizard's Meteor Swarm:** at the strike frame main has its meteor in the sky, while the branch's falling rock is not in the air
  yet. The hold shows the painted fire on the struck foes. It looks like the PR's timing rather than a fault, and is worth a look on a
  phone.

## Checks

- tsc is clean and the web build passes.
- The PR's tests and the affected ones pass: painted-*, blender-fx, emit-points, stats-blow, ult-camera, ult-show, ult-epic, wave-delay,
  freeze-fix, eidolon-smooth, cool-run, store-credits.
- The full `npm test` on the merged branch passes: 3728 of 3728.
