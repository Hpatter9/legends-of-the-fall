# VOICE B: everything told

The owner's ask (December 2026): rewrite the game's words so that they make sense and fit its feel, with the humour taken out. The guide is
`docs/design/voice.md`; this is the part that is *told*. The quips, Duchess, tips and results are VOICE A's, the quests VOICE C's.

## What was rewritten

- `src/sim/codexLore.ts`: the seventy hero stories and the foes' lore (the five Mythic trials', Gorm's and Vaelkhar's were already grave).
- The scenes: `sceneScripts.ts` (the opening, the heroes earned), `sceneEvents.ts`, `sceneFamilies.ts` (the armies' marches and falls, the
  awakenings, the castle builds, the second forms, the Last Oaths), `firstBossScenes.ts`, `bondScenes.ts` (the bonds are off, NO-BONDS; their
  scenes are still in the Scenes list's data), `warEndScene.ts`. `vengeanceScenes.ts` was grave already and is as it was.
- `src/ravenLetters.ts`: every hero's four replies. `ravenWords.ts` is plain labels and is as it was.
- `src/sim/bossPhases.ts`, `src/bossWords.ts` (two lines), `src/sim/eidolonTrials.ts` (two cries): what a boss says.
- `src/sim/nemesisLines.ts`, `src/sim/duelLines.ts`: the taunts (the ogres no longer speak in "me", the golems speak as old stone), the
  heroes' replies, the challenges.
- The flavour of the Boons, their sets, the kept relics, the legends' verses and the castle's rooms. No rule text was changed.
- `docs/lines/new-lines.json`: `hero_story`, `foe_lore` and `scenes`, equal to the code (`test/new-lines.test.ts`).

## What holds together

- **A hero's story is the source.** Its letters, awakening, oath, bond scenes and reply share its facts: Minh held a lane with twelve
  neighbours and three are left; Hideo held a bridge with a hundred and nineteen walked off it; Klara hunts her father; Adaeze has turned
  back her glass four hundred times. The ten heroes with a tale of their own agree with `questData/tales.ts`. Change one, and look at the rest.
- **The films' words are painted in**, so the armies' scenes follow them: the narrator's first line of a march says what the warlord's film
  says, and a fall is titled as its film's end card is ("Routed", "Laid to Rest", "Trimmed", "Solved", "Cooling"...).
- An awakening plays on any of six lands, so its words name no yard, hall or wall round the hero.
- Any hero may stand in the party's roles, so a line said by "hero" or "mate" suits all of them.
- Lengths: a scene's line is 100 characters at most, a letter 160, and each scene keeps its seconds (`test/cinematics.test.ts`).

## The test

`test/voice-stories.test.ts` reads the words as the game holds them and fails on the old jokes' words, a wink in brackets, "thee" and an em
dash; on two heroes sharing a line; and on an army's scene that stops agreeing with its film. No older test was changed.
