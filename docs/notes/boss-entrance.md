# BOSS-ENTRANCE: a boss's dramatic entrance on its wave

The owner: "I'd like to have the bosses arrive in the final wave, the first time, with a bit more of a dramatic entrance. Like slowly
walking out with their name up and a quote under them. The camera panning to them and following them. They walk out and flex/roar/do an
attack to show off. The screen shakes a little and shows their name. It will feel very cinematic. Any way we can expound on this?"

It replaces the old boss card (the ribbon slammed over a portrait, `#bossCard`), and, with entrances on, the film villain's arrival scene
(CINE-001) that played in its place with cinematics on.

## When

- **Which waves.** Every boss's wave: an army's mid and final boss, the Daily's boss of the day, the Weekly Trial's boss, a quest battle's
  boss, an Eidolon in its trial, a Calamity guardian (Karnok and the five before him), an elite of the Calamity's maps, and a nemesis
  boss (the Muster's warchief).
- **When in the wave.** At the start of the wave's deploy, as the old card was, once the march between waves has handed over and the
  screen is at rest (`mayBegin`: MARCH-STAYS, MARCH-STUTTER; if it is never quite still, it begins after 2.5 s anyway).
- **Holding.** The deploy waits under it: the HUD fades, Fight! cannot be pressed, and nothing in the battle runs or changes. The fight
  starts when the player presses Fight! after it. Pressing Fight! somehow during it ends it first (`begin`).
- **Full or short.** The first time a save meets a boss it plays in full; every later meeting is the short version.
  - The bosses met are kept in `Meta.entrances`, keyed by boss id (`entranceKey`): a quest battle's boss by its battle, an elite by its
    id, a nemesis by its own id.
  - An old save has met none, so each boss's first entrance plays once on an old save too.
- **The setting.** Settings, Gameplay, "Boss entrances: Full / Short / Off".
  - **Full** (the default): full the first time, short after.
  - **Short:** always the short version.
  - **Off:** none. With cinematics on, the old arrival film plays.
- **A story film first.** An army's story film for its first boss (CINE-1110) still plays first when it is due; the short version
  follows it.
- **None under auto-replay.**
- **A tap anywhere skips it** (`BossEntranceView`). Skipped before the name lands, the boss track still comes in.

## The full entrance (about 7.5 s; `timeline`, `beatAt`)

| Beat | ms (a pan of 900) | What happens |
| --- | --- | --- |
| bars | 0 to 450 | Letterbox bars slide in, the HUD fades out, the music sinks to a low, muffled drone (`duck('bossDrone')`, -9 dB under 420 Hz) and the earth rumbles. The camera is on the party. |
| pan | 450 to 1350 | The camera pans from the party to the board's far edge, zooming in (`camAt`; its length by the way's length, `panMs` from ULT-CAMERA's `travelMs`, 700 to 1250 ms). |
| walk | 1350 to 4350 | The boss walks slowly out from three tiles beyond the far edge, out of the land's rim, onto its tile (`walkAt`: steady, then easing over its last steps), fading in as it steps out. The camera follows it at twice the layout's zoom. The wave's other foes step aside as it passes (`asideAt`), the side away from it. |
| flex | 4350 to 5450 | On its tile it shows off, facing the party: its skill cast's row (`attack2`) where its sheet has one, else its attack. |
| impact | 4830 | The earth's rendered crash under it (`Fx.bossImpact`): a ring of dust, a crack and thrown rocks, played from its third frame (`ENTRANCE.IMPACT_FROM`; its first two, the dust gathering into a solid dome, read as a bowl on the ground), its clip asked for as the entrance is due and waited for; dust thrown out round the feet if it is not loaded, a little shake (0.55), and the title card lands. The land darkens a little (0.28) with the boss lit over it. The boss track hits (`setMusic('boss')`) with the boss sting (`sceneBoss`), and the heroes brace. |
| card | to 6730 | The card holds. |
| out | 6730 to 7280 | The card and the bars slide away and the HUD comes back. The camera returns to the deploy's framing. |

- **The heroes brace:** a step back on their tiles, 4 px. PARTY-LINE 2's ready poses are the party line's own drawings on the page, not
  board sprites, so the step back is used.
- **No bars over anyone:** no health bar is drawn over anyone through it (`UnitView.cine`).

**The short version** (`timeline('short')`, 1.5 s): the camera on the boss, the card lands at 150 ms with a shake (and a boom), holds, and
goes. There are no bars, no walk and no drone.

**Reduced motion** (or Settings' Screen shake off):

- no pan: the camera holds on the party, then cuts to the boss;
- no walk: the boss fades in on its tile;
- no shake: a puff of dust only;
- the card fades in where it stands instead of slamming down.

## The title card (`src/bossEntrance.ts`, `src/bossEntrance.css`)

It is laid low on the screen, just over the bottom letterbox bar, under the boss the camera holds. The words are in the ornate
standard's lettering, on the owner's painted war banner (BOSS-ENTRANCE-BANNER, PR #851):

- an eyebrow (Boss, Elite, Quest battle, Calamity guardian, Eidolon trial, Nemesis warchief...);
- the name large;
- the epithet;
- a rule;
- the quote in italics.

Under the banner is the known weakness, once the Library has learnt it (as the old card had).

**The banner** is a torn crimson war banner with a gilded scrolled frame and smoke at its torn ends.

- **The file.** `art-source/boss-entrance/title-banner.png`, 1080x560, is packed to `src/art/ui/boss-banner.webp` (98 KB). It is served as
  `ui/boss-banner.webp` and is in the service worker's list with the other ui files, so it plays offline.
- **How it is laid.** It is 9-sliced (`border-image`), cut at its plain cloth's edges as measured on the painting: 205 px under its
  top, 190 over its foot, and 160 in from either side.
  - The gilt hems, the scrolls and the torn, smoking ends keep their size.
  - The cloth stretches to the words.
  - Its width is the screen's less 18 px (at most 440 px), and its borders are a share of that width.
  - So the words always sit inside the red cloth, clear of the gilt: about 240 px of cloth at 360 wide, 265 at 393 and 275 at 412.
- **Long names.** A name over 12 letters is set a size smaller, and one over 18 smaller again. The Minotaur Champion and the Calamity's
  "Vorgrath the Hellbringer" then keep to two lines inside the cloth.
- **Even lines.** The name, the epithet and the quote are set with `text-wrap: balance`, so two lines split evenly: the Oni King's quote
  no longer leaves "do." alone on its second line.
- **Before it plays.** The banner is fetched and decoded with the boss's painting before the entrance begins (`warmBanner`; the
  entrance waits for both).
- **What it replaced.** It took the place of the CSS wash (`.beWash`, no longer shown) and of the crest over the name: the banner
  carries its own gilt centrepiece.

The boss's painting lies faint behind the banner, as on the old card (BOSS-INTRO-FACES: its herald's, else its cine painting, else its
sprite's figure).

## The words (`src/bossWords.ts`)

Every boss has an epithet and a quote of 60 characters or fewer, in the game's voice:

- **the armies' 19 bosses:** the epithet is the title their card already had (`BOSS_TITLES`);
- **the Calamity's six:** their titles (`CAL_BOSS_TITLES`);
- **the 12 elites:** new epithets, with their old one-liners worked into their quotes;
- **the five Eidolons in their trials:** their trial titles.

The quotes draw on each one's role and lore (`foes.ts`, `elites.ts`, `eidolonTrials.ts`). Some other bosses have no quote of their own:

- **A quest battle's boss** wears its own name and title (its battle's), and speaks with the quote of the boss whose look it wears.
- **A nemesis** speaks with its own taunt (`nemesisLines.ts`): the one its cut-in would have shown is taken from the queue for the card
  (`TauntCuts.takeTaunt`), counted as shown, and not shown again. Its name is its own and its eyebrow its rank.

The test checks every boss has both: the armies' boss waves, the Daily's boss of the day through a year, the Calamity's, the elites'
and the trials'.

## Rules that are kept

- **The sim is untouched.** The boss walks and flexes as a staged pose of its own sprite (`UnitView.stage`). The other foes and the heroes
  are nudged after they are drawn. The shots check the battle's clock and the boss's tile are the same after.
- **FREEZE-FIX.** No entrance outlives its deploy, its boss or 12 s (`ENTRANCE.LIMIT_MS`); it ends, and the deploy goes on.
  `tools/freeze-fix/soak.mjs` takes `--boss`: every fight at a boss's wave, the entrance played through on the stepped clock before
  Fight!, and flagged if still up after its deadline.
- **MARCH-STAYS / MARCH-STUTTER.** It begins only after the hand-over is done and the screen is quiet.
- **texReady.** It begins only once every kept sheet, the boss's among them, is on the graphics card (`readyPending` in
  `render/texReady.ts`: the sheets go up one a still frame, as on any deploy) and the card's painting is decoded off the main thread
  (`decode()`), or after 4 s of waiting whatever. Until then the boss is hidden on its tile and the deploy shows as usual.
- **COOL-RUN.** It runs in the page's own frames under the same caps. It is one sprite staged, a dozen DOM elements, CSS transitions and
  one rectangle.
- **Offline.** It loads nothing by URL.

## Checks

- **Tests:** `test/boss-entrance.test.ts` (14). `npm test -- boss-entrance hero-lift hero-live ult-bar audio-engine foe-hires taunt
  settings sound-pass scene-fixes cine-shots decree-explain ult-stages nemesis ui-standard wave-delay tex-ready`: 175 pass, 0 fail. `npm run typecheck`
  and `npm run web` pass.
- **Shots** (`node tools/boss-entrance/shots.mjs`, `docs/samples/boss-entrance/`): the Lich King (`undead-*`), the Minotaur Champion, a
  large one (`labyrinth-*`), and the Oni King (`yokai-*`), at 393x852, 360x780 and 412x915.
  - Each boss and size: the pan, mid-walk, the flex at the impact with the shake, the title card, and the short version when met again.
  - With motion reduced: `reduced-card-393`.
  - The clip: `entrance-393.mp4`, the Lich King's full entrance in real time.
  - The tool's 168 checks all pass, with no page errors. Since the banner, they include:
    - the words inside the banner's cloth, its box less the painted borders, for each card and each short version;
    - the banner on the screen and clear of the bottom bar;
    - three long names laid on the card (`long-name-<w>`). The page's clock is held by the tool between moments, and the effects are
    stepped with it, frame by frame, to each moment (the flex shot is a quarter second after the blow), so the stills show what a player
    sees then.
- **The soak** (`node tools/freeze-fix/soak.mjs --boss`): the soak needed two fixes of its own before it could play a boss's wave.
  - The unlock tutorials a new save meets deep in a run held the fight. It now reads and lets them go, as a player does.
  - Its row taps opened a hero's stats, which pause the fight by design (ULT-BAR). It now closes them.

  Then: 8 hand fights, 6 hand and auto fights after the last change, and 6 more before it, all with no flags and no page errors. Every
  entrance ended within its deadline.
- **The delays** (`node tools/wave-delay/delays.mjs --boss --real --cpu 2`, the software renderer at twice slower): the entrance's own
  frames, from when it begins.

  | Build | Bosses | Worst frame | Frames over 100 ms | 95th percentile |
  | --- | --- | --- | --- | --- |
  | Main (0.720, the old 2.4 s card) | Orc Warlord, Bone Captain, Boar King | 83 to 233 ms | (not split) | 83 to 133 ms |
  | This branch (the 7 s entrance) | the same | 83 to 133 ms | 0 to 1 a boss | 67 to 83 ms |

  Before the wait for the kept sheets was added, the entrance's first half second carried them going up (400 to 770 ms frames). With
  the wait they go up before it begins (2 to 3 s of the deploy on this renderer; a phone's graphics card takes them far quicker).
- **The stepped soak's slow frame.** It records one slow frame of the page's own work (about 1 s at CPU x4) a session, on the first
  entrance's second frame. The entrance's own step takes 1 to 2 ms a frame (timed on its own), so this is layout and sheets left over
  from the wave's build. It is not seen in real time (above).

## Files

- `src/bossEntranceRules.ts`: the rules (pure): who has met what, full or short, the timeline, the camera's keys, the walk, the shake,
  the bars, the card, the dark, the brace, the stepping aside.
- `src/bossWords.ts`: every boss's epithet and quote.
- `src/bossEntrance.ts` and `src/bossEntrance.css`: the page's part.
- `src/main.ts`: `startIntro`, `stepIntro`, `beginEntrance`, `entranceNudge`, `endIntro`.
- `src/settings.ts`: `bossEntrance`.
- `src/sim/meta.ts`: `entrances`.
- `src/tauntCut.ts`: `takeTaunt`.
- `src/render/audioRules.ts`: the `bossDrone` duck.
- `src/render/unitView.ts`: `cine`.
- `test/boss-entrance.test.ts`.
- `src/render/texReady.ts`: `readyPending`.
- Tools: `tools/boss-entrance/shots.mjs`, and `--boss` in `tools/freeze-fix/soak.mjs` and `tools/wave-delay/delays.mjs`.

## Compromises

- **The Last Stand** has no entrance. Its boss waves bring no boss fighter: they are bigger waves of the armies' ordinary foes
  (`stand.ts`), with its own banner and sting.
- **No bow.** The wave's foes step aside rather than bow: no foe sheet has a bow, and their hurt rows read as a flinch.
- **Plain attack for most flexes.** Of the armies' 19 bosses, only the Lich King and the Oni King have a skill cast row (`attack2`) on
  their sheets; the other 17 flex with their attack row, their only move, which is also the strongest they have. None has a roar of its
  own.
- **The landing blow** was at first the shows' `crash` beat. Where its rendered clip was not loaded it drew the painted packs' earth wave,
  solid and five times over; where it was, its first frames are a solid dome of dust. Either way, held on a still, it read as a bowl. It is
  now the entrance's own (`Fx.bossImpact`), as above.
- **Art.** The title card's banner was painted (PR #851) and is wired in (above); its row is off `docs/art-needed.md`. At twice the
  deploy's zoom the bosses' sheets read blocky; their sharpened sheets are asked for (FOE-HIRES).
