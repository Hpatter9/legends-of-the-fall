# FIX-WORDS: every word a player reads, checked against the game

A pass over the player-facing text in `src/`, in three checks: TRUE (a description's numbers and rules against the code that runs
them), CURRENT (nothing pointing at a thing that is gone or renamed) and CLEAN (spelling, grammar, names, button words). Words and
tests only: no constant, formula or rule of the game was changed. Where the words and the code disagreed the words were changed to
say what the code does; the cases where the code looks like the bug are listed for the director under each area's "Code may be
wrong", and gathered at the top here.

## What was checked

About 22,700 prose strings were pulled out of `src/` by a small tokenizer (13,400 in `src/sim`, 8,200 in the pages, 1,100 in the
renderer) and scanned whole for the gone things (the Weekly Trial, the Calamity, the Last Stand, the Assault, the Drill Yard, gear
and the Smithy, the Tavern, rarity, hearts, Auto spells, the old name, a Developer page, sideways play), American spellings, -ize
forms, doubled words and common misspellings (codespell). The game's text was already clean on those counts: the scan found three
-ize words and one American spelling. The work was in the TRUE check, done area by area against the code:

| Area | Lines checked against the code | False or stale lines fixed |
| --- | --- | --- |
| Heroes: 70 heroes' skills, ultimates, passives, awakenings, roles, the live panel | about 700 | about 95 |
| Talents: 68 trees, Last Oaths, duos, Decrees, formations, remedies, legacy, Mythic kits | about 450 | about 45 |
| Traits: 78 tiers, weaknesses, tiers, the Hall, lives, the War Horn and Eidolons, ailments, terrain, stats | about 330 | about 25 |
| Spells: 85 spells, 85 Enhancements, 255 passives, the cards, the king's tree, Decrees | about 500 | 27 |
| Boons: 48 Boons and their sets, kept relics, runes, twists, the shop, the Rookery's words | about 330 | 9 |
| Foes: foes' passives, bosses, the codex, the daily, the Long Road, the Nemesis War (off) | about 400 | about 45 |
| Quests: 343 quests' papers (by eye), 1,250 giver lines (by script), battle quests, achievements, the castle | about 1,800 | about 45 |
| Pages: tutorials, tips, the coach, Settings, the cards and pages' own lines | about 700 | 20 |

## The most important false descriptions

- **Ultimates.** A hero's ultimate casts at its tuned power (times by the square root of it, shares by it); 39 ultimates' words were
  written at power 1. The Knight's Indomitable said 6 s and a quarter, and is 3.6 s and 9%; Metamorphosis said 15 s and a fifth, and
  is 24.7 s and 54%; a hero's Full Moon said 7 s and lasts 14.2 s.
- **Talents.** Nineteen talents and four deep-row lines said a heal, shield or haste follows the hero's first skill; the code fires
  them on skill 2 and the ultimate only. "Below a third of health" is 35% throughout.
- **Traits and Eidolons.** Nine trait tiers and three Eidolon riders quoted numbers from before their tuning (Shield Wall 10% for
  8%, Consecrated Ground 1% a second for 0.2%, Askel's weakening 30% for 8 s where it is 45% for 10 s).
- **The War Room's tier line** said "Foes x1.75 hp, x1.45 attack" for every army; the fight's real ratio runs from about x0.7 to x20
  by army and wave. It now says "Tougher foes that hit harder" with no number.
- **Spell passives.** Nineteen described the wrong target, condition or share, most of them comparing themselves with the spell as
  it was before the spells' shapes changed its strength.
- **The king's slots.** A tutorial, two tips and a Duchess tip still said slots open by army stars, four in all, and that a king
  begins with Heal; the three battle slots are open from the start and a king begins with its own school's first two.
- **The castle.** The Mage Tower's levels 5 to 7 said 60, 72 and 84% faster mana (48%, and 1, 2, 3 starting mana); the unbuilt
  Chapel's card said it opens the spellbook, in one purchase with no levels.
- **Quests.** Six givers promised ravens or a stone their quests no longer pay; nineteen battle papers did not name the heroes they
  need; three spoke of retries that no longer exist.
- **Runes.** The rune card said any rune of the level merges; only the same kind and level do.

## For the director to decide: where the code may be wrong

The words were left as they are in each of these unless they were false either way. Details are under each area below.

1. **Talents' "hits N% harder"**: a talent's `pow` is added to a skill's tune instead of multiplying it, so about 60 lines are far
   off for a skill with a small tune (Falcon Stoop becomes nine times as hard).
2. **Whole-field spells' passives**: nine passives speak of "the tapped tile", but a whole-field spell is never aimed (it casts at
   0,0), so they do little or nothing.
3. **Harder tiers**: a tier's own multipliers are not what the fight uses; by army and wave the real ratio runs from under x1 to
   x20 (tables in the traits and foes sections).
4. **The Watchtower**: its first two levels buy nothing since PARTY-LINE 2 (nothing opens the march-orders card), so its blurb and
   two rooms' lines are false with no true replacement.
5. **Last Rites** is spent with no effect while a run has lives (a life raises the hero at 5 s, the rite fires at 10 s).
6. **The bestiary's 100%** cannot be reached on a new save: the Skeleton Archer is fielded by no live mode but is counted.
7. **Yokai I's 8% dodge** goes to every hero, not only Yokai; **Holy II's 0.002** may be a slipped decimal.
8. **The Bell Warden**: two talents share one id, so one overwrites the other; five duo effects set fields nothing reads.
9. **Marrow Chalice** gives 11.5 and 12.5 lives at ranks II and IV; the road's "lives are refilled to ten" may be wrong with it.
10. **Quest riders** (flawless, exactly, at most, no spells) are read from a clear's last wave only (10 quests); `keysLast` says
    "4 bosses of any army" and counts 7 listed bosses; a streak counts a day on any gain.
11. **"No one fell"** is earned when a life raised the fallen hero.
12. **The Chapel**: `spellsOpen` still reads the Chapel though the Mage Tower opens the Spells tab; the built Chapel's card still
    says "a place to study the ruler's spells".
13. **The castle's shut card** (`home.ts`) says the Castle opens at 6 stars; `castleUp` opens it once the guided first run is over.
14. **Auto-replay's summary** still has a "Gear found" row (`main.ts`), counted from run items that a rune run no longer finds.
15. **The Reliquary's build scene** (`sceneFamilies.ts`, site `armoury`) still tells of an Armoury and its racks: a rewrite of the
    scene, not a word.
16. **Warlock** is "he" in his kit and lore and "her" (Zofia) in one quest battle.
17. **Docs**: `CLAUDE.md`'s SPELL-SLOTS line, `docs/notes/trait-perks.md`, `eidolon-riders.md`, `docs/design/spell-passives.md`
    and `docs/notes/quest-possible.md` carry the old numbers and words.

## For fix-ui: lines that grew

Sanctuary Vault's skill line (about 215 characters), Holy Nova, Full Moon, Wild Shape; Retaliation (115) and Hollow Square (131);
a few spell passives up to 110 characters; nine quest papers of 95 to 110; "three blows in ten burn" on a level V Ember rune's
line; several terrain and ailment tips. Each area's list is below.

## Tests added

`test/fix-words-ui.test.ts` (3), `-heroes` (15), `-talents` (9), `-traits` (9), `-spells` (10), `-boons` (13), `-foes` (18) and
`-quests` (14): 91 tests that hold the words to the sim's constants (each ultimate's numbers recomputed from its base and tuned
power, every foe passive, every trait tier against `PERK`, about 250 spell numbers, every quest walked). `test/fix-words-quests`
pins three of the behaviours in item 10 as they stand, so it changes with a fix. Pins updated to the true words in
`test/terrain`, `talents`, `long-road`, `long-road-map`, `fight-hud`, `hero-shards` and `spell-slots`, and in
`docs/lines/new-lines.json`.

Ran: `npm run typecheck` clean, `npm run web` built, `npm test` (the whole suite, 3,885 tests) with the two failures it showed
(two tips of mine) fixed and their files run again. Not run: the phone-size screen checks (no layout was changed).

## The pages (tutorials, tips, Settings, cards)

| Where | Old words | New words | Checked against |
| --- | --- | --- | --- |
| `tutorialRules.ts` duels | "fight alone in a ring for a minute" | built from `clockWords(duelMs())`: two and a half minutes | `sim/duel.ts` `duelMs` |
| `tutorialRules.ts` eidolons, opened by | "Your first army beaten" | "The Eidolon Shrine raised" | `eidolonChains.ts` `offeredChain`, `castleGates.ts` |
| `tutorialRules.ts` spellSlots | "A second spell slot": stars open slots, four in all | "Your battle slots": three spells into every fight | `kingTree.ts` `KING_SLOTS`, `main.ts` `tellSpellSlots` |
| `tutorialRules.ts` hall, opened by | "A hero ranks up, the Castle open" | "..., the Hall of Heroes raised" | its own `open` |
| `tutorialRules.ts` Hero Field | "The shadowed crowd behind them" | "The shadows by the far campfires ...: tap one to read its letters" | RAVENS 3, `heroHorizonRules.ts` |
| `tips.ts` mana | "you begin with Heal ... More slots open as you win stars" | "More spells are learnt on the Spells tab" | `schools.ts` `firstSpells`, `KING_SLOTS` |
| `tips.ts` spellbook | "up to four as stars open slots, three of your ruler's school and one of any" | "Three spells ride into every fight" | the same |
| `tips.ts` crowns | "Army stars open the Castle" | "Army stars open the Castle's buildings" | `castleGates.ts` `castleUp`, `GATES` |
| `quipData.ts` tips | "the Armoury adds attack"; "three spells of your ruler's school, one of any" | "the Reliquary adds attack"; "your king carries three spells" | `castle.ts` `BUILDINGS.armoury.name` |
| `settings.ts` King on the field | "stands on a dais" | "rides a magic disc" | KING-DISC |
| `home.ts` unbuilt Chapel | "opens the spellbook. One purchase, no levels..." | the built Chapel's own line | `castleGates.ts` (the Mage Tower opens the spells), `chapelRooms.ts` |
| `home.ts` Spells tab label | "build the Chapel" | "build the Mage Tower" | `castleGates.ts` |
| `stallView.ts` remedies | "chosen in the War Council's supplies (the Supplies tab...)" | "a run carries the best you own, up to five (one Elixir)" | `remedies.ts` `satchelFor`, `SATCHEL_MAX`, `ELIXIR_MAX` |
| `menuHeroes.ts` retire | "their gear goes to the stash" | dropped | the lasting gear is gone |
| `duelView.ts` | "keeps its skills, ultimate and gear" | "keeps its skills and ultimate" | the same |
| `main.ts` Auto merge | "up to rank 4" | "up to grade 4" | `run.ts` `MAX_GRADE` (rank is the oaths' word) |
| `fightHud.ts` | "when it says TAP" | "when it pulses ULT" | ULT-BAR |
| `trophyWall.ts` | traumatized, utilized, realize | -ised, -ise | British spelling |


## Area: heroes

### Checked
All 70 heroes in `ALL_HEROES` (45 roster, 20 joined, 5 Mythic), entry by entry, each against the function that runs it:
- 210 skill descriptions (skills 1, 2, 3) + 5 revive faces, against their casts in `abilities.ts`, `kits/*.ts`, `mythicCombat.ts`, with each slot's `tune` (what `castPower()` scales)
- 70 ultimates, against `ultimates.ts` / `kits/monsters.ts` / the wave files, at each one's tuned `power` (times by sqrt(power), shares by power)
- 70 passives, against the `Passive` fields and the hooks that read them (`onStrike`, `afterBlow`, `tickStatus`, `gain`), the joined heroes' after `COMING_PASSIVE` scaling
- 70 awakened passives, against `ABILITIES[...]` and `equipFx.ts`
- 4 lost techniques (`kits/lost.ts`), 140 role lines (`units.ts` for the codex, the kit's for the card), the 5-line skill-level list (`levelSteps` vs `LEVEL_STEPS`)
- The live panel (`heroLiveRules.ts`): 12 ailment lines and about 45 buff/mark lines; the stat panel's lines (`statLines.ts`, all built from constants); the skill and ultimate sheet rows (`fightHudRules.ts` `sheetOf`, `unitInfoRules.ts`); lock and secret-hero lines (`contentHeroes.ts`, `secretHeroes.ts`); `awakenView.ts` panel words.

### Fixed (false)
The rule behind most: a hero's ultimate always casts at `tuned.power` (it opens at level 30, where `ultTune` applies), so `dur()` = base x sqrt(power) and `share()` = base x power. The words were written at power 1.

| file:line | old words | new words | checked against |
|---|---|---|---|
| ultimates.ts:560 | Knight Indomitable: 6s; a quarter of his health; 6s | 3.6s; 9%; 3.6s | `fortify` taunt/guard 6000, shield 0.25, `knightsAura`; TUNE.knight 0.36 |
| ultimates.ts:565 | Peasant Call to Arms: 6s, a sixth | 5.1s, 12% | `bless` guard 6000, healShare 1/6; power 0.723 |
| ultimates.ts:571 | Paladin Holy Nova: 5s; "allies near him are healed and shielded" | 4.1s; "he and the allies within 3 take half damage for as long, and those allies are healed" | `fortify` (allies:3, guardUntil, no shield); 0.682 |
| ultimates.ts:573 | Juggernaut Fissure: 2s, 6s | 2.5s, 7.5s | `smite` stun 2000, `fissureSpires`; 1.55 |
| ultimates.ts:599 | Ninja Monk: stunned 1.2s | 2.2s | `fists` holdMs; 3.314 |
| ultimates.ts:602 | Barbarian: drinks a third, runs fast 5s | drinks 30%, 6.6s | `LEAP.DRINK` 0.3, `dur(5000)`; 1.746 |
| ultimates.ts:609 | Lancer: "riders near him gallop faster for 4s" | "he and the friends within 4 of him ... 7.1s" | `cavalry` bless reach 4; 3.194 |
| ultimates.ts:612 | Reaper: under a third | under 35% | `harvest` 0.35 |
| ultimates.ts:614 | Dragoon: burning 5s, alight 4s | 8.4s, 6.7s | `infernoBreath`; 2.838 |
| ultimates.ts:616 | Arc Blade: stunned 1.4s | 2s | `lightningStorm`; 2.04 |
| ultimates.ts:627 | Buccaneer Keelhaul: held 1.5s | 2.7s | `keelhaul`; 3.251 |
| ultimates.ts:629 | Illusionist: 4.5s | 3s | `hallOfMirrors`; 0.445 |
| ultimates.ts:633 | Warlock Circle of Death: 6s, 6s, 0.3 of his attack | 5.9s, 5.9s, 29% | `smite` curse, `circleOfDeath` (`CIRCLE.DMG` x power); 0.955 |
| ultimates.ts:647 | Lightning Mage: cloud 6s | 7s | `CALL.MS`; 1.373 |
| ultimates.ts:650 | Ranger Entangle: 2.2s; a third more; 6s | 2.4s; 30% more; 6.5s | `smite` stun/brittle, `BRITTLE_MULT` 1.3; 1.164 |
| ultimates.ts:656 | Rifle Bot Overclock: 7s | 9.4s | `dur(7000)`; 1.812 |
| ultimates.ts:664 (Time Witch) | stopped 2.6s, hastened 5s | 2.5s, 4.8s | `timeStop`; 0.913 |
| ultimates.ts (Cleric) | Spirits 10s | 9.6s | `GUARDIAN_MS`; 0.931 |
| ultimates.ts (Wanderer) | "shielded for 3s and hastened for 4s" | "takes half damage for 3.3s and is hastened for 4.5s" | `bless` guard (a guard, not a shield); 1.244 |
| ultimates.ts (Priestess) | Wall of Light 5s | 3.5s | `LIGHT_MS`; 0.5 |
| ultimates.ts (Wolf Bard) | 6s | 4.1s | `bless` haste/banner 6000; 0.459 |
| ultimates.ts (Satyr) | 6s | 5.3s | 0.771 |
| ultimates.ts (Druid) | hedge 8s | 4.5s | `THORN_MS`; 0.316 |
| ultimates.ts:687 | Demon Swordsman Metamorphosis: 15s, a fifth of his health | 24.7s, 54% | `demonForm` (`TIMER.demon` x sqrt, `FORM_HEAL` x power); 2.704 |
| kits/monsters.ts:289 | Kitsune Mass Polymorph 4s | 5.6s | `ultMs(POLY.MS)`; 1.953 |
| kits/monsters.ts:291 | Karasu Cloud of Daggers 4s | 9s | `ultMs(DAGGERS.MS)`; 5.069 |
| kits/monsters.ts:295 | Werewolf Full Moon: 7s, a quarter of his health | 14.2s (it carries into the next wave), 22%, howl 1.5s | `fullMoon` uses `TIMER.moon` 15000 for a hero; 0.893 |
| kits/monsters.ts:300 | Mummy: 6s, puppets 2s | 3.9s, 1.3s | `smite`, `charmFor(dur(2000))`; 0.433 |
| kits/monsters.ts:302 | Shambler Plague Tide cursed 7s | 6s | `ultMs(7000)`; 0.723 |
| kits/vampires.ts | Blood Tithe a tenth; Belfry Swoop stun 2s; Cathedral Perch 2s | 12%; 3.2s; 3.3s | `bloodTithe`, `belfrySwoop`, `cathedralPerch`; COMING_ULT 1.204 / 2.5 / 2.671 |
| kits/wave2.ts | Oriflamme a fifth, 8s; Mountain's Embrace a quarter; Midnight Knell 8s | 27%, 9.2s; 53%; 8.7s | COMING_ULT 1.333 / 2.109 / 1.188 |
| kits/wave3.ts | Last Riddle 2.5s; Black Miasma 8s | 4s; 12.5s | 2.5 / 2.434 |
| kits/wave4.ts | Solar Tribunal 8s; Descent of the Host 7s; Rum Ration a quarter | 9s; 11.1s; 59% | 1.263 / 2.5 / 2.345 |
| vampires/wave2/wave3/wave4 passives (13) | Noble Thirst 15%, Predator 25%, Granite Hide 30%, Half-Blood Hunter 20%, Shield-Sister 6%, Jagged Bedrock a fifth, Temple Bronze 18%, Starlit Wings 15%, Desert Shimmer 18%, Shrapnel Shells 40%, Chill-Iron Barbs 1.2s, Rising Tide 60% | 13%, 21%, 17%, 10%, 5%, 18%, 17%, 13%, 13%, 36%, 0.8s, 58% | `scalePassive(row.passive, COMING_PASSIVE[kind])` in `kits/coming.ts` |
| kits/wave2.ts:323 | Bell Warden Sanctuary Vault: "takes a fifth less for 4s, shields it, and the foes beside him" | "takes half damage for 4s, shields it (a fifth of his health), and the foes within 2 of him" | `sanctuaryVault`: `guardUntil` (GUARD_SHARE 0.5), shield 0.2, taunt `foesNear(2)` |
| abilities.ts (Cleave) | drinks a third | a quarter | `SWEEP_DRINK` 0.25 |
| abilities.ts:1433 | Divine Smite: allies beside him are healed | allies within 2 of him | `divineSmite` `alliesNear(2)` |
| abilities.ts:1489 | Catchy Tune: "ally with the least skill charge near him gains 16" | "ally within 4 tiles with the emptiest pool gains 8 mana or 5 stamina" | `tickStatus` tune (reach 4) -> `gain` (`CHARGE_TO_POOL` 0.5 x `resMax`) |
| kits/table.ts:377 | Healing Draught: a quarter of its health | nearly a third | `flaskToss` 0.25 x `castPower()`; TUNE1.wanderer 1.25 |
| kits/table.ts:404 | Transposition: she slips a quarter of blows | 35% | her passive `dodge` 0.35 |
| kits/table.ts:308 | Countercharm 4s | 3.7s | `COUNTER.MS` 3000 x TUNE3 1.245 |
| kits/table.ts:336 | Tomb Rot: cursed (it heals less) | (its healing turns to harm) | `healThrough` `CURSE_HARM` |
| kits/table.ts:400 | Wild Shape: foes beside her must strike her | the foes within 2 must strike her for 3s | `treeform` |
| kits/table.ts:325 | Mend the Pack: alone she heals a quarter | over a quarter | `PACK_MEND.SELF` 0.1 x 2.832 |
| kits/lost.ts:204 | Old Hunger: pins 2s, heals 8% | 1.5s, 4% of its health | `HUNGER.PIN` 1500, `HUNGER.HEAL` 0.04 (the note docs/notes/lost-techniques.md agrees) |
| awaken.ts:40 | Stubborn Heart: every seventh blow taken is turned aside | after every seventh blow taken it takes half damage for a moment | `steelResolve` struck/guard |
| awaken.ts (6 lines) | Below a third hp | Below 35% hp | `equipFx.ts` `LOW_SHARE` |
| heroLiveRules.ts:274 | Exposed: `pct(mult - 1)` printed "Takes -80% more" | `pct(mult)`: "Takes 20% more" | `kitStrike`: `dmg *= 1 + exposed.mult` (a display formula, no fight code) |
| heroLiveRules.ts | Brute form: "Tougher, and hits harder"; Charged: "Its blows carry a charge" | "Takes a quarter less, and its blows splash" / "Quicker, and its bites bleed"; "Marked by lightning: a Storm Surge sets it off" | `KIT.BRUTE_GUARD`, `kitBlow`; `overload` |

### Fixed (stale)
- fightHudRules.ts:200 ultimate sheet "Tap the hero's row when it shows TAP" -> "shows ULT" (the plate says ULT since ULT-BAR, `fightHud.ts`).
- secretHeroes.ts:31 "A hero waits for a tale to be told in the tavern" -> "...to be told" (the Tavern page is gone).
- heroLiveRules.ts mark names: Blood Fury -> Rage, Treeform -> Wild Shape, Guise -> Alter Self, Guardian angel -> Death Ward (the skills' names now), with truer lines.
- units.ts role lines (the codex shows these) that promised moves the kits no longer have, now the kit's own line: Banneret ("drops ramparts"), Geomancer ("glides through the earth"), Astral Sphinx ("trades places by starlight"), Mirage Dancer ("leaps on the sirocco"), Astrologer ("bridges starlight"), Inquisitor, Seraph ("raises the fallen": she has no revive), Harpooner ("slides on the ice"), Sea Reaver; Cleric "her smites heal" -> "her bolts heal"; Kraken Mate "floods the ground" -> "breaks a wave over them" (units.ts and table.ts). `runes.ts`/`suggest.ts` read roles with /heal|mend|cleanse|hasten/: no changed role gains or loses a match.

### Fixed (clean)
- Beastmaster (Itzel, a woman per docs/notes/heritage-art-prompt.md; her own skill 3 already said "hers/she"): Summon Beast, Whip Crack, Pack Tactics, Conjure Animals "his/he" -> "her/she".

### Code may be wrong
1. **Damage multiples in skill words are before the sheet's Strength row (systemic, not changed).** Old skill texts say "for double", "nearly triple", "x1.6 / x2.2 / x3", but a hero casts at `slot.tune` (Karasu's Swoop: 2.0 x 0.36 = 72% of attack). The sheet shows "Strength: 36% of attack" beside it, and foes share some of these texts at strength 1, so I left them; the non-damage numbers (heals, shields, times) I did hold to tune. Decide whether to reword ("strikes it hard") or accept.
2. **Bell Warden, Sanctuary Vault**: words said "takes a fifth less"; code sets `guardUntil` (half damage). The 0.2 in the function is the shield. Words now match code; the design may have meant a 20% guard.
3. **Ultimates far from their design after tuning**: Knight Indomitable 3.6s and a 9% shield (designed 6s, 25%), Druid's hedge 4.5s (8s), Wolf Bard 4.1s, Illusionist 3s, Priestess wall 3.5s; and the other way Demon Swordsman 24.7s and a 54% heal, Karasu's cloud 9s, Black Miasma 12.5s, Rum Ration 59%. The words are now true; whether power should stretch times/heals this far is a balance call.
4. **Warlock: he or she?** Kit, role, codex lore (`codexLore.ts:104` "He inked...") and a talent (`talents.ts:437` "his full attack") say he; the name is Zofia and `questBattleData.ts:241` says "stand with her". I left the kit as "he" (I tried "she" and reverted: it would have split from the codex and talents). Owner's call; then one pass over all four places.
5. **`heroLiveRules.ts` Charged** is flagged `good: true` though it is a foe's mark to be set off (a hero only wears it if a foe could lay it; none can). Text fixed, flag left (it orders/colours the chip).
6. **Level-up recap** (`jrpgRecap.ts` `learntBetween`) announces skill 2 and the ultimate but nothing for skill 3 at level 20. An omission, outside my files.
7. **Foes' "Demon Form" text** in abilities.ts ("For 15s ... carries into the next wave") is the copy foes keep; a foe's form lasts `FORM_MS` 7s. Foes' area; not touched.

### For fix-ui
- Longer now: Sanctuary Vault (Bell Warden s3, ~215 chars), Holy Nova (Paladin ult, ~150), Full Moon (~150), Catchy Tune passive (~80, was ~65), Wild Shape (~165). Circle of Death (~200) and Bane (~215) were already the longest.
- `fightHud.ts:375` row title still says "tap the row when it says TAP" (should be ULT); not my file.
- Awakening panel: step I shows the hand-written summary, step II the generated `describeAbility` line with numbers ("Once, below 35% hp: ..."): two styles in one card. `describeAbility` and several awakened lines still say "skill charge" for heroes, who have pools now.
- Mythic heroes' skill texts are a different style (full stops, number words, "allies"); all true, left alone.

### Tests added
`test/fix-words-heroes.test.ts` (15 tests): every ultimate's times/shares recomputed from base x tuned power and looked for in its text (39 ultimates); the unscaled ultimates pinned; guards'/heals' scaled shares; KIT/TIMER/FONT/REVIVE/HUNGER/HYMN/UNMAKING constants in their texts; `levelSteps` vs `LEVEL_STEPS`; every hero passive's numeric fields found in its text (catches `COMING_PASSIVE` drift); Catchy Tune from `CHARGE_TO_POOL`; awakened passives vs ability trigger; roles (who "raises the fallen" has a revive; joined heroes' two role lines equal); no gone words, one pronoun per hero, Beastmaster is she; live-panel marks (Exposed = 20%); ultimate sheet says ULT.

### Existing tests updated
- test/hero-shards.test.ts (2 pins of the secret hint), test/fight-hud.test.ts (/TAP/ -> /ULT/).

### Ran
- `npx tsc --noEmit`: clean.
- esbuild + `node --test` into out/test-heroes: fix-words-heroes, hero-shards, fight-hud, hero-live-stats, hero-kits, hero-kits-all, hero-kits-looks, skill3, ultimates, ult-audit, vampire-kits, wave2/3/4-kits, monster-heroes, monsters, melee, lost-techniques, awaken, secret-heroes, skill-levels, skill-keys, unit-info, new-heroes, more-heroes, mythic-heroes, mages, ranged, tanks, revive, coming-page, stats-saves, suggest, runes, rune-float, class-heroes, party-line: 498 tests, 498 pass.
- Not run: `npm test`, `npm run web`, phone-size screen checks (words only).
- Note written: docs/notes/fix-words-heroes.md.

### Not checked
- The exact damage numbers behind non-numeric words ("hurt hard", "a huge blow") and the toolkit's internals (`charge`, `burrow`, `raiseWall`, `teleportSlash`: slam damage, wall behaviour) beyond what the texts state as numbers.
- Skill riders not mentioned in texts (`ailmentSources.ts`: Whirlwind bleeds, Chain Lightning shocks...): omissions, not falsehoods.
- Skill books (`books.ts`, `bookData.ts`), `tutorialRules.ts`, `codexLore.ts` hero lore, `quipData.ts`, hero quests, `menuHeroes.ts`/`codexView.ts` DOM pages beyond their level-gate strings (all built from constants).
- No on-device look at the longer lines.

## Area: talents

### Checked
- Talent nodes: all 68 trees (63 heroes + 5 Mythics), 1,088 nodes. Tier 1 (272) is built from the stats by `statText`/`scoreText` (safe). The 272
  hand-written tier 2/3 nodes were read one by one against the data beside them and the code that runs them (`equipFx.ts` `fire`/`fxBlow`/`fxStruck`/
  `fxKill`/`fxTick`/`fxHurt`/`fxRevive`; `abilities.ts` `tal`, `durOf`, `reachOf`, `wider`, `followUp`, `powered`, `began`, `gain`, `onStrike`,
  `rageOf`, `onKill`, `afterBlow`; `heroKits.ts` `fire`, `fillUlt`; each named skill's cast in `abilities.ts`, `kits/*.ts`, `ultimates.ts`). The 544 deep
  nodes come from about 50 templates in `talentsDeep.ts` (`deepen` + seven callings): every template checked.
- Last Oaths (`combos.ts`): 9. Duo combos (`duoCombos.ts`): 8. Decrees: 8 (+ `decreeWords.ts` lines). Formations 4, tactics 3, tactic advice 5 lines.
- Remedies 5, wounds 2 lines, stars 3 rules, merge/rank/levels (no hard-coded player numbers; views' lines read), legacy: 8 reasons + `perkLine` + the
  hero sheet's and the Lodge card's lines. Mythic kits (`mythicCombat.ts`): 5 passives, 15 skills, 5 ultimates, the limit words, the trial shard line.
- `talentView.ts`: the 6 player lines. `talentAuto.ts`, `talentGlyph.ts`, `orders.ts`, `rankUp.ts`, `rankStep.ts`, `merge.ts`, `levels.ts`: no false words.
- Not reachable (left alone): bonds and bond scenes (`BONDS.on` is false: no page shows them), `glyphs.ts` / `enchant.ts` (only `equipment.ts` and
  `gearGone.ts` import them).

### Fixed (false)
| file | old words | new words | checked against |
| --- | --- | --- | --- |
| src/sim/talents.ts (19 nodes: kunoichi Lingering Shadow, karasu Wind Rider, paladin Aegis of Light, warlock Soul Feast, illusionist Cloak of Mirrors, mercenary Quick Contract + Hired Protection, nightstalker Dusk Dash, dhampir Quick Reload, warDrummer Thunderous Echo, geomancer Bedrock Ward, falconer Tailwind, astralSphinx Aegis of the Riddle, mirageDancer Whirling Step, plagueDoctor Fuming Flask, bombardier Recoil Hop, inquisitor Iron Writ, corsairSurgeon Brisk Physic, harpooner Reel Them In) | "After Sneak Attack she is hasted for 3s." / "Divine Smite gives him a shield of 15%..." / "Casting Eldritch Blast heals him 15%..." (each named the hero's skill 1) | "After her skill 2 or her ultimate she is hasted for 3s." / "His skill 2 and his ultimate give him a shield of 15% of his health for 3s." / "Casting his skill 2 or his ultimate heals him 15% of his health." (and the like) | `abilities.ts:began` (a kitted hero's castHeal/castShield/castHaste fire only when `slot !== 'skill'`), `heroKits.ts:fire` (skills 1 and 3 pass 'skill'); docs/notes/hero-kits.md says the same. Shield is 3s (`began`). |
| src/sim/talentsDeep.ts `deepen` (castHaste, castHeal, castShield: row 4 of 8 heroes) | "The haste after ${skill} lasts 2s longer." / "${skill} also heals/shields 10% of max hp." | "The haste after skill 2 or the ultimate lasts 2s longer." / "Skill 2 and the ultimate also heal/shield 10% of max hp." | same |
| src/sim/talentsDeep.ts healer row 5 Healing Font | "The skill also heals 10% of max hp, and +8% hp." | "Skill 2 and the ultimate also heal the hero 10% of max hp, and +8% hp." | same |
| src/sim/talentsDeep.ts Last Stand, Undying Rage, Miracle | "below a third of health" | "below 35% health" | `equipFx.ts:LOW_SHARE` = 0.35 |
| src/sim/talentsDeep.ts Retaliation | "Every 3rd blow taken from the front is answered with a counter-strike of 80%..." | "Every 3rd blow taken is answered with a counter-strike of 80% of the hero's attack, when the foe stands beside it." | `fxStruck` (no facing), `fire` `MELEE_KINDS` (counter needs `apart === 1`) |
| src/sim/talentsDeep.ts Wrath of the Wall | "25% of the blows taken from the front stun the attacker" | "25% of the blows taken stun the attacker" | `fxStruck` (no facing test; stun is not a melee kind) |
| src/sim/talentsDeep.ts Second Wind | "Every 8s the skill meter gains 30 charge." | "Every 8s the hero gets back 15% of its pool." | `abilities.ts:gain` (a hero has a pool: n x `CHARGE_TO_POOL` 0.5 % of it) |
| src/sim/talentsDeep.ts Mana Well | "gives back 12% of the pool" | "gives back an eighth of the pool" | charge 25 x 0.5 = 12.5% |
| src/sim/talents.ts tyrant Tyrant's Due | "Each kill gives back 40 charge" | "Each kill gives back 20% of the pool" | `gain`, as the other kill-charge nodes already say |
| src/sim/talents.ts ranger Poisoned Tips | "30% of her shots make the foe bleed." | "30% of her shots poison the foe." | `equipFx.ts:fire` (`AILMENT_SWITCH.on && a.id === 'tl_ranger_poison'` lays poison; the switch is on) |
| src/sim/talents.ts samuraiCommander Inspiring Presence | "Rallying Cry charges 60% faster." | "...charges 60% faster, and +10% pool refill." | the node's own `stats: { charge: 0.1 }` was not told |
| src/sim/talents.ts paladin Retribution, illusionist Trickster | "30% / 20% of blows taken are answered..." | "30% / 20% of melee blows taken are answered..." | `fire` `MELEE_KINDS` (reflect, counter only at arm's length) |
| src/sim/talents.ts minotaur Thick Hide, bellWarden Belfry Aegis; arcBlade Shock Plating, juggernaut Seismic Counter, bloodGargoyle Jagged Masonry; dragoon Dragon Blood, seaReaver Drowned Grit | "lose a further 15%" / "Sends back a further quarter/third" / "Heals for a further 10%/12%" | the same without "a further" | these seven heroes' kits have no block / thorns / leech to add to (`KITS[kind].passive`); the others' "a further" is true and stays |
| src/sim/talents.ts Mythics, Deathless Memory | "Gain 12% health and 8% resistance." | "...8% resistance to burning and bleeding." | `onStrike`: `eq.resist` cuts `src === 'dot'` only (as `STAT_TEXT.resist` says) |
| src/sim/talents.ts Mythics, Unbroken Will | "After skill 2 or an ultimate, gain a shield worth 10% of maximum health." | "After skill 2 or the ultimate, ... for 3s." | `began` (3s) |
| src/sim/combos.ts shadowClan, fleet | "the five are hastened for 5s" / "a tide of water shields the five" | "every ally is hastened for 5s" / "shields every ally" | `landCombo`: haste and ward run over `allies` (every living hero), only `mendFive` is the five |
| src/sim/duoCombos.ts werewolf_barbarian | "A ferocious roar slows and frightens nearby foes." | "A ferocious roar slows nearby foes." | `execute`: `slowFor` only (a stun in the harmonic form); nothing frightens |
| src/sim/duoCombos.ts archer_lightningMage | "arcing lightning to adjacent foes" | "to nearby foes" | `battle.ts` `electrifiedUntil`: two foes within 2 tiles |
| src/sim/tacticPick.ts wall | "+1 armour, a fifth less from blows." | "+1 armour, a fifth less from melee blows." | `battle.ts:1278` (`formationMelee` only when the attacker has no `shot`) |
| src/sim/tacticPick.ts square | "+2 armour, never struck from the side." | "+2 armour, and the one inside is never flanked." | `formationFacing`: only `f.inside` is struck as from the front; the AC is every member's |
| src/talentView.ts:134 | "Changes <skill 1>." under every tier 2 and tier 4 node (also the ultimate's node, the kill frenzy, the skill 2 effects) | shown only when the node's words name that skill | the node's own text |

Decrees: High Noon "a beam of sun burns every foe" is false (no burn is laid, `castDecree`), but another worker had already changed it to "strikes"
when I got there; my test holds it.

### Fixed (stale)
| file | old | new |
| --- | --- | --- |
| src/sim/legacy.ts `whyNotRetire` | "In the Hall already", "Every seat of the Hall is taken: build it up for more" | "In the Lodge already", "Every seat of the Lodge is taken..." (the building is the Mentors' Lodge, `castle.ts`; "the Hall" is the Hall of Heroes now) |
| src/menuHeroes.ts:75,78 | "Retire to the Hall" (heading and button) | "Retire to the Lodge" |
| src/home.ts:1475 | "Build the Hall to seat a ... mentor." | "Build the Mentors' Lodge to seat a ... mentor." |

### Fixed (clean)
None beyond the above (no typos or American spellings found in the area; `test/talents.test.ts` already holds the British spelling).

### Code may be wrong
1. **A talent's `pow` adds to a skill's `tune` instead of multiplying it** (`abilities.ts:powered`: `k = 1 + tal(pow) + more`, and `heroKits.ts:fire`
   passes `more = slot.tune - 1`, so `k = tune + pow`). About 60 nodes say "X hits 40% harder" (and "a third deeper", "half as much again", the deep
   rows' "is 40% stronger still", "The skill is 25% stronger"). That was exact when every skill cast at 1; since the kits each skill has a tune
   from 0.04 to 8, so the words are off by a wide and uneven margin: Falcon Stoop (tune 0.05) +0.4 is nine times as hard; Iaido (0.4) +0.35 is
   +88%; Healing Mist (0.106) +0.5 is 5.7 times; Tomb Rot (8.1) +0.4 would be +5%. For the Mythics (tune 1) the words are exact. The words, the
   node names, docs/notes/talents.md and the Mythics' tune all read as "a share more", so I left every `pow` line as it is. If the code is meant,
   the true words would be "its skills carry 40% more of his attack", for every skill and the ultimate, which no player can use.
   (Also by design, docs/notes/hero-kits.md: `pow`, `dur`, `reach`, `extra`, `skillStun`, `skillSlow` and `refund` reach every skill of the hero, not
   only the one the node names. The named skill does get what is said, so those words stay.)
2. **Bell Warden: two talents share the id `tl_bellWarden_retort`** (`talents.ts` tier 3 "Ringing Retort", every 3rd blow stuns 0.8s; and
   `talentsDeep.ts` bulwark row 6 "Retaliation", `id('retort')`). The deep one is registered last and overwrites `TALENT_ABILITIES`, so a Bell Warden
   who takes Ringing Retort gets Retaliation's counter-strike instead (and its name on the pop-up), and one who takes both gets it twice. The words of
   Ringing Retort are true to its own data; left. My test skips this one id with a comment.
3. **Duo combos set fields nothing reads** (`duoCombos.ts`): `kx.bleedHits` and `kx.shadowShroudUntil` (Samurai & Kunoichi: "blades inflict
   bleeding", "shadow shroud"), `kx.tempReach` (Archer & Lightning Mage: "bonus height reach"), `kx.splashShots` (Rifle Bot & Siege Bot: "explosive
   splash rounds"), `kx.bonusDodgeUntil` (Kitsune & Karasu: "evasive phantasm dodging"). They are declared in `kits/effects.ts` and read nowhere, so
   those halves of the words do nothing. The words were left (the code looks unfinished). The haste, shields, wisps, arcs and blows do run.
4. **Knight & Peasant duo**: it sets `knight.rallyUntil` and raises his power once through the banner (x1.25). When `rallyUntil` runs out,
   `spells.ts` (the rally's end) divides his power by `RALLY_MULT` although the duo never multiplied by it, and the banner's end takes its 1.25
   off too: he probably ends weaker than he began. Not words; worth a look.
5. Small: the tier 2/3 texts "half again on the foes beside the target" (Wildfire, Cluster Rounds, Shrapnel Scatter, Fault Line, Spell Echo) mean
   half the blow (`splash v: 0.5`); "half again" can be read as 150%. Left as the house phrase; say if you want "half the blow".

### For fix-ui
- Talent card (`#talentAsk`), the longer lines now: Retaliation (115 characters), Hired Protection (87), Healing Font (71), Wrath of the Wall
  (unchanged, 107). The well wraps, so I expect no clipping, but they are the longest in the tree.
- Formation sheet: the Hollow Square's line grew from 123 to 131 characters.

### Tests added
`test/fix-words-talents.test.ts` (9 tests, pure modules): every talent's stats named in its words; every talent ability's chance, n-th count, tick,
duration, heal/shield/revive share, pool share of a `charge` (through `CHARGE_TO_POOL`), mana, `LOW_SHARE`, the rally's `BANNER_MULT` and reach, the
guard's `GUARD_SHARE`, melee-only answers; the cast effects' "skill 2 and the ultimate" and their numbers, `skillStun`/`skillSlow`, refund, ultRate,
ultPow, block, thorns, leech, huddle, rage, reach; no "charge"/"skill meter" or gone features in talent words; Poisoned Tips; the Last Oaths' times
against their beats and whom haste and wards reach; the Decrees against their constants; the formation lines against `FORM`; remedies and the risen
line; the one-Mythic rule.

### Existing tests updated
`test/talents.test.ts` (the deep rows' check): the first deep row had to name skill 1; a row whose effect is a cast heal, shield or haste must now say
"skill 2 and/or the ultimate" instead (the old pin held the false words). Nothing loosened: the row is now checked itself rather than "some deep node".

### Ran
- `npx tsc --noEmit`: no error in my files (three in another worker's `test/fix-words-quests.test.ts`).
- esbuild + `node --test` with out dir `out/test-talents` on: fix-words-talents, talents, talent-auto, talentGlyph, talent-arrows, combos, legacy,
  tactic-pick, formations, decree-explain, more-heroes, remedies, mythic-heroes, mythics-finish, ui-standard, codex: 151 tests, 151 pass.
- Not run: `npm run web`, the phone-size screen checks (words only).

### Not checked
- Bond scenes' typos and the bonds' words (switched off, no page shows them); `glyphs.ts`, `enchant.ts` (unreachable).
- The `pow` nodes' sizes were not fixed (see "Code may be wrong" 1); `dur` nodes that give an absolute time ("(6s)", "(4.5s)", "7s", "2.4s", "2.7s",
  "3.5s", "5.4s", "8s", "5s") were checked by hand against the casts' constants (all true) but are not held by the test: those constants are not
  exported.
- A hero whose slots hold book skills (`books.ts`): the nodes that name a skill assume the hero's own kit.
- Shared pages I only read, and found true, without editing: `tips.ts`, `tutorialRules.ts`, `systemTips.ts`, `stallView.ts`, `rankUpView.ts`,
  `tacticsView.ts`, `decreeCard.ts`, `synergyView.ts`. `decrees.ts` was edited by another worker, not me.
- `mythicQuests.ts`, `skillLevels.ts`, the awakening passives: not in my list, not read.

## Area: traits

### Checked

About 330 player-facing lines, each against the code that runs it:

- Trait perks: 26 traits x 3 tiers = 78 badge lines and 78 rules (`TRAITS`), against `PERK` and every hook in `traitPerks.ts`, plus the
  old hooks still used (`battle.ts` Aegis, decoy log, bat swarm, the reach in `strikeDef`; `abilities.ts` wisp; `blow.ts` dodge).
  Trait card words (`traitCard.ts`, `traitCardRules.ts`) and the 48 beat words (`perkFxRules.ts`): names only, all consistent.
- Army weakness: 9 armies' weak/resist lists against their "why" lines, the three built sentences (`WEAK_WORDS`, `RESIST_WORDS`,
  `MATCH_WORDS`), chips, flags, codex line, the tutorial's line; `fightMatch` in `hurt`.
- Boss weaknesses (`weakness.ts`): 19 bosses x 3 clues (all built from the rule data), the four rule shapes against their hooks, mark lines.
- Tiers: `TIERS`, the War Room's tier line (`armiesView.ts`), the tutorial's tier line, against `waveBoost`, `waveFoes`, `tierCrowns`.
- Hall of Heroes: intro, stat rows, set rows and titles, rested mark and tutorial line, against `HALL_RATE/CAP`, `SET_REWARD`, `RESTED_*`.
- Lives: every line found that speaks of lives (first steps, tip, hearts label, wave card, recap, live panel, road waystone, Cursed march,
  the three Vigils, party-fall and out-of-time lines) against `lives.ts`, `chapelRooms.ts`, `march.ts`. No "two hearts" text is left.
- War Horn and Eidolons: 6 riders, horn lines (`eidolonRules.ts`, `sceneReveal.ts`, tutorials), 5 trials (summon and passive texts, cast
  names), 30 chain parts (text against goal data, boss names and wave numbers, cast names; all verified by script).
- Ailments and statuses: 12 ailment texts and about 45 buff/debuff texts in `heroLiveRules.ts` against `ailments.ts`, `spells.ts`,
  `abilities.ts`, `kits/effects.ts`.
- Terrain: 24 codex tips and 9 layout lines against `board.ts`, `battle.ts` (`walk`, `groundTick`), `ailments.ts` (`groundStep`,
  `groundSecond`), `fieldTraps.ts`, `hazards.ts`.
- Stats: 8 figure lines, the score lines, Legendary Resistance, against `stats.ts`, `statRest.ts`, `heroKits.ts` `poolNumbers`.

### Fixed (false)

| file:line | old words | new words | checked against |
|---|---|---|---|
| src/sim/traits.ts:91 (Yokai II) | "a foxfire twin with a quarter of its health" | "a fifth of its health" | traitPerks.ts `PERK.TWIN_HP` 0.2 |
| src/sim/traits.ts:95 (Knightly I, badge and rule) | "10% less damage" | "8% less damage" | `PERK.WALL_TAKEN` 0.92, `perkDamage` |
| src/sim/traits.ts:101 (Holy II) | "mends 1% of its health a second" | "mends 0.2% of its health a second" | `PERK.HALLOW_HEAL` 0.002, aura `every: 1000` (`toolkit/auras.ts`) |
| src/sim/traits.ts:110 (Arcane I, badge and rule) | "tops up a friend's pool 10%" / "gains a tenth of a pool" | "8%" / "gains 8% of a pool" | `PERK.FLUX` 8 of `CHARGE_MAX` 100 |
| src/sim/traits.ts:115 (Frontier I) | "not slowed by mud, tall grass, water or snow" | "not slowed by water, mud, brambles, bogs, lava or hot coals" | `perkFoot`, `GROUND_COST`, `TRAP_SLOW` (tall grass costs nothing; there is no snow ground) |
| src/sim/traits.ts:137 (Vampire III) | "a third of their health and half their bite ... Bosses and nemeses do not rise." | "a quarter of their health and 40% of their bite ... Bosses, nemeses, large foes and summoned ones do not rise." | `PERK.THRALL_HP` 0.25, `THRALL_ATK` 0.4, `perkDeath` |
| src/sim/traits.ts:161 (Warden II) | "...in front of it in the same file takes 5% less" | "...in the same file, within 3 tiles, takes 5% less" | `PERK.SANCTUARY_REACH` 3 |
| src/sim/traits.ts:196 (Arcanist II) | "pool gains a tenth" | "pool gains 5%" | `PERK.SLING` 5 of 100 |
| src/sim/traits.ts:86 (Mystic II) | "(but those that call or raise)" | "(but those that call, raise or move)" | `NO_ECHO` holds `blink` |
| src/sim/eidolons.ts:55 (Askel) | "weakened, 30% less attack, for 8s" | "weakened, 45% less attack, for 10s" | `EFFECT.WEAK_MULT` 0.55, `WEAK_MS` 10000 |
| src/sim/eidolons.ts:77 (Aurelan) | "blinded for 6s" | "blinded for 7s" | `EFFECT.BLIND_MS` 7000 |
| src/sim/eidolons.ts:88 (Voltara) | "stunned for 2s, then slowed for 5s" | "stunned for 2.5s, then slowed for 6s" | `EFFECT.STUN_MS` 2500, `SLOW_MS` 6000 |
| src/sim/terrainInfo.ts:27 (lava) | "Burns whoever steps onto it for 8%..." | "Sears whoever steps onto it for 4% of their health and sets them burning, and takes 4% a second while they stand in it. A slow step." | battle.ts `walk`: `LAVA_BURN * 0.5` with ailments on, `groundStep` burn, `GROUND_COST.lava` |
| src/heroLiveRules.ts:192 (Shocked) | "Jolted each second, and the shock jumps to fighters near it." | "Each second a spark leaps from it to a friend close by, hurting and shocking them." | ailments.ts `spark`: the carrier takes nothing |
| src/heroLiveRules.ts:191 (Chilled) | "Moves and strikes slower; three chills close together freeze." | "Moves and strikes at half speed; three frost chills close together freeze." | `SLOW_MULT` 0.5; `chillFor` counts only `frost` chills |
| src/sim/statLines.ts:104-105 (pool, ultimate) | "...4% a point, against the heroes' average." / "...a point of CHA, against the heroes' average." | the same without "against the heroes' average", numbers now built from `PER_POINT` | `JOINT.pools`/`ultFill` true: counted from +0 since the joint rebalance (`poolNumbers`, `ultFillShare`) |
| src/sim/statLines.ts:232 (Legendary Resistance) | "three in a row it shrugs off" | "after three in a row it shrugs the next off" | `hardGate`: the fourth is the one refused |
| src/armiesView.ts:267 (War Room tier line) | "Foes ×1.75 hp, ×1.45 attack, ×1.05 speed, ..." | "Tougher foes that hit harder, ×1.05 speed, ..." (escorts, boss, crowns and XP kept) | `waveBoost`: a tier's `hp`/`atk` are multiplied again by `answer`, the army's `tierLift` and `tierStart`; the real ratio to Normal runs from x0.6 to x20 by army and wave (table below) |

Real last-wave foe hp/attack against Normal's, for the lead: Orcs Hard 2.6/2.1, Elite 3.8/2.9, Legendary 14.7/10.8, Mythic 20.1/14.0;
Undead 1.4/1.2, 2.1/1.6, 7.9/5.8, 10.8/7.5; Golems 1.2/1.0, 1.4/1.0, 1.5/1.1, 1.6/1.1 (wave 1 of the late armies' harder tiers is
below Normal's: 0.7 to 0.9). No single number is true, so the line gives none. If you want numbers, `waveBoost(a, n, tier)` over
`waveBoost(a, n, 0)` for the last wave is the honest one.

### Fixed (stale)

None in this area's own files: no text here pointed at the Trial, Calamity, Last Stand, Assault, gear, Tavern, rarity, two hearts or
Auto spells (checked by grep; the test holds the trait rules to that).

### Fixed (clean)

| file:line | old | new |
|---|---|---|
| src/sim/hall.ts:111, src/hallRules.ts:20 | "Master of the Marksmans"; Hall stat row "…, Marksmans, …" | "Master of the Marksmen"; "Marksmen" (new `classPlural`; titles are kept by trait id, so no save changes) |
| src/heroLiveRules.ts:506 | 'Opens at level 30' hard-coded | built from `ULT_LEVEL` (same text) |
| src/sim/statLines.ts:101 | crit line's "5%" and "1%" hard-coded | built from `BASE_CRIT`, `PER_POINT.CRIT` (same text) |
| src/sim/terrainInfo.ts:31-32 | (omissions) | ice: "+ Whoever stands still on it is chilled."; shrine: "+ and is cleansed of ailments" (`groundSecond`) |

### Code may be wrong (your call; words left as they were unless noted)

1. **Yokai I "Yokai slip 8% of blows"**: the words, the design note and the name say the Yokai; the code gives the 8% to every hero on the
   side (`traits.ts` tier `effects.dodge` -> `b.traits.dodge` -> `blow.ts` `dodgeShareOf` for any `to.side === 'hero'`). The same holds for
   tiers II and III, which carry it. Words left. If the code is right the rule should read "Every hero slips 8% of blows, and a Yokai that slips one leaves…".
2. **Weakened never fully lifts after a non-Hex weakening**: `weakFor(…, mult)` multiplies power by `mult` (Askel 0.55), but the end
   (`spells.ts` ~1291) and `cleanse` (`ailments.ts` 473) always divide by 0.7. After Askel's 10 s the foe stays at 79% attack for the rest
   of the fight; and a foe already Hexed takes none of Askel's 45%. His rider's words are true for the 10 s.
3. **Frontier I takes away ice's quick step**: `perkFoot` returns true for any ground, so heroes lose `GROUND_COST.ice` (-0.5) too. Small.
4. **Holy II "the ground round each Holy hero is hallowed"**: the aura is centred on the hero and moves with it for the whole wave
   (`at: 'self'`, 600 s); and its foe side is a small strike a second (2% of the party's might less half defence), not a burn ailment.
   Words left ("burnt by the light" reads fine); 0.2% a second is very small next to the Order's Standard's 1%, which may be a slip of a
   decimal (`HALLOW_HEAL: 0.002`), though the note says hallowed ground was cut on purpose.
5. **`vaelkharHeart.ts`/`warHorn.ts` comments** say no save can bind Vaelkhar since CALAMITY-GONE, while CLAUDE.md says LONG-ROAD 4 binds
   him at waystone 20. Comments only, not player words.
6. **Boss arenas' hazards** (`hazards.ts` `ARENA_HAZARDS`) come on other clocks than the codex's tips (rockfall 9 s there, "every 10 s" in
   the tip, which is `TRAPS.CLOCK`, the ordinary fields'), and the arena-only hazards (lava flare, spring, stampede, timed spikes, a river's
   current) have no codex entry. Tips left.

### For fix-ui

- src/sim/terrainInfo.ts lava tip grew by about 45 characters, ice by 40, shrine by 30 (codex Terrain tab tooltips).
- src/sim/traits.ts Vampire III rule grew by about 30 characters, Frontier I by 15 (trait card wells).

### Tests added

`test/fix-words-traits.test.ts` (9 tests): every trait's shape and no gone words; every origin's and class's rule and badge held to
`PERK` (about 120 assertions: percentages, seconds, tile reaches, counts, the fractions written as words); the six Eidolon riders to
`EFFECT`; the trials' summon counts; the lives' words to `LIVES`/`REVIVE_MS`/`RITES`; weakness, tiers, the Hall's plural and rested
words; the ailment words; lava, shrine, ice and the stat figure lines to their constants. Pure modules only (three page files are read
as text).

### Existing tests updated

- test/terrain.test.ts:241: the lava tip pinned `LAVA_BURN` (8%); now `LAVA_BURN / 2` (4%), with why.
- test/stats-saves.test.ts still passes unchanged (its /three in a row/ still matches).

### What ran

- `npx tsc --noEmit`: no error in any file of this area.
- esbuild + `node --test` in `out/test-traits`: fix-words-traits, terrain, stats-saves, stats-3, trait-card, traits, trait-badges,
  trait-perks, hall, hall-plaque, eidolon*, ten-lives, living-fields-traps, army-weakness, hero-live-stats, ui-standard, tutorial*,
  codex*: 331 tests, 331 pass.

### Not checked

- `docs/notes/trait-perks.md` and `eidolon-riders.md`'s first table still carry the old numbers for the lines fixed above (docs, not
  player words; not edited).
- `src/hall.ts` is the Rookery's page (ravens, shop): only its Eidolon plaque words were read. `combatIconRules.ts`, `statPower.ts`,
  `power.ts`, `hornFill.ts`, `eidolonShapes.ts`, `landTerrain.ts`, `weather.ts`, `health.ts` hold no player-facing sentences.
- Eidolon strike shares (65% / 45% / 25%) are not stated to the player anywhere I found; the shaped strikes' per-hit multipliers
  (`eidolonShapes.ts`) were not summed against them.
- The trial bosses' passives were checked against the numbers beside them (block, scales, leech, thorns), not against how `abilities.ts`
  runs each passive field (the foes worker's ground).
- Chain goals: "on Hard" against `tier: 1` was taken as written; whether the goal counts harder tiers too is the quests worker's rule.
- XP "×N" on the War Room tier line was not measured against a fight's real XP (it is `tier.xp` x `armyXpShare`, which takes the lift out by design).

## Area: spells

### Checked
Every entry read against the code that runs it (not the comment beside it).
- Spell lines (`SPELLS[id].text`, `src/sim/spells.ts`): 85 of 85, each against its `castSpell` case, `settleFalls`, `spellShapes.ts` `REACH`, `ailments.ts`, `toolkit/walls.ts`.
- Enhancement lines (`RIDERS`, shown on the spell's card as "Enhancement: ..."): 85 of 85, each against the `top` branch of its cast.
- Spell passives (`SPELL_PASSIVES`, `src/sim/spellPassives.ts`): 255 of 255 (85 spells x 3), each against its `passiveCast` case, its `doLater` / `tickZone` work and its hook in `spellPassiveFx.ts` (`taken`, `pool`, `broke`, `landed`, `spare`, `fell`), plus the readers outside it (`battle.ts` march x2.5, undying, shield burst; `abilities.ts` `critOf` keen, `GUARD_SHARE`, `BRITTLE_MULT`; `spells.ts` `speedOf` Overdrive).
- Passive unlock words (`passiveBlock`, `passiveNeed`): built from constants, fine.
- Spell card (`spellStats.ts` `DEFS`, `strikeDefs`, `reachLine`, `spellCard`, `coolAt`): about 75 spells' stat rows and all 85 Reach lines, each constant against the one the cast uses.
- Shape words (`REACH_WORDS`, 11) against `inReach` tile counts.
- King's tree (`kingTree.ts`): 6 passive word kinds (48 named passives), 16 Key Passives, 9 block reasons, respec/refund costs; `king.ts` level line; `kingsOwned.ts` `kingWay`.
- King page (`kingView.ts`): about 30 strings (plate, slots, node card, buttons, well, foot).
- Decrees (`decrees.ts` 8 lines, `decreeWords.ts` 5 lines) against `castDecree` and `feedDecree`.
- Spell fan / aim / Settings: `spellFan.ts` (5 strings), `spellAimRules.ts` (none player-facing), Settings "Pause while aiming" against `AIM_RATE`; `kingPick.ts` (8), `kingMomentRules.ts` (4), `kingBadgeRules.ts` (1), `spellTierCard.ts` + `noticeRules.ts` spells words (5), `rulerRules.ts` (10 flavour lines, no numbers).
- Spell slots / sources (`spellSlots.ts`, `spellSources.ts`, `spellRanks.ts`, `schools.ts`, `spellbook.ts`): read; see "Code may be wrong" 1: none of these words reach a player any more.

### Fixed (false)
| file:line | old words | new words | checked against |
|---|---|---|---|
| src/sim/spells.ts:432 (`RIDERS.snare`) | the thorns hold for 3s | the thorns hold for 4.5s | `castSpell` 'snare': `(top ? 3000 : SNARE_MS) * reachScale('snare')` = 3000 x 1.5; the spell's own line already says 3s, so the Enhancement read as no change |
| src/sim/spells.ts:144 (wolves) | Two Dire Wolves come up... | Two wolves come up... | `castSpell` 'wolves': `addUnit(b, 'wolf', ...)`, the unit named "Wolf" (the Dire Wolf is another unit, used only by the Alpha passive) |
| src/sim/spellStats.ts `reachLine` (gravityWell) | A 5x5 | Within two tiles | `castSpell` 'gravityWell': `apart(y, {u,v}) <= 2`; `apart` is steps along rows and columns, so a diamond, never a 5x5's corners |
| src/sim/decrees.ts (highNoon) | ...a beam of sun burns every foe | ...a beam of sun strikes every foe | `castDecree` 'highNoon': `kingStrike(LANCE_POWER)`, no `burnFor` ("burns" is the ailment everywhere else, as in Red Sky) |
| spellPassives.ts shieldBash I (Shield Charge) | ...and any foe it hits is stunned | ...and the foes beside where it lands are stunned 1s | `passiveCast` 'shieldBash:1': every foe within 1 of where it ends, `stunFor 1000` |
| shield I (Shatter Guard) | ...for what it held | ...for 60% of what it was worth | `passiveHooks.broke`: `held * 0.6` |
| rally III (Rolling Rally) | 4s on the hero nearest the tile... | 40% harder for 4s on the hero nearest the tile... | `PV.rolling` 1.4 (the spell's own is 25%; the line gave no number) |
| bulwark I (Iron Formation) | ...for each hero beside it (up to 50%) | ...for each hero right beside it (four at most) | 'bulwark:1': `apart === 1` gives four neighbours at most, so 40% is the most; see "Code may be wrong" 5 |
| quake I (Fissure) | ...cracked: foes crossing it are slowed for 6s | ...cracked for 6s, slowing the foes on it | zone 'crack' lasts `PV.crackMs` 6000 and chills 1.2s a second those standing on it |
| ironSkin I (Iron Statue) | ...the foes that strike it are drawn to it | ...the foes within two tiles are drawn to it | 'ironSkin:1': taunts `apart <= 2`, whoever they were striking |
| meteor I (Split Meteor) | ...each blasting a 3x3 at 45% | ...at about half strength | `METEOR_POWER * 0.45` against the meteor's own `METEOR_POWER * 0.83` (its diamond's share) = 54% |
| inferno I (Pillar of Fire) | ...five times as heavy | ...about six times as heavy | `INFERNO_POWER * 5` against the spell's own `INFERNO_POWER * 0.85` = 5.9x |
| smite I (Judgement) | Heavier the more health the foe has lost | Strikes the sturdiest foe in the 3x3: lighter on an unhurt foe, far heavier the more health it has lost | 'smite:1': sturdiest of the 3x3 (the spell itself strikes the tapped tile), x0.5 at full health to x2 |
| smite III (Martyr's Light) | The foe is marked; ... | The sturdiest foe in the 3x3 is struck and marked; ... | 'smite:3': the same pick, and it strikes |
| shatter III (Shatter Field) | ...wherever it stands, at half | ...wherever it stands: a lighter blow, never doubled | 'shatter:3': `SHATTER_POWER` (90) flat; the spell's own is 121, 241 on the chilled, so "half" was 37% or 75% |
| glacier II (Crevasse) | The row's middle three tiles crack | The tapped tile and the one either side of it crack | 'glacier:2': `Math.abs(y.u - u) <= 1` round the tapped tile, not the row's middle |
| glacier III (Frozen River) | ...chilling whatever steps on it | ...chilling the foes on it | zone 'ice': `onTiles` is foes only |
| briarLash I (Binding Lash) | Holds the first foe in the row 1.5s instead | Strikes only the foe in the row nearest the tapped tile, and holds it 1.5s | 'briarLash:1': nearest by column to the tap; struck too |
| poison I (Drifting Cloud) | Drifts a tile... | A 3x3 cloud that drifts a tile... | clouds pushed with no `reach`: a 3x3, where the spell's own is a 5x5 |
| poison II (Choking Cloud) | A lighter poison, and... | A smaller cloud, a 3x3, and... | cloud `mult 0.6` on a 3x3: the same bite as the spell's 5x5 (its share is 0.6), so not lighter, only smaller |
| poison III (Concentrate) | One tile, five times the poison | One tile, about eight times the poison | 'drop': `POISON_DMG * 5` against the spell's own bite `POISON_DMG * 0.6` = 8.3x |
| gardensDue I (Harvest) | ...healing your heroes by what they would have done | ...and every hero heals 4% for each one ended (up to 40%) | 'gardensDue:1': `Math.min(0.4, 0.04 * stacks)` |
| fallingStar II (Homing Star) | ...twice as heavy | ...half again as heavy | `STAR_POWER * 2` against the star's own `STAR_POWER * 1.34` = 1.49x |

### Fixed (stale)
None in my files' live words. (The stale ones found are in other workers' files: see "Code may be wrong" 1.)

### Fixed (clean)
| file | change |
|---|---|
| spells.ts cleanse | "shake off burns, bleeding, curses, slows, holds and charms" -> "shake off every ailment" (`cleanse()` lifts all of them, poison and shock too; matches the Enhancements' "lifts every ailment") |
| spells.ts staticShock, spellShapes.ts `REACH_WORDS.bigCross` | "a cross five tiles each way" -> "a cross five tiles across" (it is two tiles each way; now worded as the diamond is) |
| spellPassives.ts staticShock III, thornMantle I | added the "6s" the code runs them for (`zap`, `thorn`) |
| spellPassives.ts mendingFrost III | added "by 30%" (the heal it waits to give) |
| kingView.ts | "opens at 24 points spent" now built from `KEY_NEED` (same text) |

### Code may be wrong
1. **Spell slots are dead, and three live lines still describe them.** The fight casts `kingCastList` (the king's three battle slots, all open from the start; `main.ts tellSpellSlots` is emptied, "no slot is told any more"). `spellSlots.ts`, `SLOT_STARS`, `tellSlots`, `slotLockLine`, `spellRanks.ts` marks and the old `spellbook.ts` screen are reached by nothing a player sees (the Spells tab shows `kingView`). But in other workers' files, still shown: `src/tutorialRules.ts:126` "A second spell slot ... Army stars open more of your king's spell slots: four in all" (opens at 3 stars); `src/tips.ts:30` "you begin with Heal ... More slots open as you win stars" (a new save begins with its king's first two spells; Heal only for the Sun Viper); `src/tips.ts:37` "up to four as stars open slots, three of your ruler's school and one of any". I did not edit them (not my files, and the tutorial's whole premise needs your call).
2. **Nine passives of whole-field spells speak of "the tapped tile", but a whole-field spell is never aimed**: `spellFan` calls `castAll`, which casts at (0, 0), the foes' far corner. So Rally to Me (heroes within two tiles of the corner: none), Rolling Rally and Focused Cry and Thunder Step and Sun Aura (the hero nearest the corner), Fissure (always column 0), Zero Point and Eye Centred (foes within two tiles of the corner), Spray Line (row 0: no hero) do little or nothing. Words, design note and names agree; the aim is missing. Words left.
3. **Gravity Well's Enhancement does nothing**: "they are dragged a tile further" is `Math.min(top ? 3 : WELL_REACH, apart)` on foes with `apart <= 2`, so 3 never applies (the same in Collapse). Words left.
4. **Smite's Enhancement** says "stuns for 1s"; the code is `freezeFor(1000)` (an ice freeze, brittle and all, from a bolt of light). Looks like `stunFor` was meant. Words left (it is held for 1s either way).
5. **Iron Formation's cap** (`formationMax` 0.5) cannot be reached: `apart === 1` counts only the four tiles right beside. Words now say "four at most"; if diagonals were meant, the code wants `ring`.
6. **Constrict** (snare III) holds the foes on the lance of four tiles but its squeeze reads `foesIn(l.u, l.v)` with no spell id: the 3x3. Foes on the lance's far two tiles are held and never squeezed; a foe beside the lance, stunned by something else, is.
7. **Call the Wolves**: the comment and old words said Dire Wolves; the cast raises `'wolf'` (boosted). Words fixed to "wolves"; if Dire Wolves were meant the code is the bug.
8. **Shed Skin** pays its extra mana as `PV.chargeBack - 1` (Shield Charge's knock-back number) and caps at a literal 10. Right today, fragile.
9. Several passives of the reshaped spells still work on a 3x3 and raw power (Drifting Cinders, Frost Pulse, the passives' poison clouds, Star Trail): not said to be otherwise, so no words changed beyond the table above.
10. Champion (raisedead I) raises the strongest fallen foe anywhere, but `castSpell` still refuses the cast unless a foe fell in the tapped 3x3. Total Eclipse's darkness stays where the sturdiest foe stood; it does not follow it ("round the sturdiest foe" left as is).

### For fix-ui
- Passive lines now a little longer on the node card's three side-by-side buttons (the tests allow 120): Rolling Rally 110, Judgement 103, Split Meteor 103, Martyr's Light about 90. Longest already there: Hidden Trap 111, Hearth Ring 109, Bone Pillars 109.
- Reach line "Within two tiles" (Gravity Well) is longer than "A 5x5" in the stat grid.

### Tests added
`test/fix-words-spells.test.ts` (10 tests): no gone thing, doubled word or American spelling in any spell line, Enhancement or passive; Basics say free and `BASIC_MANA`; 21 shares, 31 times and 16 counts in the spell lines against their constants; each reshaped spell names its shape and `REACH_WORDS` match `inReach` counts; the Enhancements' times and counts (the snare's 4.5s among them); the spell card's lines against constants and `TREE_POWER` / `TREE_COOL`; the passives that compare with the spell (Split Meteor, Pillar of Fire, Concentrate, Homing Star, Shatter Field) against `reachScale`; about 150 passive numbers against `PV`; the tree's passive words against `MOD_STEP`, the keys against their mods; the Decrees against their constants.

### Existing tests updated
None needed (no test pinned a changed string).

### What ran
- `npx tsc --noEmit`: clean.
- With out dir `out/test-spells`: fix-words-spells, decree-explain, king-first-1/3/5/9/10/11, king-spells-b2/b3/b4, owner-list-c, spell-aim, spells, spells-more, spellbook, spell-slots, ui-standard: 145 tests, 145 pass.

### Not checked
- `docs/design/spell-passives.md` and the notes still carry the old passive words (docs, not player-facing; not edited).
- `autoCast.ts` (the bot) and `spellSounds.ts`: no player words.
- The fan's and the aim's on-screen behaviour was read in code only, not on a phone (no page or layout changed).
- `rulerRules.ts` flavour lines and `kingPick.ts`: read for cleanliness; no numbers to check.
- Hero-facing "the king's" wording for a queen ruler (`rulerWords`) in spell lines such as Time Slip: not examined.

## Area: boons

### Checked
About 330 player-facing descriptions/lines, each read against the code that runs it:
- Run Boons (`relics.ts`): 30 (text + 9 prices) vs `effects`/`hooks`, and every hook's executing code in `relicFight.ts`, `battle.ts` (`hurt`: the Phoenix's third), `abilities.ts` (regen, set burn/chill/bleed, team guard), `spells.ts` (`relicMana`, `speedOf`), `run.ts` (`addRelicMarks`). Growth lines and the Phoenix/Crown-Piece lines of `relicCard.ts`.
- Eidolon hoard Boons (`relicSets.ts`): 18 (+4 prices); chapter/hoard tiers: 24 (two + three of 12 sets), the bound echo vs `ECHO_FILL`/`ECHO_RIDER`.
- Long Road Boons and prizes: `roadBoons.ts`, `roadBoonsView.ts`, `codexBoons.ts` (6 lines), `roadPrizes.ts` (11 prizes, 4 kind words), the 21 legends' `source` lines vs `ROAD_PRIZES` (not shown to players now, but all agree).
- Kept relics: 21 `keptRule`s at every rank vs `keptFight.ts`, `lives.ts`, `decrees.ts`, `run.ts` `livesMax`, `runGear.ts`, `traitPerks.ts` `spellPower`; 4 feats; `whereFound` (all rarities and the 9 armies' own relics vs `ARMY_RELIC`, `SHELF`, `CARAVAN_RELIC`, `CHEST_BUNDLES`); the Relic Altar's odds/pity lines; Reliquary, picker, seal and reveal lines (about 30).
- Runes: `runeText`/`runeTotals` (built), 6 signatures and 6 flourishes vs the abilities in `equipBases.ts`/`equipBasesNew.ts` and `equipFx.ts` `fire`; `runeFloat.ts`, `runeFloatRules.ts`, `runeTray.ts` notes (12 lines); merge/bag/socket/wave rules.
- Old gear catalogue reaching players: `describeAbility` (9 triggers, 30 kinds) vs `equipFx.ts` `fire`/`nums`, `GUARD_SHARE`, `BANNER_MULT`, `LOW_SHARE`, the dots in `ailments.ts`.
- Twists: 16 vs `battle.ts`, `spells.ts`, `twists.ts` `twistBoard`.
- Events (off behind `RUN_EVENTS`, but a saved card still plays): 5 plain kinds, 16 road cards (about 45 options) vs `chooseOption`/`applyRoad`/`addBuff`; the cart: 3 potions, sellsword, guest, rummage.
- Shop/chests/traders/currencies: chest shop note + 3 tome lines vs `TOME_DROPS`, `shopPrice`, stock; tomes page (8 lines), skill-book page (14 lines) vs `books.ts` (`studyLength`, `studentCap`, `CROSS_TUNE`, rooms); caravan and stall block lines; remedies' 5 texts; `rewardWords`, `dropWords`, `waveCard` notes, `runSpoils`.
- Rookery cost words (`gacha.ts` `ratesText`, `pityLine`, `luckyLine`) vs `unlockRules.ts`/`unlock.ts`/`meta.ts` (`RANK_MULT`, `MAX_RANK`, `LUCKY_ODDS`, `pityAt`/`pityDue`, `drawPool`).
- A stale-word sweep of all the area's files for the gone things (Calamity, Trial, Last Stand, Assault, Smithy, Tavern, hearts, gear, "relic" for a Boon): only the items below.

### Fixed (false)
| file:line | old words | new words | checked against |
|---|---|---|---|
| src/runeFloat.ts:734 | "Drag any rune of level II onto it to make Ember III: the merged rune takes the kind of the one it lands on. ..." | "Drag another Ember rune of level II onto it to make Ember III: only two runes of one colour and level merge. ..." | `sim/runes.ts` `canMerge` (same kind and level only, RUNE-SAME-KIND) |
| src/sim/runes.ts:93 (`RUNE_FLOURISH.ember`) | "Ember V: blows burn" | "Ember V: three blows in ten burn" | `equipBases.ts` `dragonfire` (`trig: 'hit'`, `p: 0.3`) run by `equipFx.ts` `fxBlow`/`lucky` at `FLOURISH_S` 1 |
| src/sim/relicSets.ts:123 (Treasury, three) | "+10 gold for every win, and +3% hp" | "+10 gold more for every win, and +3% hp" | `relicSets.ts` `tiersOn`/`setBonus`: the three adds to the two's +6 (16 in all); the Hunt's three already says "faster still" |
| src/gacha.ts:345 (`ratesText`) | "Ten heroes answer only when word of your deeds reaches them, never by raven" | "Fifteen heroes ..." (built: `contentCountWord()`) | `unlockRules.ts` `CONTENT_KINDS` (ten tales + five Mythics), `PULL_HEROES`, `unlock.ts` `drawPool`/`giveShards` |
| src/sim/equipment.ts:92,95 (`describeAbility`) | "Every 3th blow: ..." (Flurry, Bolt Volley; shown on an awakening's "grows stronger" line) | "Every 3rd blow: ..." (new `nth`: 1st, 2nd, 3rd, 4th...) | `equipBases.ts` `flurry`/`boltVolley` `n: 3`; `awakenView.ts:101` |

### Fixed (stale)
| file:line | old | new | why |
|---|---|---|---|
| src/events.ts:216 (satchel card) | "No Boons yet: events, chests and merchants have them." | "No Boons yet: the Long Road's mid-bosses offer them." | `RUN_EVENTS` is off; the only source now is `roadBoons.ts` `offerBoons` |
| src/runeTray.ts:189 | "...Hester sells them; the War Council's Supplies tab packs them for a run." | "...Hester sells them; a run carries the best you own." | the Supplies/Satchel drawer left with PARTY-LINE 2 (`remedies.ts` `satchelFor`) |
| src/sim/roadPrizes.ts:65 | prize word "(Legendary)", e.g. "Helm of Seven Winters (Legendary)" | "(legend)" | "Legendary" was the gone gear's grade; the prize is a record in the codex's Legends tab |

### Fixed (clean)
| file:line | old | new |
|---|---|---|
| src/sim/twists.ts:76 | "Hot coals smolder across the earth" | "smoulder" (British) |

### Code may be wrong
1. **Marrow Chalice gives half lives at ranks II and IV.** `KEPT.marrowChalice.n.lives = [1, 3]` steps evenly (`rankValue`): 1, 1.5, 2, 2.5, 3. `run.ts` `livesMax` adds it unrounded, so a run starts with 11.5 or 12.5 lives, the card says "A run starts with 11.5 lives (not 10)", and the wave card can say "0.5 left". The design note (`docs/notes/kept-relics-design.md:81`) says "11 → 13 lives". The words are true to the code, so I left them; the code probably wants a round/floor in `keptLives` (and `rankDiff`/`keptRule` would follow).
2. **A twist's gold is read by nothing.** `TwistFx.gold` ("Blood moon: ... and drop double gold", "Treasure ground: +50% gold for the win") has no reader anywhere in `src/` since the old tower left. Neither twist is laid by anything now (no daily theme or road card names `bloodmoon` or `treasure`), so no player can read the lines; left as they are. If either is ever used again the gold needs a hook in `run.ts`.
3. **`rankDiff`'s "Lives +1 → +3"** (`relicLookRules.ts`) is the same table: a II → III card would read "Lives +1.5 → +2". Follows item 1.
4. (Not mine to change, for whoever has `roadRules.ts`.) `waystoneLines`: "Your lives are refilled to ten." A run carrying the Marrow Chalice has more than ten (`livesMax`); worth a check of what the waystone refills to.

### For fix-ui
- src/runeFloat.ts:734: the rune card's merge note is about as long as before (some 140 characters either way), so no new risk; listed only because it changed.
- src/gacha.ts `ratesText`: unchanged in length (one word), already the longest paragraph on the Rookery's rates.
- src/sim/runes.ts: "three blows in ten burn" is longer than "blows burn" in `runeTotals` (a hero's rune line under its name in the tray, `runeTray.ts:118`) and in `runeText` on a level V Ember's card.

### Tests added
`test/fix-words-boons.test.ts` (13 tests): every keep Boon's and hoard Boon's line against its `effects`/`hooks` (48 Boons, the combined figures computed: the Cloak's 12%, the Scale's 7%, the Charm's 21%, the Glass's 20%, the Gauntlet's 10%); the 12 sets' tiers and the echo; the road's offer; the waystone prizes and legends' sources; the kept relics' fixed numbers (`LANTERN_LIVES`, `WOVEN_MS/MAX`, `EMBER_START`, `HOURGLASS_MS`, `LIVES`, `REVIVE_MS/HP`, `WEAK_MULT`, `SHADE_UNDEAD`, the rank gates, the feats); runes (six kinds, bag, sockets, every eighth wave, twins only, the page's note); signatures and flourishes against their abilities; `describeAbility`'s ordinals and constants; the twists' numbers and spelling; potions, shrine/training constants, remedies; the Rookery's count; the Scriptorium's three quarters and the chest shop's tome lines.

### Existing tests updated
- `test/long-road.test.ts:476`: 'The Unwritten Book (Legendary)' → 'The Unwritten Book (legend)'.

### What ran
- `npx tsc --noEmit`: clean (no errors at all at the time).
- Bundled to `out/test-boons` and ran with `node --test`: fix-words-boons, long-road, long-road-5, relics-2, relics-3, road-boons, rune-float, runes, runes-page, twists, midEvents, events, kept-relics, kept-relics-5, summon-odds, hero-shards, no-last-runes, rune-floor, run-tally, first-hour-2, awaken, ui-standard: 287 tests, 287 pass, 0 fail.
- Not run: `npm run web`, the phone-size screen checks (words only; no layout touched), the full suite.

### Not checked
- `src/stallView.ts` and `src/sim/stall.ts` beyond a read: another worker has `stallView.ts` open (it already fixed the same stale "Supplies tab" remedy line there), so I left both alone.
- The skills the books teach, the awakening passives' own lines in `awaken.ts` (e.g. "Below a third hp" where `LOW_SHARE` is 35%), talents: other workers' areas. `describeAbility` itself says "below 35% hp" and is right.
- `chestStash.ts`, `armyStars.ts` chest contents, `rookeryRules.ts`/`rookeryView.ts`/`ravenWords.ts`, `codexView.ts` beyond the Boons tab, `relicFxRules.ts`, `tutorialRules.ts`' relic lines: skimmed for numbers only, not held line by line.
- `carry.ts`, `waveGains.ts`, `run.ts`: they hold almost no player words (gold per wave, interest and reroll costs are not described in these files); where those are described (tips, tutorial) is another area.
- The events and the cart are off (`RUN_EVENTS`): read and compared, but I did not stage each card in a fight; the existing `events`/`midEvents` tests pass.
- The shop note "Chests hold ravens and XP tomes" is true but leaves out the relic shards every chest holds and the Rare book a silver or gold chest may; left, as adding it would lengthen the note.
- Daily themes' `idea` lines (they lay twists) are not in my list.

## Area: foes

Note first: **the Nemesis War is switched off** (`NEMESIS = { on: false }`, `src/sim/nemesis.ts`, OWNER-LIST B), so no player can read any of
its words today. I checked its rules text against the hooks (traits, weaknesses, temperaments, hunt, plots, spare, duel card) and pinned them
in tests, but only skimmed its long tail of News lines. The live areas (foes, armies, codex, daily, road, unlocks) got the full pass.

### Checked

About 520 player-facing lines, by kind:

- Foe roles (`foes.ts` 70, `eliteFoes.ts` 12, trials 5): each against its kit and way of moving.
- Foe passives: 47 in `foeKits.ts`, 22 boss/army ones in `abilities.ts` (lines 1553-1647), 12 elites, 5 trials: every number against
  `onStrike`, `afterBlow`, `rageOf`, `gangOf`, `farOf`, `finishOf`, `preyOf`, `critOf`, `tickStatus`, `dodgeShareOf`/`acAgainst`.
- Foe skills and ultimates (about 45 texts): each against its cast (`groundSlam`, `gust`, `summonImps`, `meteor`, `holdTheLine`, `ravage`,
  `pounce`, `chargeAt`, `pipes`, `gaze`, `stoneCurse`, `nineTails`, `banner`, `flurry`, `raiseDead`, `soulNova`, `shardBurst`,
  `healingMist`, `snareTrap`, `whirlwind` + its bleed rider, `hex` + `HEX_DRAIN`, `grapple`, `dirge` + its weak rider, `mirrorImage`,
  `dive`, `shieldWall`, `callPack`).
- Boss signatures (35 names) and phase lines (10): names and flavour only, no numbers told to the player.
- Foe lore (72 lines of `FOE_LORE`) for stated facts.
- Armies: 9 blurbs against their waves; star conditions (`armyRules`) against `timeTarget`, `partyFalls`, `bossFell`; chests and
  first-clear lines; the army page's about 30 strings; `unlockLine`; tier line.
- Codex: `whereMet`, `tipsOf` (30 tips), milestone and progress lines, `codexView.ts` strings.
- Nemesis War: 23 traits, 6 weaknesses, 8 temperaments, hunt/plot/spare/duel card words, about 60 `nemesisView.ts` lines (rules text).
- Daily: 18 theme ideas against the trait tiers they wake and their twists; goal, bonus-star, blurb, status and card lines.
- Long Road: `roadRules.ts` (all), `roadView.ts`, `roadMapRules.ts`, `road.ts` blurb and marks.
- Unlocks: `modeUnlock.ts`, `featureUnlocks.ts`.

### Fixed (false)

| Where | Old words | New words | Checked against |
|---|---|---|---|
| `src/sim/dailyThemes.ts:60` (Spellstorm) | Casters refill their pools twice as fast, and mana surges. | Mana surges, and the Casters count one more: three of them and every fifth Caster skill casts twice. | `countTraits` `featured` (+1, `FEATURED_PLUS`; the old doubled bonus is gone), `TRAITS.caster` tier 4 Overcast, `TWISTS.mana` |
| `src/sim/dailyThemes.ts:65` (Holy Vigil) | ...and the Holy stand longer. | ...and the Holy count one more today. | same: the old +hp bonus doubled is gone; two Holy + 1 wake Consecrated Ground |
| `src/sim/abilities.ts:1571` (Shaman King, Spirit Ward) | Its foes near it take half damage for 3s | Its friends within 2 tiles (and it) take half damage for 3s | `holdTheLine` (own side, reach 2, `HOLD_MS`) |
| `src/sim/foeKits.ts:33` (Skeleton, Bone Shield) | Blows from the front lose an eighth | Blows from the front lose 12% | `block: 0.12` |
| `src/roadMapRules.ts:175` (a lit waystone's line) | Waystone 1 · start from stage 11 with 655 gold | Waystone 1 · lit · start from stage 11 | `roadStarts`: a waystone with its snapshot starts the run as it stood (`CHECKPOINT_LINE`), not with `roadBudget` gold; the choice below says which |
| `src/sim/codexLore.ts:67` (Vexor) | summons another ragged dozen | summons another ragged pair | `summonImps` `SUMMONED = 2` (also in `docs/lines/new-lines.json`, which a test holds to the code) |
| `src/nemesisView.ts:211` (spare note) | ...names the nemeses in each next wave of its army's runs, and gives you the scouts' report on its hold. | ...and names the nemeses in each next wave of its army's runs. | `spareKneeler`: no report is given (the Assault's holds are gone) |

### Fixed (stale)

| Where | Old | New |
|---|---|---|
| `src/sim/codex.ts` `whereMet` | "Stages of a run", "Boss stage of a run", "Boss stages of a run" (24 entries) | removed: every run has a mode now (army, daily, road, quest, muster), none walks the old bands. An entry no army fields says "No army marches with it now" (Satyr, Skeleton Archer) |
| `src/sim/featureUnlocks.ts:24` | Rune Auto unlocked · socket your runes with one tap | Rune Auto unlocked · Auto sets your runes as it places your heroes (RUNE-FLOAT: no bench, Auto does it as it places) |

### Fixed (clean)

- `src/sim/abilities.ts:1618` Fox Witch's Hex: "the three toughest foes ... and he drinks" to "the three toughest heroes ... and she drinks" (her lore calls her she).
- `src/sim/foeKits.ts`: eight army foes showed a hero's skill text word for word in the bestiary ("healing him", "Foes near him turn on
  him", "at a foe"). Each now has its own words from the foe's side, same name, key and cast: Black Werewolf (Ravage), Grove Satyr (Pipes of
  Pan), Minotaur (Gore Charge), Gorgon (Petrifying Gaze), Fox Spirit (Mirror Image), Karasu Tengu (Dive), Yamabushi Monk (Wind Gust), Iron
  Golem (Shield Wall, now "Heroes within 3 tiles turn on it"). Done with the file's own `as()` helper; fights unchanged (tests below).

### Code may be wrong

1. **Skeleton Archer cannot be met.** `boneArcher` stands only in the old `FOE_BANDS` (`skeletons`, `shamanKing`), which no live mode
   fields (the Undead Legion uses `boneVolley`; no quest battle has it). The bestiary lists and counts it, so the 100% Bestiary milestone
   (60 crowns, a raven) cannot be reached on a new save.
2. **Harder tiers are not the tier's multipliers, and early waves can be weaker than Normal's.** Real foe hp/attack against Normal
   (`waveBoost`), last wave, then wave 1 hp: Orcs Hard x2.59/2.14 (w1 x2.59), Legendary x14.7/10.8; Undead Hard x1.39/1.15 (w1 x0.70);
   Infernal Hard x1.22/1.01 (w1 x0.73), Elite x1.36/1.02 (w1 x0.82), Legendary x1.47/1.08 (w1 x0.88); Yokai and Golems the same shape,
   Mythic x1.61/1.12. The page said "Foes x1.75 hp, x1.45 attack" (false everywhere); another worker has already changed it to "Tougher
   foes that hit harder", which is true of the last wave but not of wave 1 in the late armies, and barely true of attack (x1.01). Your call
   whether the words or the `tierStart` tuning should move.
3. **Wave star "No one fell"** (`stars.ts`, outside my list): it is earned when every hero stands at the end, so a hero a life raised
   still earns it. The army's "Flawless" does count `lifeRises`.
4. **Nemesis, for the day it comes back**: trophies are taken from gear slots (`revenge.ts` `TROPHY_SLOTS`, `m.equipment`), and gear is
   gone, so "it takes a trophy" and the Trophies section will be stale; `nemesisView.ts:464` promises "A Boon choice ... and the
   warchiefs' name plates, come to the Spoils later in the War" (never built); `spare.ts` comments still say the scouts' report is given.
5. Nyssa's role "Poisons the toughest heroes": her skill is Eldritch Blast (a curse and a shove); only her blows poison. Nemesis-only.

### For fix-ui

- Spirit Ward's text and the eight foe skill lines above are a few characters longer or shorter than before; the Spellstorm idea is 93
  characters (the longest idea is 103). Nothing I expect to overflow, but none was looked at on a phone.

### Tests added

`test/fix-words-foes.test.ts`, 18 tests: every foe passive's text against its numbers (block, dodge, leech, huddle, gang, far, through,
rage, scales, regen, aura, thorns, prey, finish, crit, pierce, slow, frenzy, steady) over 70+ foe kits; chargers against `CHARGE_RUN` and
`CHARGE_MULT`; borrowed skills told from the foe's side; trial summons' counts; star conditions' clock against `timeTarget`; army blurbs
against their bosses; `whereMet` free of gone modes and naming each army; daily ideas against twists and the trait tier they wake; road
lines against `STRETCH`, `LIVES`; unlock lines; nemesis traits and weaknesses parsed and run through `nemHurt`/`nemMove`/`nemSpare`/
`nemStrike`; temperaments against `TEMPER_FIGHT`/`TEMPER_FLEE`/`TEMPER_COUNCIL`; the War's hard-coded page numbers; the duel card.

### Existing tests updated

- `test/long-road-map.test.ts:112`: the lit waystone's line.
- `docs/lines/new-lines.json` (`foe_lore.eliteVexor`), which `test/new-lines.test.ts` holds to the code.

### What ran

- `npx tsc --noEmit`: clean.
- My test plus 30-odd neighbours in `out/test-foes` (codex, foes, foe-styles, daily-builds, featureUnlocks, first-hour, goals-audit,
  long-road, long-road-map, loose-ends, ailments-identical, autoplay, council, nemesis-depth, army*, boss*, daily*, and every test that
  names a changed foe or reads `skill.text`/`passive.text`): 397 tests, 396 pass. The one failure is `test/new-lines.test.ts` on
  `LOADING_TIPS` (Armoury/Reliquary), another worker's edit in `quipData.ts`; its `FOE_LORE` half I checked on its own and it matches.
- Not run: `npm run web`, the full suite, phone screenshots (words only, no layout touched).

### Not checked

- `HERO_STORY` in `codexLore.ts` (hero facts; I took it as the heroes' worker's).
- Nemesis long tail: the News/remember lines of `nemesis.ts`, `council.ts`, `revenge.ts`, `muster.ts`, loyalty words, the Spoils' prices
  beyond the constants the page builds from; `nemesisLines.ts`, `duelLines.ts`, `warEndLines.ts` were only grep-scanned for stale terms,
  doubled words and American spellings (none found), not read line by line.
- Boss kits that are the hero's own object (Alpha Werewolf, Gorgon Queen, Minotaur Champion, the elites) still show the hero's wording
  ("foe", "him"); I left them because they are built in `abilities.ts` beside the heroes' kits.
- Skill numbers held in private constants of `abilities.ts` were checked by reading, but the tests can only pin the words, not the numbers.
- XP x on the tier line (`armyXpShare` takes lift and answer back out) was not followed to the paid XP.
- `roadMapView.ts` canvas labels, `armyRoad.ts` arena names, `docs/lines/gemini-lines.json` (the writer's raw source still says "dozen").

## Area: quests

### Checked

- **Quests: all 343** (`QUESTS`, retunes laid over). For each: the paper's goal (`text`) and checklist (`steps`) read by eye against
  every objective's kind, count, mode, tier, army, boss list, hero/trait riders, `quick`, `most`, `exactly`, `stage`, `levelCap`,
  `flawless`, `noSpells`, `noUlts`, `noHeart`, `noHires`, `lowHp`, `benchBest`, `without`, `weak`, `oneRun`, `within`, `streak`; the
  reward shown (`rewardWords(rewardOf(q))`) against what `handIn` pays (the same `rewardOf`, so safe by construction).
- **Giver prose: about 1,250 lines** (offer / going / done of the 343). Checked by script, not line by line by eye: every number
  word or digit against the goal's numbers (415 hits read, none wrong), every tier / "one run" / "no spell" / "no ultimate" / days
  word against the goal, every promise of pay (ravens, chests, tomes, ore) against the reward, the stale-word list, American
  spellings, doubled words, and a spell-check (pyspellchecker; every unknown word read: all names or British forms).
- **Quest battles: 67 battle quests** against their battle's data (title, required cast slot by slot, `most`, `only`, survive / race
  seconds, protect, spare, wave count); 60 battle blurbs read.
- **Achievements: 26** (text vs `earned` and `meter`, crowns/stones vs `claimAchievement`), the 8 medal themes, the 5 road marks,
  the 20 waystones' marks (data only), the Hall's set reward (built from `SET_REWARD`).
- **Castle:** 6 buildings (`perLevel`, `effectText`, `BLURB`) against `GOLD/HP/ATK/MANA/MOVE/XP_PER_LEVEL`, `manaRate`, `towerMana`,
  `reliquaryShards`, `STUDY_CUT`, `studentCap`; 6 room/gate buildings' blurbs; 13 rooms against their rules; 3 Vigils against
  `RITES`; 5 gates (stars, shut-card words, `siteOffer`); build rows, plot words, the keep card's bonus pills.
- **Quest pages:** `questBoard.ts`, `questBoardRules.ts`, `questCompleteRules.ts`, `questGoto.ts` (`ruleLines`), `questRules.ts`
  (`rulesWords`): every string.
- **Story (typos / stale / spelling only, by script):** sceneScripts, sceneFamilies, bondScenes, firstBossScenes, vengeanceScenes,
  warEndScene, ravenLetters, ravenWords, quipData, questBattleData*, taleBattleData. Nothing to fix.

### Fixed (false)

| file:line | old words | new words | checked against |
|---|---|---|---|
| src/render/castleSpots.ts:626 | Mage Tower level 5/6/7: "mana fills 60% / 72% / 84% faster" | "mana fills 48% faster; each fight starts with 1 / 2 / 3 more mana" | castle.ts `manaRate` (capped at `MANA_LEVELS` 4), `towerMana` |
| src/sim/rooms.ts:43 Vigil | "Choose how a hero rises when a life raises it: Shielded, Swift or Cleansed." | "In an army run, a hero a life raises stands up with a shield of 15% of its health." | marchCard.ts `defaultPicks` (always `'shielded'`; nothing opens the orders card since PARTY-LINE 2), chapelRooms.ts `RITES.SHIELD` |
| src/sim/rooms.ts:44 Last Rites | "Once a run, the first hero..." | "Once an army run, the first hero..." | run.ts:591 (`rites` only when `run.mode.kind === 'army'`) |
| src/sim/rooms.ts:47 Far Sight | "Opens the roads on the march card; the card after each wave names the next foes." | "The card after each wave names the next wave's foes." | no march card is opened; main.ts `farSightLine` |
| src/sim/questGoto.ts:108 | "No king's spells (SPELL Auto off)" | "No king's spells" | autoHold.ts (SPELL Auto gone, KING-FIRST 6) |
| questData/road.ts:14 freshBread offer | "I'll pay you in ravens; I've no use for them, they keep eating the sandwiches." | "I'll pay you in crowns; I'd pay in bread, but you have seen the bread." | questPay.ts `rewardOf`: 150 crowns, no stones |
| questData/repeat.ts:32 repRats | "Here, a raven for your trouble." | "Here, crowns for your trouble." | `rewardOf`: 225 crowns |
| questData/repeat.ts:88 repNewBarrel | "And a raven. Tradition." | "And your crowns. Tradition." | `rewardOf`: 225 crowns |
| questData/repeat.ts:277 repPilgrimCandle | "Take a stone from the shrine" | "Take these crowns from the shrine" | `rewardOf`: 225 crowns (and "stone" is the old word) |
| questRetune/road.ts:42 bulkDiscount | "bulk rate on everything: ravens, pans, a goose" | "...: pots, pans, a goose" | `rewardOf`: 450 crowns |
| questData/notices.ts:77 choirAuditions | "The bard sends his reply by raven" | "The bard sends his thanks in coin" | `rewardOf`: 450 crowns ("reply" and "raven" are both pay words now) |
| questData/heroesnew.ts:477 mapWithAHole | "Win wave 10 or later of any army" | "Win wave 10 or later, in any mode" | goal `{wavesWon, stage:10}`, no `mode` |
| questData/roadnew.ts:162 longWayRound2 | "Fell an army boss with no hero falling" | "Fell a boss with no hero falling" | goal has no `mode` |
| questData/heroesnew.ts:158,167 zofiaSecondAudit | "only casters" (text and both steps) | "only Caster heroes" | goal `only: {traits:['caster']}` (her other quest's "spellcasters" are Caster, Arcanist or Mystic) |
| questRetune/gwen.ts:209 apprenticeWanted | "Your casters deal 60,000 damage" | "Your Caster, Mystic or Arcanist heroes deal 60,000 damage" | goal `by.traits` |
| questData/wanted.ts:129 wantedOgrePair | "Within a day: fell the Ogre Shaman King, and then the Horned Ogre, in one day" | "Within a day: fell the Ogre Shaman King and the Horned Ogre" | not `ordered`; "in one day" said twice |
| questData/campaigns1.ts:92,573 bellTide, choirFurnace | "(a hero of yours must fight)" | "(Kwame and Ravi must fight)" | battle cast: two slots |
| questData/campaigns1.ts:298,384 keysThirteenth, harvestCub | "(a hero of yours must fight)" | "(Kwame must fight)" / "(Natsu must fight)" | battle cast |
| questData/tales.ts (10 lines) the ten hero tales' battles | "(a hero of yours must fight)" | the slot's own heroes, e.g. "(Kwame or Minh must fight)" | `questBattleById(...).cast` |
| questData/heroesnew.ts:374,544; roadnew.ts:44,118,181 | cast not named ("two heroes must fight", none) | "Kwame or Minh, and Ravi or Natsu, must fight; ..." and the like | battle cast |

### Fixed (stale)

| file:line | old | new |
|---|---|---|
| questData/proving.ts:108,110,111 (Iron Discipline) | "no wave tried twice. One run, one try each" / "Every wave once" / "every wave won first time" | "the party never all down at once. One run, nobody carried" / (cut) / "the party never once all down" (TEN-LIVES: a party's fall no longer starts a wave again) |
| questData/wanted.ts:73 | "No retries." | "and the party never all down at once." |
| questData/royalnew.ts:541-542 | "by retries" / "No second tries." | "by falling down and getting up again" / "Not once." |
| questData.ts:70 Oswy's title | "Drillmaster, at the tavern's back table" | "...at the hall's back table" (Gwen is "Keeper of the keep's hall") |

### Fixed (clean)

- Army names on the papers made the armies' own: "Restless Dead" x3 -> "Undead Legion", "Beast Pack" x2 and "among the beasts" ->
  "Beast Packs", "Night Parade" x2 -> "Yokai Night Parade", "Stone Golems" -> "Golem Forge" (royalnew.ts 39, 59, 199, 219, 378, 398,
  458, 601; campaigns2.ts 168).
- Bosses by name: "the Nine-Tails" -> "the Nine-Tailed Fox" (campaigns2.ts:210); "the Wildwood's last boss" -> "..., the Grove
  Spearlord," and "the Golem Forge's last boss" -> "..., the Forge Titan," (proving.ts 69, 199); "the second forest lord" -> "the
  Wood Raider, the second forest lord," (campaigns1.ts:436).

### Code may be wrong (yours to decide; words left as they are)

1. **The Watchtower's first two levels buy nothing.** rooms.ts: Lookout (L1, 120 crowns) "Opens the Scouted march", Night Watch (L2,
   350) "Opens the Night march"; castle.ts blurb "opens march orders before a run, and in time the roads an army takes". Since
   PARTY-LINE 2 nothing opens the march-orders card (`openMarchOrders` has no caller; marches take `defaultPicks`: plain). Only
   Far Sight (L3) still does something. I could not write a true line for L1/L2, so they stand. Needs an owner's call (hide the
   Watchtower, or give the orders a home).
2. **Last Rites is wasted while the run has lives.** A life raises the fallen hero at 5 s (`REVIVE_MS`); at 10 s `tickRites` finds it
   standing, sets `done` and the run's one use is spent with no effect (chapelRooms.ts:52-55). It only raises a hero once the ten
   lives are gone. The words (and a 1,000-crown level) promise more.
3. **A clear's riders are read from the last wave only.** `goalGain` `clearArmy` calls `condMet` on the fight that clears. So
   "Clear X ... with no hero falling" (harvestClear, glassBloom, choirCoda, winterSpring, hardNewsForge, edmundVerdict), "with exactly
   three heroes" (provThinLine), "with four heroes or fewer, no spell" (provIronDiscipline), "with no spells cast" (weddingProcession),
   "without ... a Mythic" (mythic-astrax-rite) all pass on a clean last fight whatever happened in waves 1 to 14. (`noHeart` is
   run-wide and fine; hardBread does it properly with two objectives.)
4. **A streak counts a day on any gain.** knockingCellar: "Fell 80 foes in the daily challenge, 3 days running"; `needOf` returns the
   streak and `noteQuests` marks the day when `goalGain > 0`, so one foe a day does it. (QuestDef.streak's comment says "the goal's
   own count, once a day".)
5. **keysLast (The Chain of Eleven):** paper and offer say "Fell 4 bosses of any army on Hard" ("a boss I cannot name"); the goal
   carries `boss: [orcWarlord, lichKing, hornedOgre, demonLord, boarKing, devilLeader, shamanKing]`, so 12 of the 19 bosses do not
   count. If the list is meant, the paper must name it (long: see fix-ui).
6. **Achievement "Not a Scratch"** ("Win a wave with no hero lost") passes when a hero fell and a life raised it (`u.alive` at the
   end); the quests' flawless excludes `lifeRises`. Words arguably still true; flagging the difference.
7. Minor, words kept: papers say "on Hard" / "on Elite" where the goal is that tier or harder (about 40 papers; never false for a
   player who does as told). roadFirstTry's "first try" is `noHeart` over the road run (falls reset at `walkOn`, so true).

Items 3, 4 and 5 are pinned as they stand in the new test ("how the game counts three kinds of goal today"); if you change the
code, that test is the one to update.

### For fix-ui

- Papers lengthened by this pass (now 95 to 110 characters): duchessNotForSale, cartInRiver, boxThatTicks, pilgrimsEscort,
  longWayRound3, provGreenCompany, provGraduation, glassLord, apprenticeWanted.
- Long before this pass: duchessHole (131), rookCalibration (127), zofiaSecondAudit (129), harrowWhoPaysForRum (121),
  knifeInTheBoard (118), demonsReceipt (120), wantedAlphaAlive (113), provBareKnuckles (107).
- The Vigil's room line is longer than its neighbours (82 characters) on the Chapel's Rooms strip.

### Tests added

`test/fix-words-quests.test.ts`, 14 tests, walking every quest: the whole list is walked; no gone thing named (quests, givers,
keepsakes); every goal number on the paper; every rider said and none said that is not carried (both ways), tiers, armies, modes;
bosses, heroes, traits and spells by their own names; battle quests name their battle, cast, clock, spare/protect, wave count;
the giver promises no pay the quest does not give; `ruleLines` names no SPELL Auto; the three counting behaviours above;
achievements' numbers and pay; each building's `perLevel` and the Mage Tower's `effectText` at every level against the constants;
each room's line against `RITES`, `CROSS_TUNE`, `LEGACY.RETIRE_LEVEL`; the gates' shut cards; the story files' stale words,
American spellings and doubled words.

### Existing tests updated

None needed (no test pinned a changed string).

### What ran

- `npx tsc --noEmit`: clean.
- The new test: 14 of 14 pass.
- The 39 existing test files that import the quest data, quest rules, rooms, castleSpots, quest board / card / complete rules,
  rewardWords, mythicQuests or questStars (quests*, quest-*, rooms, chapel-rooms, castleScene, castle*, march, and the rest),
  built into `out/test-quests`: 356 of 356 pass.
- Not run: `npm run web`, the phone-size screens (words only).

### Not checked

- The giver prose was machine-checked (numbers, pay, riders, stale words, spelling), not read line by line by eye; a wrong claim a
  script cannot see (a story detail) could remain.
- The Eidolon chains' parts (`eidolonChainData.ts`, `eidolonChains.ts`, `chainBattleData.ts`) and the lost techniques' battles: not
  in my list; only their card words in `questCompleteRules.ts` were read. That file says "take them to the Summoner to bind"; the
  chain view says "the Summoner in the Rookery": same thing, two wordings, left.
- `src/home.ts`'s castle cards: another worker has already changed the Chapel's card there, so I did not touch it. Its line "A place
  to study the ruler's spells" is still doubtful (the King page is open from the start; the Chapel gives only its rooms).
- `src/castle.ts`'s bonus pills hard-code 10 / 5 / 6 / 12 / 4 / 6 (they match the constants today; no test, the file needs the DOM).
- The waystones' and Hall's words on their own pages (road and heroes workers'); march orders' own lines (`march.ts`), unreachable now.
- Whether "healer" (pilgrimsRoad: four heroes) and "shooter" (wantedGorgonBlindfolded: nine heroes) lists still cover every such
  hero in today's roster.
- `docs/notes/quest-possible.md` holds the old paper texts in its table (a generated snapshot); not regenerated.
- No `docs/notes/<topic>.md` written: left for the pass's own note.

## Rhian and Zenon (the owner's names)

Two heroes were called by a name that did not match their painting. The Wanderer, painted as a woman, was Rhys and is now **Rhian** (she);
the Warlock, painted as a man, was Zofia and is now **Zenon** (he). Every line of theirs and about them follows: their kits, talents,
ultimates, awakened passive, codex stories, scenes, raven letters, quests, the quest battle The Audit, the tavern, and
`docs/lines/new-lines.json`. Rhian is a Welsh name and Zenon a Polish one as well as a Greek one, so both keep their heritage.
This settles questions 16 and 4 above ("Warlock: he or she?").

What did not change: the kinds (`wanderer`, `warlock`) and the quests' ids (`zofiaSmallPrint`, `zofiaAudit`, `zofiaSecondAudit`), as saves
hold them. `lines-before.json` and `gemini-lines.json` are records and keep the old names. `test/fix-words-heroes.test.ts` holds the
pronouns, and fails on either old name anywhere in the source or the new lines.

"Sir Aldric" was an older name for Kwame, the Knight: his boot lace in Duchess's list is now Kwame's.
