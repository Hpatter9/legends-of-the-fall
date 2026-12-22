# VOICE B: everything told

The owner's ask (December 2026): rewrite the game's words so that they make sense and fit its feel, with the humour taken out. The guide is
`docs/design/voice.md`, the canon `docs/design/voice-facts.md`; this is the part that is *told*. The quips, Duchess, tips and results are VOICE A's, the quests VOICE C's.

## Every file, and its state

**Done** (rewritten whole, or the lines that joked):

| File | What it tells |
|---|---|
| `src/sim/codexLore.ts` | hero stories, foe and boss lore |
| `src/ravenLetters.ts` | the heroes' letters |
| `src/sim/sceneScripts.ts` | the opening; the heroes earned |
| `src/sim/sceneEvents.ts` | the first loss, the day's rival, Mythic, Duchess joining |
| `src/sim/sceneFamilies.ts` | the armies' marches and falls, awakenings, castle builds, second forms, Last Oaths (the Scenes tab's titles and summaries with them) |
| `src/sim/firstBossScenes.ts`, `src/sim/cineMoments.ts` | the first bosses; what a boss says as it arrives |
| `src/sim/bondScenes.ts` | the bonds (off: NO-BONDS) |
| `src/sim/warEndScene.ts` | the War's end |
| `src/sim/chainBattleData.ts`, `src/sim/eidolonTrials.ts` | the Eidolon chains' battles and trials (their blurbs, scenes and cries; the trials' `begin` words were grave) |
| `src/sim/lostBattleData.ts` | the Empty Dojo, the Den in the Snow (they follow VOICE C's `questData/lost.ts`) |
| `src/sim/bossPhases.ts`, `src/bossWords.ts` | second forms' cries, entrance quotes |
| `src/sim/eidolons.ts` | the Eidolons' words as they are called |
| `src/sim/nemesisLines.ts`, `duelLines.ts`, `nemesisTemper.ts`, `nemesisNames.ts` | taunts, replies, challenges, tempers' tails, the ogres' names |
| `src/sim/relics.ts`, `relicSets.ts`, `keptRelics.ts`, `legendBases.ts` | Boons, hoards and Chapters, kept relics, the legends' verses |
| `src/castle.ts`, `src/render/castleSpots.ts` | the buildings' descriptions and upgrade words |

**Read, and left as they were** (plain already): `vengeanceScenes.ts`, `sceneRules.ts`, `sceneReveal.ts`, `ravenWords.ts`, `armies.ts`, `layouts.ts`,
`terrainInfo.ts`, `twists.ts`, `dailyThemes.ts`, `duoCombos.ts`, `rooms.ts`, `castleGates.ts`, `castleLooks*.ts`, `keepMap*.ts` and `keepBuildRules.ts` (the
outskirts and looks have no sentences), `crownTerrace.ts`, `rulerRules.ts`, `kingPick.ts`, `starter.ts`, `codex.ts`, `road*.ts`, `council.ts`, `politics.ts`,
`spare.ts`, `hunt.ts`, `revenge.ts`, `muster.ts`, `duelRules.ts`, `nemesisView.ts`, `ultShowRules.ts`, `units.ts` role lines.

**Another writer's**: `quipData.ts`, `eidolonRules.ts` (the heroes' words at a call), the event cards (`events.ts`, `midEvents.ts`), traders, books, trophies,
tutorials and tips (VOICE A); every quest, `taleBattleData.ts`, `eidolonChainData.ts`, `mythicQuests.ts`, `questCard.ts` (VOICE C).

No rule text was changed. `docs/lines/new-lines.json` (`hero_story`, `foe_lore`, `scenes`) is equal to the code. No scene plays the bouncing `comic` track
any more (the first loss is `solemn`, Duchess joining and the castle builds `triumph`); its file is still in place.

## What holds together

- **A hero's story is the source.** Its letters, awakening, oath, bond scenes and reply share its facts: Minh held a lane with twelve
  neighbours and three are left; Hideo held a bridge with a hundred and nineteen walked off it; Klara hunts her father; Adaeze has turned
  back her glass four hundred times. The ten heroes with a tale of their own agree with `questData/tales.ts`. Change one, and look at the rest.
- **The warlords' films have their words painted in**, so the narrator's first line of a march says what the film says. The falls' films are being
  made again and take their words from `sceneFamilies.ts` ("Routed", "Laid to Rest", "Felled", "Broken", "Cold"...).
- An awakening plays on any of six lands, so its words name no yard, hall or wall round the hero.
- Any hero may stand in the party's roles, so a line said by "hero" or "mate" suits all of them.
- Lengths: a scene's line is 100 characters at most, a letter 160, and each scene keeps its seconds (`test/cinematics.test.ts`).

## The test

`test/voice-stories.test.ts` reads the words as the game holds them and fails on the old jokes' words, a wink in brackets, "thee" and an em
dash; on two heroes sharing a line; and on an army's march that stops agreeing with its film. It reads every source file for the old jokes' words too, but for
`PENDING`, VOICE C's files still being rewritten.
