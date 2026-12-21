# EIDOLON-RIDERS: the owner's new effects for each Eidolon

On `claude/eidolon-riders`, from main at 0.690, main at 0.692 merged on. Each Eidolon's call now leaves one effect of its own, in the game's own statuses, in
place of its old rider. The strike is as before (EIDOLON-EPIC's shapes and shares); the effect lands after its last hit, on the foes
left standing or on the heroes. Every number is a named constant (`EFFECT` in `src/sim/eidolons.ts`); the tests are
`test/eidolon-riders.test.ts`.

## The six

| Eidolon | The effect | Its numbers (`EFFECT`) | The statuses it uses |
| --- | --- | --- | --- |
| Askel | every foe left burns, and is weakened | burn 6 s, a tick every half second at 14% of the strongest hero's attack (`BURN_MS`, `BURN_SHARE`); attack cut to 55% for 10 s (`WEAK_MULT`, `WEAK_MS`) | burn (`burnFor`), weak (`weakFor`) |
| Aurelan | every foe left is blinded; every hero healed half its health, up to full | blind 7 s, every attack missing (`BLIND_MS`, `BLIND_EVERY` 1); heal 50% of max HP (`HEAL`) | the new blind (`blindFor`), a heal |
| Nivra | every foe left is frozen | 5 s (`FREEZE_MS`); a boss for less, through the boss rules | freeze (`freezeFor`) |
| Voltara | every foe left is stunned, then slowed | stun 2.5 s (`STUN_MS`), then slowed 6 s after it (`SLOW_MS`) | stun (`stunFor`), chill (`chillFor`: every slow in the game) |
| Gorm | the heroes are guarded and shielded | 30% less damage taken for 10 s (`GUARD`, `GUARD_MS`); a shield of 30% of max HP for 10 s (`SHIELD`, `SHIELD_MS`) | an aura's guard (`auraGuard`), the shield (`Unit.shield`) |
| Vaelkhar | no effect: the hardest strike of the six | his strike's shares ×1.2 (`MIGHT`): an elite loses 80.3%, a boss 55.6% once both his hits have landed (0.78 and 0.25 of the share, EIDOLON-EPIC 3; the others: 65%, 45%, times their shape's multiple, 0.3 to 1.1) | none |

- **Askel's weakening lifts whole** (FIX-RULES). `weakFor` cut the foe's attack to 55%, but the weakening's end and a cleanse always
  undid the Hex's 0.7, so a foe Askel had weakened stayed at 79% of its attack for the rest of the fight. A weakening of its own share now
  keeps that share (`Unit.weakMult`) and its end undoes it: after the 10 s the foe strikes at full again. (A foe already Hexed still takes
  the Hex's share alone: a second weakening lengthens the first, as before.) The cards' line reads as the table: "45% less attack, for 10s".
- **"Heals heroes halfway"** is read, as the director asked, as **up to half their max HP**: each hero is healed 50% of its max HP,
  never past full (a hero at 10% rises to 60%, one at 80% to full). Not half of what it is missing.
- **The times** are lengthened by the bound echo (a whole reliquary held, RELICS-3) and the herald (the heroes' best CHA, STATS batch 6),
  as the old riders' were. An ailment on a foe goes through the usual rules: its resists, its save against the laying hero's DC (a save
  halves it), and on a boss the boss share and the hard-control ladder.
- **What went:** Askel's warmth on the heroes, Aurelan's raising of the fallen and his shield, Nivra's slow on a boss in place of the
  freeze, Voltara's ultimate charge and mana, Gorm's half damage (now the 30% guard) and boss stun, Vaelkhar's boon-strip and drain. They
  were kept behind a switch only while the measure below compared them, then taken out (the director's call): no recorded fight has an
  Eidolon, so none needs them to replay, and there is no legacy switch.
- **The ground fire** under Askel's torrent still smoulders where it scorched, a look only: the burning is on the foes now, so no burning
  zone is laid in the fight (`b.zones` stays empty).
- **The strike's own holds** (EIDOLON-EPIC: Gorm's pillars throw the foes, Vaelkhar's chains pin them) are part of the strike, before the
  effect, and stay.

## The blind, a twelfth ailment

The game had no blind among its ailments, only the spell passives' "daze" (`pv.daze`: a foe's blows miss every so often, read only once
a passive has been cast). So the blind is added to the ailments (`AilmentKey` `'blind'`, `blindFor`, `blindMiss` in `src/sim/ailments.ts`):

- Every `every`th blow **or skill** a blinded fighter aims at the other side misses, a dodge (`hurt` in `battle.ts`, before anything else
  reads the blow). Its burns and poisons still bite. Aurelan's is every one (`EFFECT.BLIND_EVERY` 1). Blows alone did nothing in the
  measure: the foes a strike leaves are elites and bosses, and they hurt the heroes mostly with skills.
- It saves with CON (`SAVE_OF`), takes the boss share, and a cleanse or a ward clears or stops it, as every ailment.
- On the board it shows as the others do (`STATUS_STYLES.blind`: a gold-white glare over the head and its chip's icon), and in a hero's
  live stats (`AILMENT_WORDS`: "Blinded").
- **Its looks are the owner's painting** (PR #815, `art-source/eidolon-riders/blind.png`, wired in on `claude/blind-art`): a glare over
  the eyes, a band of gold light with a flare at each end that swells and fades over six frames, and an eye struck by a star of light for
  the chip. Until it landed, the silence's ring and the curse's eye stood in, recoloured gold by a tool since removed. The importer
  (`import-status-art.py`) wants `blind.png` with the other eleven sheets; it was run on all twelve, and only its blind row was laid in
  the atlas (the rest of a full rebuild matched the atlas, bar the curse's icon, which PIXELLAB-ART painted after the sheets and a
  rebuild would put back to the skull).
- **The glare is laid on the eyes**, not at a share of the frame (BLIND-ART, the director's ask): the halo part is flagged `head`, and
  stands at the sheet's eye height (`EYES`, read off the idle frames, a share of the figure from the feet: 0.74 for the Orc Warlord, whose
  spiked helm stands well over his eyes, 0.9 for the crow-headed tengu and the skeletons, `EYES_AT` 0.8 for the rest). It rides with the
  body (a flier's lift and bob, `body.y`), and is measured on the fighter's own height: the ailments' layer hangs under a root already
  scaled by the fighter's size, and `tall` carries that size too, so every other part sits higher and larger on a big fighter than its
  `at` says. That is left as it is for the eleven others (moving it would move their looks on every boss); only the glare is laid right.
- It is drawn as light (`light`: added, at its own alpha), the one part over the body not thinned by FX-CLEAR (`fx-clear.test.ts` names it):
  at half alpha the thin painted band did not show, on a small foe least of all. Its size is 0.7 of the fighter's height, so the band spans
  the head.
- Filmed with the blind forced on every foe (`BLIND=1 node tools/eidolon-epic/shots.mjs --army <army> --stage <n>`, which writes each
  foe's feet, top and glare on the screen beside the picture): the Orc Warlord, the Demon Lord (tall and winged), and the flying imps and
  demons (small), `docs/samples/eidolon-riders/blind-heads.webp`; the chip and the Warlord's glare, `blind-chip.webp`; Aurelan's call at
  393 x 852, 360 x 780 and 412 x 915, `blind-aurelan.webp`. No page errors or missing files.
- Nothing reads it unless a fighter is blinded, and only Aurelan's call blinds: no other fight changes.

## Vaelkhar's Heart

His Heart's gift was a larger drain (30% not 25%). With no drain, the gift is now **his strike a tenth harder** (`HEART_GIFT` 0.1,
`heartGift` in `src/sim/vaelkharHeart.ts`; `mightOf` multiplies `MIGHT` by it). His binding line says so ("when he answers it, his strike
will fall a tenth harder"); the old update note stays as it was written. A save that held the Heart in a run, or returned it, loads and plays
on: the return and the gift are kept, a slot holding it never undoes the return, and the relic's own effect is unchanged (tested in
`vaelkhar-heart.test.ts`).

## The horn fan's lines (`NODE_LINES` in `src/hornFanRules.ts`)

| Eidolon | Line |
| --- | --- |
| Askel | Foes burn and are weakened |
| Nivra | Freezes every foe |
| Aurelan | Blinds foes; heals heroes half |
| Voltara | Stuns foes, then slows them |
| Gorm | Heroes guarded and shielded |
| Vaelkhar | The hardest strike of all |

The cards and the picker read each Eidolon's `rider` line, rewritten with the effects.

## The measure (`node tools/eidolon-epic/power.mjs --riders --seeds 12`)

Every army at four of its waves, 12 seeds, the call made as the fight begins and 4 s in, the party (knight, paladin, archer, warlock,
cleric) at level 30. Each call against the same fight with no call, and (while they were kept, for this table) the new effects against the
old riders: the foes' health taken,
the foes felled and the heroes' health lost in the ten seconds from the call, then the fight played out. `--set-effect MIGHT=1.3,...`
tries other numbers.

| Call | Foes' HP taken | Felled | Heroes' HP lost | Won | Heroes' HP at end | Fight s |
| --- | --- | --- | --- | --- | --- | --- |
| No call | 15.4% | 12.3% | 57.2% | 20.9% | 17.7% | 18.3 |
| Askel | 83.9% | 85.9% | 28.7% | 53.4% | 47.7% | 13.3 |
| Askel (old) | 84.2% | 85.8% | 34.5% | 51.4% | 46.1% | 11.6 |
| Nivra | 84.4% | 85.4% | 29.1% | 52.3% | 47.4% | 12.0 |
| Nivra (old) | 84.7% | 85.3% | 31.7% | 51.6% | 46.8% | 11.7 |
| Aurelan | 85.5% | 82.2% | 30.6% | 51.6% | 46.1% | 12.5 |
| Aurelan (old) | 85.5% | 81.2% | 33.7% | 51.4% | 45.5% | 11.8 |
| Voltara | 83.3% | 85.8% | 28.8% | 51.6% | 46.3% | 12.5 |
| Voltara (old) | 84.9% | 86.7% | 29.8% | 50.5% | 46.9% | 11.8 |
| Gorm | 85.0% | 82.3% | 23.6% | 52.3% | 47.2% | 13.6 |
| Gorm (old) | 84.8% | 82.4% | 25.4% | 52.9% | 47.5% | 13.6 |
| Vaelkhar | 88.9% | 87.9% | 35.1% | 53.8% | 48.6% | 10.2 |
| Vaelkhar (old) | 85.3% | 87.4% | 32.0% | 51.9% | 47.2% | 11.6 |

Vaelkhar's raw damage is the yardstick: the most taken and felled, the most won. The six are within 2.2 points of each other on fights
won and 2.5 on the heroes' health at the end, about the measure's own spread, and each is worth what its old rider was or a little more.
Most of a call's worth is its strike (a fight with no call is won 21% of the time); the effects move it a few points, the defensive ones
most in the heroes' health lost (Gorm 23.6% against Vaelkhar's 35.1%).

How the numbers were reached (6 seeds each): Askel's first numbers (burn 6% a tick, weakened to 70% for 8 s) won 50.6%, the lowest, and
were raised. The blind on blows alone, every other one, did not move Aurelan's at all (52.1% at 5, 6, 8 and 9 s); on blows and skills,
every one, it takes his heroes' health lost from 31% to 28% at 7 s. Vaelkhar at ×1.33 won 55.7%, at ×1.25 55.7%, at ×1.15 53.9%; ×1.2 keeps
him first by a little. The director settled these numbers.

## Replays and the recorded fights

The effects are laid by the call, which is an order in the fight's log (`orderEidolon`), and nothing in them draws on the fight's
random streams except the saves the ailments roll, as every ailment does; a called fight replays from its seed, placing and orders
(tested). The recorded fights have no Eidolon, the blind is read only on a blinded fighter, and no ailment changes for anyone else:
`ailments-identical`, `spells-identity`, `nemesis-regression` and the other recorded fights' tests hold their hashes.

Two traps on the way, both found by those tests: each save's d20 is salted by its kind's place in `SAVE_OF` (`WHAT_INDEX`), so the blind
goes last there (put beside the stun it renumbered silence, fear, charm and curse and moved every fight); and `blindMiss` reads the
fighter's list as it stands, not through `ailmentsOf`, which folds an old single `dot` in as it reads and would have done so mid-blow.

## On the board, and the checks

- Each effect shows as the game's statuses already show: the burning and weakened foes' flames and chips, the frozen foes' ice, the stunned
  and chilled foes' chips, the blinded foes' gold glare and eye chip, and the shielded heroes' light bubble; Gorm's call
  still floats "Stone skin" over each hero, and Vaelkhar's struck foes trail their purple wisps.
- Every call filmed at 393 x 852, 360 x 780 and 412 x 915 to 13.5 s from the horn, no page errors or missing files:
  `docs/samples/eidolon-riders/riders-<size>.webp`, the board 11 s from the horn, as each call's effect sits on it.
- `npm run typecheck`, `npm run web`, and the full `npm test` (3726 passing, the recorded fights among them).
