# THE FALL: the first fight is one you lose

The owner's ask: a new save opens on a short battle that shows how the game works and cannot be won. About three minutes, free, no pay, no stamina.

## Where it stands in the story

The intro film says: "Then the nine armies came. One keep still stood." The opening scene, after the king is chosen, says every kingdom has fallen
and only the Last Keep remains. So the Fall is the night the last keep **but one** went down. Its king is not one the player can choose, serve or win
by name: he has the Ember Sovereign's look, who has no story of his own, and nobody names him. The player then rules the one keep left. No line already
in the game had to change. The five heroes are down, not dead: "legends answered" the Last Keep's plea, and any of the five may be among them later.

The order: the title, the intro film, **the Fall**, "It fell before morning." "One keep still stands.", the game's name, the king's pick, the opening
scene, the starter pick.

## The three waves

| Wave | What it teaches | How it goes |
|---|---|---|
| 1, "The last keep but one" | Put them on the field; Fight | Five heroes at level 60. An easy win, about 13 s |
| 2, "They have found the gate" | Merge two alike; tap a full ultimate; cast a spell (book, meteor, foe) | All five come close to falling, none does. About 40 s |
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

A new game opens with it only with `FALL_OPENS.on` (`theFallRun.ts`), off until the owner has said yes to the story.

Settings, Gameplay: "The intro" (Watch) and "The last keep but one" (Play), from the camp only.

## Tools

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
