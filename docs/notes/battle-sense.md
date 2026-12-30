# BATTLE-SENSE: how a blow feels

The owner's ask: "I want the battle effects to feel good too. With animated and smooth effects", and then "do them all" to six upgrades. Looks only: the fight is stepped the same, and two films of one seed (parts on, parts off) log the same blows.

Every number is in `src/render/feelRules.ts` (no Pixi; `test/battle-sense.test.ts`). Each part has a switch there (`FEEL`).

- **Smoother clips (`smooth`).** The painted clips are five to nine pictures. `Particles` now draws the next picture coming up through the one before it
  (`blend`), and `brushPlay`'s clips go on opening (`swell`) and soften away over their last third (`softOut`) in place of stopping. Loops and ground
  clips use `BlendSprite`. Surfaces that move by themselves (`paintSprite`), and clips quicker than 38 ms a picture, are left as they were.
- **A held beat (`freeze`).** `holdMs`: a blow that takes a good share of the struck's health holds the fight for 60 to 110 ms, and its pace then eases
  back over 90 ms. Two long holds are never closer than 650 ms; between them a crit keeps its 34 ms. It is the page's clock alone (`Fx.timeScale`).
- **The struck (`react`).** They light up in one flat colour, warmed or cooled by what struck them, and are pressed down and out from the feet, then
  spring back (`squash`). At most four are lit with a filter at once (one on battery saver); the rest have their picture added over themselves.
- **Falls (`deaths`).** `fellBy`: fire burns to ash, ice freezes and shatters, lightning shocks, dark drains, holy turns to light, poison and thorns melt, and a
  heavy plain blow throws. A lighter plain blow, a hero's fall and a boss's fall are as they were.
- **Marks left behind (`marks`).** `BoardLife.stamp` lays a decal of the land's own sheet on the tile (`MARKS`): embers and ash, frost, a scorch, a dark
  stain, slime, cracks under a shell. It glows at first and cools over 3 s, fire and shells send up a little smoke, and it fades with the fight's other
  marks (frost and holy light in 8 s, the rest in 24 s; 14 at most, one a tile). Only a blow that takes a seventh of the struck's health, or fells it.
- **Light from spells (`light`).** `Fx.shineAt`: a soft pool of the spell's colour over the ground, and each fighter near it lit by its own picture added
  over itself (no filter). Magic in flight carries one. Eight at most, three on battery saver. Blades, arrows and bullets in flight give none.
- **Bigger ultimates (`ults`).** Over each ultimate's own art and in the time it already takes (`Fx.ultField`): a light that grows on the caster as motes run
  in to it, then floods the field at the blow; two rings through the ground; sparks; the struck thrown off their feet; a mark under each; motes after.

Reduced motion: no throw, sparks, motes or smoke; the lights still come and go. No squash, flash, hold or moving fall; the colour and the fading stay.

Films: `tools/battle-fx/film.mjs --without smooth,freeze` leaves parts out, `--frail 0.3` makes foes easy to fell, `--falls ash,shatter` picks the falls.
