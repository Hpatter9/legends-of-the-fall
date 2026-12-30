# Raven retries, hero sizes, army films

Three small asks of the owner's, December 2026.

## The last wave's retry costs ravens

"Retrying a lost last wave costs ravens, with the price and what I own on the button." The rule is LAST-WAVE RETRY's ([last-wave-retry.md](last-wave-retry.md)).

- **3 ravens** (`LAST_WAVE.RAVENS`), taken as the try is chosen (`payAgain`), **in place of** the wave's 1 stamina, so the button has one price.
- The button (`drawAgain` in `src/lastWaveView.ts`, on the loss card and the camp's card alike): "Fight the last wave again", under it "3 ravens · you have 12".
- With too few it reads "2 more ravens needed", dimmed. A tap puts the card away and the run waits at the camp, nothing taken; "End the run" still ends it.
- The run is written before the keep, so a page closed between the two gives the try free and never takes ravens for nothing.

## Hero sizes

Every sheet is cut to one height from the feet to the highest thing drawn. So Isolde under her standard and Vesper under his scythe had smaller bodies than the rest, and seven
older heroes were set to a smaller scale. All were measured, front, back and awakened. Looks only: no fight reads `scale`.

| Hero | Body before | after | `scale` |
| --- | --- | --- | --- |
| Isolde | 36 | 47 | 0.68 |
| Vesper | 38 | 45 | 0.6 |
| Ayame, Jiro, Minh, Malia, Rhian, Kohaku, Kurogane | 40 to 44 | 46 to 50 | 0.5 |

Most heroes stand 45 to 50; the big ones (Bastion, Asterion, the Mythics...) stay about 60. Where heroes are drawn to one set height (the camp's fire, the War Council's line)
`bodyUp` (`src/render/bodySize.ts`) makes the same allowance. A new hero with something held high needs an entry there and a larger `scale`; `test/hero-sizes.test.ts` holds the range.

## Army films

"An army's film plays the first time I select it, then a short version when my first run against it starts."

- **The film** is the army's `<army>-warlord`: over its page, the first time that page is opened (`playArmyFilm`, `armyFilm`). It keeps its one turn a save, so the last boss, met later, has
  his full entrance and not the film again. A boss met with the film unseen still brings it.
- **The short version** is that film's own last 3 to 5 seconds, its warlord come and named (`Film.from`, `SHORT_FROM`): no new file. It plays over the first deploy (`Game.marchFilm`), marked
  `<army>-warlord-short` in `Meta.films`.
- An army beaten, or whose warlord the save has met, plays neither; one fought before has the film and no short version.
- None in an auto-replay. Reduced motion: the film is offered on its card, and there is no short version. With the old painted scenes switched on, the army's opening scene plays in the short version's place.
- Under the tools neither plays unless the page is opened with `?films`.

## Checked

`node tools/last-wave/page.mjs` (393, 360, 412), `node tools/retry-sizes-films/shots.mjs films`, `... sizes` (`ROOT=` another build, for before and after; also with the closer battle camera).
