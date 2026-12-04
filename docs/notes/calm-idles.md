# Calm idles (CALM-IDLES)

The owner: "some of the characters' idles need to be calmed down and more uniform. Especially noticeable in the heroes tab, like Kian and
Itzel. Their weapons disappear or show up in other hands. They should just be standing there: breathing, blinking, and maybe looking
around."

## The audit

`python3 tools/calm-idles/audit.py` measures the idle row of every hero sheet the game can play: base, awakened, mythic and guest, front
and rear (`hero_`, `awakened_`, `mythic_`, `guest_`; the Werewolf's and the Druid's other looks are `hero_res_` sheets, and the
`werewolf_` and `cls_treant` sheets are the foes'). A byte-for-byte tone twin is measured once. Each frame is set against the
first, the usual pose (the one the portraits use):

- **Weapon trouble**: a side of the figure that empties (a weapon gone, or moved to the other hand), the sides swapping, or the steel
  (bright, grey pixels) all but gone.
- **Too much motion**: more than `MOTION` (0.28) of the silhouette changing, or the feet's row moving more than 3 px.
- **Uneven timing**: two frames or fewer, or eight or more (no hero's idle is off the norm today; every one has four).

314 idles measured, **57 flagged** (Kian's for both weapon and motion; Itzel's whip changes hands, which the silhouette catches as
motion of 0.4 to 0.7). For each, the frames it keeps are the usual pose and every frame within `KEEP` (0.2) of it with no weapon
trouble; 33 of the 57 hold one frame. The tool writes:

- `src/render/calmIdleData.ts`: `CALM_IDLE`, each calmed sheet and the frames it plays (its tone twins under their own names);
- `tools/calm-idles/record.json`: every sheet measured, by md5, so the test knows when new art needs the audit again;
- `docs/samples/calm-idles/audit.md`, the table, and `flagged-1.jpg` to `flagged-6.jpg`, the contact sheets (Kian and Itzel first;
  the usual pose ringed gold, frames kept green, frames dropped red).

## The calm rules (`src/render/calmIdleRules.ts`, pure)

- **One tempo**: every hero idle steps one frame each `IDLE_MS` (200 ms), wherever it plays; it was 110 to 170 ms by place.
- **Out of step**: each hero starts its loop at its own phase (`phaseOf`, a hash of its kind or id).
- **Steady frames only**: a calmed sheet plays only its kept frames (`steadyFrames`, `idleFrameAt`); a steady one plays all four.
- **Breathing**: a calmed hero breathes in code (`breath`): a squash and stretch about its feet, 1.5% tall (`BREATH_AMP`) and a
  little narrower as it rises, over 3.6 s (`BREATH_MS`), at its own phase. The feet stay planted; no anchor moves. A steady sheet
  does not breathe (its own frames already do).
- **Reduced motion**: the first steady frame, held, and no breath.

## Where it plays

The Hero Field (`heroField.ts`), the board's deploy and fight idle and a duel's watchers (`render/unitView.ts`, heroes only; foes keep
`enemyMotion`), the party line (`partyLine.ts`), the summoning's reveal (`render/revealSprite.ts`), the small sprites of the cards
(`render/sheets.ts` `sprite()`, with `rankUpView.ts` and `codexView.ts` ticking at `IDLE_MS`), the summoning hall's arrivals
(`hall.ts`, by `heroSheet` in `render/awakenRig.ts`), the camp's party (`camp.ts`), the walkers on the Castle map (`keepMapView.ts`) and
the Calamity's map (`calMap.ts`).

Left as they were: the foes' idles (the camp's army too), the pixel story player (`sceneView.ts`, not the default) and the old Tavern
page (no longer shown).

## The art

The real thing is painted: [calm-idles-art-prompts.md](calm-idles-art-prompts.md) (`python3 tools/calm-idles/prompts.py` writes it),
one prompt for each of the 57, Kian and Itzel first, each on the sheet's own cel with its baseline and body height measured from the
first frame: breathing, one blink on a front view, at most a small turn of the head, the weapon in the same hand in every frame. The
rows are in [art-needed.md](../art-needed.md) (`art/calm-idles`). The rest of the cast stands still enough, so no prompts are asked
for it. When a sheet lands, lay its four frames into the idle row and run the audit again: it comes off the list by itself.

## Checks

- `test/calm-idles.test.ts`: every hero idle measured as it stands; every restless one calmed, playing only steady frames; one tempo,
  out of step, reduced motion; the breath's size, speed and stagger; every place above asks the rules.
- `node tools/calm-idles/clip.mjs [DIR] [TAG]` films the Hero Field at rest at 393x852 and a close-up strip of Kian and Itzel
  (`ROOT=<build>` films another build, as main's for a before).
