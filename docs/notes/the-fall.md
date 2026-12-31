# THE FALL: the first fight is one you lose

The owner's ask: a new save opens on a short battle that shows how the game works and cannot be won. About three minutes, free, no pay, no stamina.

## Where it stands in the story

The intro film says: "Then the nine armies came. One keep still stood." The opening scene, after the king is chosen, says every kingdom has fallen
and only the Last Keep remains. So the Fall is the night the last keep **but one** went down. Its king is the
Gilded Necromancer, keeper of the graves, whom the lines call only "the king" (`FALL_KING`; he was the Ember Sovereign, a king only sold, until the owner asked:
"this king should be one we can unlock later, not one of the first three"). The dead take him here; the player who breaks the Undead Legion meets him again, and
his quest, "The Gilded Debt", now opens on that night and wins him. The player then rules the one keep left. No line already
in the game had to change. The five heroes are down, not dead: "legends answered" the Last Keep's plea, and any of the five may be among them later.

The order: the title, **the talk in the hall**, **the Fall**, "It fell before morning.", the intro film, the king's pick, the opening scene, the starter pick.

**The film comes after the battle (INTRO-AFTER).** The owner: "the intro scene should come after this losing battle so it feels like moving on from this lost keep into the
one we control with the story of how and why". It rises out of the ending's dark, tells how the armies came and the last keep called for help, and ends on the game's name over
the king's pick. So the ending leaves "One keep still stands." and the name to it; a save that has seen the film already, and the battle played again from Settings, still have both. It is
marked as it begins, plays after a skipped battle too, and is fetched while the battle is fought (`introAfter`, `endFall`). The talk has the film's old place in the first load, hiding
the loading behind it. The board is not drawn under any film now: half a minute of unseen pictures held the page for 26 s at this film's end on the test machine.

## The night before it (FALL-EVE)

The owner: "i dont want it to jump right into the first army battle ... short dialogue between the king and his elite troop". `FALL_EVE` (`src/sim/fallScene.ts`), about 45 s,
ten lines, a tap moves on, Skip at the top: two keeps were left and the dead reached this one first; the king has sent everyone away but Karim, Kenji, Malia and
Gabriela; he buried those men himself and something has called them up (the Lich King, in the third wave); they hold so that the other keep has time. "Take your places."
leads into the first lesson, placing them.

- It is a live shadow play like every scripted scene, with no art, sound or film of its own. It plays whatever the Cinematics setting says, as a quest battle's
  story does: it is the fight's sense. It is not in the Scenes list; Settings, Gameplay, "The last keep but one" plays it with the battle.
- A game closed in the second or third wave opens at that wave, without the talk.
- A scene's cast may name a king of its own: `CastMember.ruler`, read by `sceneRuler` (`rulerRules.ts`), so its king stays himself whoever the player rules as.

## One piece of music (ONE-SCORE)

The owner, of the opening: "I dont like the music changing in the opening like that". It changed some ten times: the camp's on the title, the talk's, the
deployment's, the battle's, a film's own under Aurelan's call, the boss's, the defeat's sting, then four pieces inside the intro film and the deployment's again at the king's pick.

Now the Lament the talk always had (`OPENING_TRACK`, `src/render/battleMusic.ts`; it loops after more than two minutes) plays from the first tap on the title through
the talk, all three waves, the intro film, the king's pick, the dark chapel and the talk after it, and gives way over 3 s to the player's own camp. `steadyMusic` (`src/render/sound.ts`)
holds it: while anyone does, no place's track, battle's, boss's, scene's or film's score plays, no sting rings, and the music is never silenced or
muffled, only dipped a little under a card, the talk or a show. The effects are as they were. Played again from Settings it is the same, and the camp's music comes back after it.

- The intro film's file holds its sounds alone, and the page's piece plays on under it, wherever the film is played (`FILMS_OVER_MUSIC`, `src/filmGainRules.ts`).
- `test/one-score.test.ts`; `play.mjs` also lists every track heard, and fails on any but the one.

## Their own keep (KEEP-EVE)

The owner, on the phone, of the first army's film and fight coming straight after the choosing: "it goes right into the video with the orcs and their fight", and they did
not want that. They picked "Short talk, then your camp" of two ways shown. After the dark chapel: the ruler and the three just called in the hall (`src/sim/keepScene.ts`, about
35 s, Skip at the top; each of the nine has a line of their own, and Karim, last up at the other keep, speaks of it), then the camp, the orcs in sight below it. The first run is
laid and waits (`Meta.firstMarch`): the camp's one button says "March out", with no Continue beside it, and a tap sets out on the orcs' short film as any first march does.

- A game closed in the talk or at the camp opens at the camp, the run still waiting. Any other run begun from there ends the waiting.
- A save closed at the king's pick has the same on its next load (`start`, `arrives`).
- Under automation only `?fall=1` arrives at the camp; the older tools' new saves go straight to the board as before.
- `test/keep-eve.test.ts`; the words are in `docs/lines/new-lines.json`, `keep_eve`.

## The three waves

| Wave | What it teaches | How it goes |
|---|---|---|
| 1, "The last keep but one" | Put them on the field; Fight | Five heroes at level 60. An easy win, about 13 s |
| 2, "They have found the gate" | Merge two alike; tap a full ultimate; cast a spell (book, bone spear, foe: of the king's own school) | All five come close to falling, none does. About 40 s |
| 3, "The one who raised them" | Blow the War Horn and call Aurelan | The field is cleared, the dead get up, the five fall one by one, lives and all, within 38 s of the fight; the king is taken |

One mark at a time, on the thing itself, with one line of words. One ultimate is ready at a time too (`oneReady`): none before hers is taught, and in
the last stand each hero's in turn.

## The keep

It stands in a place of its own, which no run draws: `Area` is a `Land` of the map, or `keep` / `keepAfire` (`src/sim/board.ts`; what a keep has no
entry of its own in, it takes from `landOf`). All of it is art the game had: the floor, walls, towers and gate of the golems' hold sheet graded to cold
grey (`floorRules.ts`), written out by hand in `landScenes.ts`, walled and lit by `landRimRules.ts`, over the graveyard's painting in the rain; then the
same ward broken and burning over the ashlands' painting. The floor is level, a red runner lies from the gate to the king (`GATE_U`), and the dead come
in at the gate.

The camera is nearer than any other fight's (`NEAR_TILE`), the fight in the middle of the room. As the second wave is set out it looks at the gate and back.

What is said lies on one plain strip under the boss's bar; a cut-in has the screen first and the strip waits for it. In the last stand the Lich King's
named blows have no cut-in.

## The last stand

Three lives are spent first. Then each hero down for good slows the fight for a second (`FALL_BEAT`), the camera leans to them and the strip names them;
the paladin is always the last ("Karim stands alone."). When he falls the dead walk to the king (`closeIn`), who kneels, looked at closely, for almost
four seconds; then the dark.

## Why it cannot be won, or stick

The fight is the game's own; `src/sim/theFall.ts` holds it to a script through three small hooks in `battle.ts`, read only when `Battle.fall` is set:
a floor under a fighter's health (`fallHurt`), the script's clock (`tickFall`) and its own end (`fallEnd`).

- Nobody placed: Fight sets out whoever is still on the bench, the twin merged first. A hand that does nothing for 16 s has it done, and 9 s more begins the fight.
- An ultimate or a spell left alone is used after 11 s. The horn left alone is blown by the page after 11 s, with its whole film; if even that fails the field is cleared all the same.
- Waves 1 and 2 end by a set time come what may, always won. Wave 3 is always lost.
- The app closed midway opens at the same wave (`Meta.fall.wave`). The page hidden does not pause it into a card.
- No card can come up: tutorials, tips, notices, quips, the hero stats and the skill sheets are all still while it is on.

## The borrowed save

The page plays it on a save made for it (`fallMeta`), put in the place of the player's own: `Game.wearFall` keeps the player's, `holdSavesTo` lets
nothing else be written, and `endFall` puts it back. Its run (`mode: fall`) is never written, priced or paid. An old save is never due it
(`fallDue`: a save that owns no king yet and has not seen it through); Start over makes a new save, so does see it.

## Again

A new game opens with it while `FALL_OPENS.on` (`theFallRun.ts`): on, the owner's yes.

Settings, Gameplay: "The intro" (Watch) and "The last keep but one" (Play), from the camp only.

## Tools

- `node tools/the-fall/eve.mjs <out dir> [sizes]` walks a new game through the talk to the board, a still of each line; `node tools/shadow-scenes/clip.mjs --only=fallEve` films it.
- `node tools/the-fall/play.mjs [guided still lone deaf wild closer skip midskip]` plays the built page those ways and says how each ended.
- `node tools/the-fall/film.mjs --out <mp4> --stills <dir>` films the whole of it, picture and sound, and keeps its moments as stills.
- `node tools/the-fall/again.mjs` plays it again from Settings; `offline.mjs` plays it, and the intro from its row, with the server stopped; `look.mjs` pictures the waves.
- `test/the-fall.test.ts` holds the script: five careless players, the length of the last stand, the same play twice, who is due it, and that no save is touched.
- Under automation the Fall plays only with `?fall=1`, so the older tools' new saves go straight to the king's pick as before.

## The first run after it

What the player did in it with their own hand (set a hero out, begin a fight, merge, cast) the first run's tour leaves out: `FALL_TEACHES`, `fallDid`,
`fallOver`. What the page did for a still hand counts for nothing, and a player who skips it has the whole tour.

## Found on the way

After every Eidolon's film, in any fight, the boss's bar was laid by where the slid-away top bar was and stood off the top of the screen until the wave
ended. It is laid by where the bar rests now (`atRest` in `main.ts`).
